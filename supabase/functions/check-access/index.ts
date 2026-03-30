import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const FULL_ACCESS_ROLES = ["admin", "tenant_admin", "founder", "super_admin"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ allowed: false, reason: "no_auth" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify JWT and get user
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ allowed: false, reason: "invalid_token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { module, action = "view", feature_key, addon_key } = body;

    if (!module && !feature_key && !addon_key) {
      return new Response(JSON.stringify({ error: "Must specify module, feature_key, or addon_key" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get user profile for tenant_id
    const { data: profile } = await supabase
      .from("profiles")
      .select("tenant_id")
      .eq("id", user.id)
      .single();

    if (!profile?.tenant_id) {
      return new Response(JSON.stringify({ allowed: false, reason: "no_tenant" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const tenantId = profile.tenant_id;

    // Get user roles
    const { data: userRoles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id);

    const roles = (userRoles || []).map((r: any) => r.role as string);
    const isAdmin = roles.some((r) => FULL_ACCESS_ROLES.includes(r));

    // Admin bypass
    if (isAdmin) {
      return new Response(JSON.stringify({ allowed: true, reason: "admin" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Check role-based module access
    if (module) {
      const { data: access } = await supabase
        .from("role_module_access")
        .select("*")
        .eq("module_key", module)
        .eq("tenant_id", tenantId)
        .in("role_key", roles);

      const actionField = `can_${action}`;
      const hasRoleAccess = (access || []).some((a: any) => a[actionField] === true);
      if (!hasRoleAccess) {
        // Check if it's a core module (view always allowed)
        const coreModules = [
          "dashboard", "leads", "deals", "calling_tracker", "tasks",
          "settings", "targets", "quotations", "board_dashboard", "clients",
        ];
        if (!(action === "view" && coreModules.includes(module))) {
          return new Response(JSON.stringify({ allowed: false, reason: "no_role" }), {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }
    }

    // 2. Check plan feature access
    if (feature_key) {
      // Get tenant plan
      const { data: tenant } = await supabase
        .from("tenants")
        .select("plan, status")
        .eq("id", tenantId)
        .single();

      if (tenant?.status === "suspended" || tenant?.status === "locked") {
        return new Response(JSON.stringify({ allowed: false, reason: "locked" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Get plan_id
      const { data: planMaster } = await supabase
        .from("plans_master")
        .select("id")
        .eq("plan_key", tenant?.plan || "starter")
        .eq("is_active", true)
        .maybeSingle();

      if (planMaster) {
        const { data: featureMaster } = await supabase
          .from("plan_features_master")
          .select("id, is_core_feature")
          .eq("feature_key", feature_key)
          .eq("is_active", true)
          .maybeSingle();

        if (featureMaster && !featureMaster.is_core_feature) {
          const { data: mapping } = await supabase
            .from("plan_feature_mapping")
            .select("is_enabled")
            .eq("plan_id", planMaster.id)
            .eq("feature_id", featureMaster.id)
            .maybeSingle();

          if (!mapping?.is_enabled) {
            // Check feature trial
            const { data: trial } = await supabase
              .from("feature_trials")
              .select("expires_at")
              .eq("tenant_id", tenantId)
              .eq("feature_key", feature_key)
              .eq("is_active", true)
              .maybeSingle();

            const trialActive = trial && new Date(trial.expires_at).getTime() > Date.now();
            if (!trialActive) {
              return new Response(JSON.stringify({ allowed: false, reason: "no_plan" }), {
                status: 403,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              });
            }
          }
        }
      }
    }

    // 3. Check addon access
    if (addon_key) {
      const { data: addon } = await supabase
        .from("tenant_addons")
        .select("is_enabled")
        .eq("tenant_id", tenantId)
        .eq("addon_key", addon_key)
        .maybeSingle();

      if (!addon?.is_enabled) {
        // Check addon trial
        const { data: trial } = await supabase
          .from("feature_trials")
          .select("expires_at")
          .eq("tenant_id", tenantId)
          .eq("addon_key", addon_key)
          .eq("is_active", true)
          .maybeSingle();

        const trialActive = trial && new Date(trial.expires_at).getTime() > Date.now();
        if (!trialActive) {
          return new Response(JSON.stringify({ allowed: false, reason: "no_addon" }), {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }
    }

    return new Response(JSON.stringify({ allowed: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
