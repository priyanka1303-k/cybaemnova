import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Validate JWT
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await anonClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { feature_key, module_key, action } = body;

    if (!feature_key && !module_key) {
      return new Response(JSON.stringify({ error: "feature_key or module_key required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get tenant from membership
    const { data: membership } = await supabase
      .from("tenant_memberships")
      .select("tenant_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();

    if (!membership) {
      return new Response(JSON.stringify({ allowed: false, reason: "No active tenant" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const tenantId = membership.tenant_id;

    // Get tenant plan
    const { data: tenant } = await supabase
      .from("tenants")
      .select("plan, status, trial_expires_at")
      .eq("id", tenantId)
      .maybeSingle();

    if (!tenant) {
      return new Response(JSON.stringify({ allowed: false, reason: "Tenant not found" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if locked/suspended
    if (tenant.status === "locked" || tenant.status === "suspended") {
      return new Response(JSON.stringify({ allowed: false, reason: "Account suspended" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Resolve plan_id
    const { data: planMaster } = await supabase
      .from("plans_master")
      .select("id")
      .eq("plan_key", tenant.plan || "starter")
      .eq("is_active", true)
      .maybeSingle();

    if (!planMaster) {
      return new Response(JSON.stringify({ allowed: true, reason: "No plan config, defaulting to allowed" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check feature access via plan_feature_mapping
    if (feature_key) {
      const { data: feature } = await supabase
        .from("plan_features_master")
        .select("id, is_core_feature")
        .eq("feature_key", feature_key)
        .eq("is_active", true)
        .maybeSingle();

      if (!feature) {
        return new Response(JSON.stringify({ allowed: true, reason: "Feature not in registry" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (feature.is_core_feature) {
        return new Response(JSON.stringify({ allowed: true, reason: "Core feature" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: mapping } = await supabase
        .from("plan_feature_mapping")
        .select("is_enabled")
        .eq("plan_id", planMaster.id)
        .eq("feature_id", feature.id)
        .maybeSingle();

      const allowed = mapping?.is_enabled ?? false;
      return new Response(
        JSON.stringify({ allowed, reason: allowed ? "Feature enabled" : "Feature not in plan" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Module access check via addon
    if (module_key) {
      // Core modules always accessible
      const coreModules = [
        "dashboard", "leads", "deals", "calling_tracker", "tasks",
        "settings", "targets", "quotations", "board_dashboard", "clients",
      ];
      if (coreModules.includes(module_key)) {
        return new Response(JSON.stringify({ allowed: true, reason: "Core module" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Check tenant_addons
      const { data: addons } = await supabase
        .from("tenant_addons")
        .select("addon_key, is_enabled")
        .eq("tenant_id", tenantId)
        .eq("is_enabled", true);

      // Check if any enabled addon covers this module (done via plan_features_master module_key)
      const { data: featureForModule } = await supabase
        .from("plan_features_master")
        .select("id")
        .eq("module_key", module_key)
        .eq("is_active", true);

      if (featureForModule && featureForModule.length > 0) {
        const featureIds = featureForModule.map((f: any) => f.id);
        const { data: mappings } = await supabase
          .from("plan_feature_mapping")
          .select("is_enabled")
          .eq("plan_id", planMaster.id)
          .in("feature_id", featureIds);

        const hasAccess = mappings?.some((m: any) => m.is_enabled) ?? false;
        if (hasAccess) {
          return new Response(JSON.stringify({ allowed: true, reason: "Module in plan" }), {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      return new Response(JSON.stringify({ allowed: false, reason: "Module not in plan" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ allowed: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
