import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, email, password } = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    if (action === "login") {
      if (!email || !password) {
        return new Response(
          JSON.stringify({ error: "Email and password are required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Authenticate user
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        return new Response(
          JSON.stringify({ error: authError.message }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const userId = authData.user.id;

      // Check if user has extension access
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .single();

      // Check if extension is enabled for tenant
      const { data: profileData } = await supabase
        .from("profiles")
        .select("tenant_id, full_name, is_active")
        .eq("id", userId)
        .single();

      if (!profileData?.is_active) {
        return new Response(
          JSON.stringify({ error: "Account is disabled" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Check extension settings for tenant
      const { data: extensionSettings } = await supabase
        .from("chrome_extension_settings")
        .select("*")
        .eq("tenant_id", profileData.tenant_id)
        .single();

      // If settings exist and extension is disabled
      if (extensionSettings && !extensionSettings.is_enabled) {
        return new Response(
          JSON.stringify({ error: "Chrome extension is disabled for your organization" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Check role-based access
      const allowedRoles = extensionSettings?.allowed_roles || ["admin", "sales_executive", "branch_manager"];
      if (roleData && !allowedRoles.includes(roleData.role)) {
        return new Response(
          JSON.stringify({ error: "Your role does not have extension access" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Log extension login
      await supabase.from("chrome_extension_logs").insert({
        user_id: userId,
        tenant_id: profileData.tenant_id,
        action: "login",
        metadata: { source: "chrome_extension" },
      });

      return new Response(
        JSON.stringify({
          token: authData.session.access_token,
          user: {
            id: userId,
            email: authData.user.email,
            name: profileData.full_name,
            role: roleData?.role || "user",
            tenant_id: profileData.tenant_id,
          },
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Extension auth error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Authentication failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
