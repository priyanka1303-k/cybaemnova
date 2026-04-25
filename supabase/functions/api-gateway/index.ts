import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-tenant-id, x-supabase-client-platform, x-supabase-client-platform-version",
};

// ─── Plan feature map ────────────────────────────────────────────────────────
const PLAN_LIMITS: Record<string, { rpm: number; rpd: number; ai_rpd: number }> = {
  trial:      { rpm: 30,  rpd: 2000,  ai_rpd: 100  },
  starter:    { rpm: 60,  rpd: 5000,  ai_rpd: 200  },
  growth:     { rpm: 120, rpd: 15000, ai_rpd: 500  },
  professional:{ rpm: 200,rpd: 30000, ai_rpd: 1000 },
  enterprise: { rpm: 500, rpd: 100000,ai_rpd: 5000 },
};

const AI_ENDPOINTS = new Set([
  "/ai/deal-coach", "/ai/revenue-forecast", "/ai/churn-analysis",
  "/ai/upsell-suggestions", "/ai/workload-analysis", "/ai/pricing",
  "/ai/intent", "/ai/research", "/ai/pitch", "/ai/email",
]);

// ─── Feature → module mapping ────────────────────────────────────────────────
const ENDPOINT_MODULE_MAP: Record<string, string> = {
  "/leads": "crm",    "/deals": "crm",     "/projects": "delivery",
  "/clients": "crm",  "/reports": "reports","/integrations": "integrations",
  "/billing": "billing", "/roles": "access_control", "/permissions": "access_control",
  "/notifications": "notifications", "/bulk": "crm", "/webhooks": "integrations",
};

