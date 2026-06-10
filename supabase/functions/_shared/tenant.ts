// Shared tenant resolution & guard helpers for edge functions.
// Use these in ANY edge function that touches tenant-scoped tables with
// the service role key — RLS does NOT protect service-role queries, so the
// function itself must enforce tenant scoping.
//
// Usage:
//   import { resolveCallerTenant, assertTenantMatch } from "../_shared/tenant.ts";
//
//   const { user, tenantId, error } = await resolveCallerTenant(req, supabaseAdmin);
//   if (error) return error;  // already a 401/403 Response with CORS headers
//
//   // For any payload that mentions a tenant_id, verify it matches:
//   const denied = assertTenantMatch(tenantId, body.tenant_id);
//   if (denied) return denied;
//
//   // Then scope every query:
//   await supabaseAdmin.from("leads").select("*").eq("tenant_id", tenantId);

import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

export interface CallerContext {
  user: { id: string; email?: string } | null;
  tenantId: string | null;
  isSuperAdmin: boolean;
  error: Response | null;
}

/**
 * Validate the request's JWT and resolve the caller's tenant_id from their profile.
 * Returns `{ error: Response }` if the caller is unauthenticated, missing a profile,
 * or has no tenant. Otherwise returns `{ user, tenantId, isSuperAdmin }`.
 */
export async function resolveCallerTenant(
  req: Request,
  supabaseAdmin: SupabaseClient,
): Promise<CallerContext> {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  if (!token) {
    return {
      user: null,
      tenantId: null,
      isSuperAdmin: false,
      error: jsonResponse({ error: "Missing authorization header" }, 401),
    };
  }

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userData?.user) {
    return {
      user: null,
      tenantId: null,
      isSuperAdmin: false,
      error: jsonResponse({ error: "Invalid or expired token" }, 401),
    };
  }

  const user = userData.user;

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("tenant_id")
    .eq("id", user.id)
    .maybeSingle();

  const tenantId = (profile as { tenant_id?: string | null } | null)?.tenant_id ?? null;

  const { data: rolesRows } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  const isSuperAdmin = (rolesRows ?? []).some(
    (r: { role: string }) => r.role === "super_admin",
  );

  if (!tenantId && !isSuperAdmin) {
    return {
      user: { id: user.id, email: user.email },
      tenantId: null,
      isSuperAdmin: false,
      error: jsonResponse(
        { error: "Caller has no tenant context" },
        403,
      ),
    };
  }

  return {
    user: { id: user.id, email: user.email },
    tenantId,
    isSuperAdmin,
    error: null,
  };
}

/**
 * If the payload explicitly carries a tenant_id, ensure it matches the caller's tenant.
 * Super-admin callers may target any tenant. Returns a 403 Response on mismatch,
 * or null when the call is allowed.
 */
export function assertTenantMatch(
  callerTenant: string | null,
  payloadTenant: string | null | undefined,
  isSuperAdmin = false,
): Response | null {
  if (isSuperAdmin) return null;
  if (!payloadTenant) return null;
  if (payloadTenant === callerTenant) return null;
  return jsonResponse(
    { error: "Cross-tenant access denied", code: "TENANT_MISMATCH" },
    403,
  );
}

/**
 * Record a cross-tenant access attempt in security_audit_logs (best-effort).
 */
export async function logTenantViolation(
  supabaseAdmin: SupabaseClient,
  opts: {
    userId: string | null;
    callerTenant: string | null;
    attemptedTenant: string | null;
    resource: string;
    action: string;
  },
): Promise<void> {
  try {
    await supabaseAdmin.from("security_audit_logs").insert({
      user_id: opts.userId,
      tenant_id: opts.callerTenant,
      event_type: "tenant_isolation_violation",
      resource: opts.resource,
      action: opts.action,
      severity: "high",
      details: {
        caller_tenant: opts.callerTenant,
        attempted_tenant: opts.attemptedTenant,
      },
    } as unknown as Record<string, unknown>);
  } catch {
    // best-effort; do not throw from audit path
  }
}

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export { corsHeaders };

/** Convenience admin client factory using env vars. */
export function adminClient(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}