// ─── Event → target modules (feature linking) ────────────────────────────────
const EVENT_TARGETS: Record<string, string[]> = {
  "lead.created":   ["workflow", "ai", "reporting", "notifications"],
  "lead.converted": ["crm", "workflow", "billing", "reporting", "notifications"],
  "deal.created":   ["workflow", "ai", "reporting", "billing"],
  "deal.stage_changed": ["workflow", "ai", "reporting", "notifications"],
  "deal.closed":    ["workflow", "billing", "reporting", "notifications", "integrations"],
  "project.created":["workflow", "delivery", "reporting"],
  "project.completed": ["billing", "reporting", "notifications"],
  "payment.received":  ["billing", "reporting", "crm"],
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getModuleFromEndpoint(path: string): string {
  for (const [prefix, mod] of Object.entries(ENDPOINT_MODULE_MAP)) {
    if (path.startsWith(prefix)) return mod;
  }
  return "general";
}

function normalizeEndpoint(path: string): string {
  // Strip UUIDs for grouping: /leads/abc-123 → /leads/:id
  return path.replace(/\/[0-9a-f-]{36}/gi, "/:id");
}

// ─── Main gateway handler ─────────────────────────────────────────────────────
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const startTime = Date.now();
  const requestUrl = new URL(req.url);
  const path = requestUrl.pathname.replace(/^\/api-gateway/, "") || "/";
  const normalizedPath = normalizeEndpoint(path);
  const isAI = AI_ENDPOINTS.has(normalizedPath) || path.startsWith("/ai/");
  const moduleKey = getModuleFromEndpoint(path);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const adminClient = createClient(supabaseUrl, serviceKey);

  let userId: string | null = null;
  let tenantId: string | null = null;
  let planKey = "starter";
  let requestBody: unknown = null;

  const respond = async (
    status: number,
    body: unknown,
    extra: Record<string, boolean> = {}
  ) => {
    const responseTime = Date.now() - startTime;
    // Fire-and-forget request log
    if (tenantId) {
      adminClient.from("api_request_logs").insert({
        tenant_id: tenantId,
        user_id: userId,
        endpoint: normalizedPath,
        method: req.method,
        status_code: status,
        response_time_ms: responseTime,
        request_payload: requestBody ? { summary: "logged" } : null,
        error_message: status >= 400 ? JSON.stringify(body) : null,
        plan_validated: extra.planValidated ?? false,
        role_validated: extra.roleValidated ?? false,
        ai_validated: extra.aiValidated ?? false,
        rate_limited: status === 429,
      }).then(() => {}, (e) => console.error(e));
    }
    return new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  };

  try {
    // ── 1. Auth validation ───────────────────────────────────────────────────
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return await respond(401, { error: "Unauthorized: Missing Bearer token" });
    }

    const token = authHeader.replace("Bearer ", "");
    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await userClient.auth.getUser(token);
    if (authError || !user) {
      return await respond(401, { error: "Unauthorized: Invalid token" });
    }
    userId = user.id;

    // ── 2. Tenant extraction ─────────────────────────────────────────────────
    const { data: profile } = await adminClient
      .from("profiles")
      .select("tenant_id")
      .eq("id", userId)
      .single();

    tenantId = profile?.tenant_id ?? req.headers.get("x-tenant-id");
    if (!tenantId) {
      return await respond(400, { error: "Bad Request: Tenant context required" });
    }

    // ── 3. Subscription & plan validation ───────────────────────────────────
    const { data: tenant } = await adminClient
      .from("tenants")
      .select("status, plan, trial_ends_at")
      .eq("id", tenantId)
      .single();

    if (!tenant) return await respond(403, { error: "Forbidden: Tenant not found" });

    const blockedStatuses = ["suspended", "cancelled", "locked"];
    if (blockedStatuses.includes(tenant.status)) {
      return await respond(403, { error: `Forbidden: Account ${tenant.status}` });
    }

    planKey = tenant.plan || "starter";
    const planLimits = PLAN_LIMITS[planKey] || PLAN_LIMITS.starter;

    // ── 4. Rate limiting (token bucket via RPC) ──────────────────────────────
    const bucketKey = `${tenantId}:${normalizedPath}`;
    const { data: allowed } = await adminClient.rpc("check_rate_limit", {
      _tenant_id: tenantId,
      _user_id: userId,
      _bucket_key: bucketKey,
      _max_tokens: planLimits.rpm,
      _refill_rate: Math.floor(planLimits.rpm / 6), // refill per 10s
    });

    if (allowed === false) {
      return await respond(429, {
        error: "Too Many Requests: Rate limit exceeded",
        retry_after: 60,
        plan: planKey,
      });
    }

    // ── 5. Role-based permission validation ──────────────────────────────────
    const { data: roleData } = await adminClient
      .from("user_role_mapping")
      .select("role_id, role_source")
      .eq("tenant_id", tenantId)
      .eq("user_id", userId)
      .limit(5);

    if (!roleData || roleData.length === 0) {
      return await respond(403, { error: "Forbidden: No role assigned" });
    }

    // Check module access for any of the user's roles
    const roleIds = roleData.map((r) => r.role_id);
    let moduleAccess = { can_view: true, can_create: true, can_edit: true, can_delete: true };

    if (moduleKey !== "general") {
      const { data: modAccess } = await adminClient
        .from("role_module_access")
        .select("can_view, can_create, can_edit, can_delete, can_execute_ai")
        .eq("tenant_id", tenantId)
        .in("role_key", roleIds)
        .eq("module_key", moduleKey)
        .limit(1)
        .maybeSingle();

      if (modAccess) {
        moduleAccess = modAccess;
        const writeMethod = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method);
        if (!modAccess.can_view) {
          return await respond(403, { error: `Forbidden: No view access to ${moduleKey}` }, { roleValidated: true });
        }
        if (writeMethod && req.method === "POST" && !modAccess.can_create) {
          return await respond(403, { error: `Forbidden: No create access to ${moduleKey}` }, { roleValidated: true });
        }
        if (writeMethod && req.method === "DELETE" && !modAccess.can_delete) {
          return await respond(403, { error: `Forbidden: No delete access to ${moduleKey}` }, { roleValidated: true });
        }
      }
    }

    // ── 6. AI access validation ──────────────────────────────────────────────
    if (isAI) {
      // Check daily AI usage
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { count: aiCount } = await adminClient
        .from("api_request_logs")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId)
        .eq("ai_validated", true)
        .gte("created_at", today.toISOString());

      if ((aiCount ?? 0) >= planLimits.ai_rpd) {
        return await respond(429, {
          error: "AI quota exceeded for today",
          daily_limit: planLimits.ai_rpd,
          plan: planKey,
          upgrade_required: planKey !== "enterprise",
        }, { aiValidated: true });
      }
    }

    // ── 7. Parse request body ────────────────────────────────────────────────
    if (["POST", "PUT", "PATCH"].includes(req.method)) {
      try { requestBody = await req.json(); } catch { requestBody = null; }
    }

    // ── 8. Dispatch feature-linking event ────────────────────────────────────
    const dispatchEvent = async (eventType: string, entityType?: string, entityId?: string) => {
      const targets = EVENT_TARGETS[eventType] || [];
      if (targets.length === 0) return;
      await adminClient.rpc("dispatch_feature_event", {
        _tenant_id: tenantId,
        _source_module: moduleKey,
        _event_type: eventType,
        _source_entity_type: entityType ?? null,
        _source_entity_id: entityId ?? null,
        _target_modules: targets,
        _payload: { user_id: userId, method: req.method, path },
      });
    };

    // ── 9. Return validated gateway context ──────────────────────────────────
    // The gateway validates the request and returns context for downstream use.
    // In production, this proxies to internal services; here we return the
    // validated context so the frontend service layer can proceed.
    const gatewayContext = {
      success: true,
      validated: {
        user_id: userId,
        tenant_id: tenantId,
        plan: planKey,
        module: moduleKey,
        is_ai: isAI,
        role_ids: roleIds,
        module_access: moduleAccess,
        rate_limit: { plan: planKey, rpm: planLimits.rpm, ai_rpd: planLimits.ai_rpd },
      },
      request: {
        path,
        method: req.method,
        body: requestBody,
      },
      dispatch_event: dispatchEvent,
    };

    // ── Handle specific gateway routes ───────────────────────────────────────
    if (path === "/gateway/validate") {
      return await respond(200, {
        success: true,
        context: {
          user_id: gatewayContext.validated.user_id,
          tenant_id: gatewayContext.validated.tenant_id,
          plan: gatewayContext.validated.plan,
          module: gatewayContext.validated.module,
          is_ai: gatewayContext.validated.is_ai,
          module_access: gatewayContext.validated.module_access,
          rate_limit: gatewayContext.validated.rate_limit,
        },
      }, { planValidated: true, roleValidated: true, aiValidated: isAI });
    }

    // Webhook subscription
    if (path === "/webhooks/subscribe" && req.method === "POST") {
      const body = requestBody as Record<string, unknown>;
      const { data: sub, error: subErr } = await adminClient
        .from("webhook_subscriptions")
        .insert({
          tenant_id: tenantId,
          event_type: body?.event_type,
          endpoint_url: body?.target_url,
          secret_hash: body?.secret_key ?? null,
          headers: body?.headers ?? {},
          retry_count: body?.retry_count ?? 3,
          created_by: userId,
        })
        .select()
        .single();
      if (subErr) return await respond(400, { error: subErr.message });
      return await respond(201, { success: true, subscription: sub }, { planValidated: true, roleValidated: true });
    }

    if (path.startsWith("/webhooks/unsubscribe") && req.method === "POST") {
      const body = requestBody as Record<string, unknown>;
      await adminClient
        .from("webhook_subscriptions")
        .update({ is_active: false })
        .eq("id", body?.subscription_id)
        .eq("tenant_id", tenantId);
      return await respond(200, { success: true }, { planValidated: true, roleValidated: true });
    }

    // Feature event dispatch endpoint
    if (path === "/events/dispatch" && req.method === "POST") {
      const body = requestBody as Record<string, unknown>;
      await dispatchEvent(
        String(body?.event_type ?? ""),
        body?.entity_type as string,
        body?.entity_id as string,
      );
      return await respond(200, { success: true, event_dispatched: body?.event_type }, { planValidated: true, roleValidated: true });
    }

    // Rate limit status
    if (path === "/gateway/rate-limit-status" && req.method === "GET") {
      const { data: bucket } = await adminClient
        .from("rate_limit_buckets")
        .select("tokens_remaining, max_tokens, request_count, last_refill_at")
        .eq("tenant_id", tenantId)
        .eq("bucket_key", `${tenantId}:/general`)
        .maybeSingle();

      return await respond(200, {
        plan: planKey,
        limits: PLAN_LIMITS[planKey],
        current_bucket: bucket,
      }, { planValidated: true });
    }

    // Default: return gateway-validated context
    return await respond(200, {
      success: true,
      gateway: "validated",
      context: gatewayContext.validated,
    }, { planValidated: true, roleValidated: true, aiValidated: isAI });

  } catch (error) {
    console.error("API Gateway error:", error);
    return await respond(500, {
      error: "Internal gateway error",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});
