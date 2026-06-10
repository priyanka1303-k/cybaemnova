import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CreateUserPayload {
  email: string;
  password: string;
  full_name: string;
  mobile?: string;
  role: string;
  pod?: string;
  reports_to?: string;
  primary_team_id?: string;
  start_date?: string;
  branch_id?: string | null;
  city?: string | null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Verify the requesting user is an admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "No authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user: requestingUser }, error: authError } = await supabaseAdmin.auth.getUser(token);
    
    if (authError || !requestingUser) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if user has admin or super_admin role
    const { data: roleData } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", requestingUser.id)
      .in("role", ["admin", "super_admin"]);

    const isAdmin = roleData && roleData.length > 0;
    if (!isAdmin) {
      return new Response(
        JSON.stringify({ error: "Only admins can create users" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const payload: CreateUserPayload = await req.json();
    console.log("Received create user payload:", { ...payload, password: "[REDACTED]" });

    // Validate required fields
    if (!payload.email || !payload.password || !payload.full_name) {
      return new Response(
        JSON.stringify({ error: "Email, password, and full name are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(payload.email)) {
      return new Response(
        JSON.stringify({ error: "Invalid email format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (payload.password.length < 8) {
      return new Response(
        JSON.stringify({ error: "Password must be at least 8 characters" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ====================================================
    // USER LIMIT ENFORCEMENT
    // ====================================================
    // Get the requesting user's tenant
    const { data: membership } = await supabaseAdmin
      .from("tenant_memberships")
      .select("tenant_id")
      .eq("user_id", requestingUser.id)
      .eq("is_active", true)
      .maybeSingle();

    if (membership?.tenant_id) {
      // Check tenant user limit using the security definer function
      const { data: limitCheck } = await supabaseAdmin.rpc("check_tenant_user_limit", {
        _tenant_id: membership.tenant_id,
      });

      if (limitCheck && !limitCheck.allowed) {
        console.log("User limit check failed:", limitCheck);
        return new Response(
          JSON.stringify({
            error: limitCheck.reason || "Cannot create user",
            code: "USER_LIMIT_EXCEEDED",
            current_users: limitCheck.current_users,
            max_users: limitCheck.max_users,
            plan: limitCheck.plan,
            status: limitCheck.status,
          }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Check if email already exists - use profile table (reliable, no pagination issues)
    const normalizedEmail = payload.email.toLowerCase().trim();
    const { data: existingProfile } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .ilike("email", normalizedEmail)
      .maybeSingle();

    if (existingProfile) {
      return new Response(
        JSON.stringify({ error: "A user with this email address has already been registered. Please use a different email." }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create the auth user
    const { data: authData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: normalizedEmail,
      password: payload.password,
      email_confirm: true,
      user_metadata: {
        full_name: payload.full_name,
        role: payload.role,
      },
    });

    if (createError) {
      console.error("Auth user creation error:", createError);
      return new Response(
        JSON.stringify({ error: createError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const newUserId = authData.user.id;
    console.log("Created auth user with ID:", newUserId);

    // Update profile with additional fields + tenant_id
    const profileUpdate: Record<string, any> = {
      mobile: payload.mobile || null,
      branch_id: payload.branch_id || null,
      city: payload.city || null,
      is_active: true,
      user_status: 'active',
    };

    // Set tenant_id from requesting admin's tenant
    if (membership?.tenant_id) {
      profileUpdate.tenant_id = membership.tenant_id;
    }

    if (payload.pod) profileUpdate.pod = payload.pod;
    if (payload.reports_to) profileUpdate.reports_to = payload.reports_to;
    if (payload.primary_team_id) profileUpdate.primary_team_id = payload.primary_team_id;
    if (payload.start_date) profileUpdate.start_date = payload.start_date;

    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update(profileUpdate)
      .eq("id", newUserId);

    if (profileError) {
      console.error("Profile update error:", profileError);
    }

    // Update user role — stamp tenant_id so tenant_isolation_clamp RLS lets
    // the new user read their own role row.
    const roleToSet = payload.role || 'sales_executive';
    const roleTenantPatch: Record<string, any> = { role: roleToSet };
    if (membership?.tenant_id) roleTenantPatch.tenant_id = membership.tenant_id;

    const { data: updatedRoles, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .update(roleTenantPatch)
      .eq("user_id", newUserId)
      .select("id");

    if (roleError || !updatedRoles || updatedRoles.length === 0) {
      const insertPayload: Record<string, any> = { user_id: newUserId, role: roleToSet };
      if (membership?.tenant_id) insertPayload.tenant_id = membership.tenant_id;
      const { error: roleInsertError } = await supabaseAdmin
        .from("user_roles")
        .insert(insertPayload);
      if (roleInsertError) console.error("Role insert error:", roleInsertError);
    }

    // Create tenant membership for new user
    if (membership?.tenant_id) {
      const { error: membershipError } = await supabaseAdmin
        .from("tenant_memberships")
        .insert({
          tenant_id: membership.tenant_id,
          user_id: newUserId,
          is_owner: false,
          is_active: true,
        });
      if (membershipError) {
        console.error("Membership creation error:", membershipError);
      }
    }

    // Create audit log
    await supabaseAdmin.from("audit_logs").insert({
      user_id: requestingUser.id,
      action: "CREATE",
      entity_type: "user",
      entity_id: newUserId,
      new_values: {
        email: payload.email,
        full_name: payload.full_name,
        role: payload.role,
        branch_id: payload.branch_id,
        city: payload.city,
        pod: payload.pod,
        reports_to: payload.reports_to,
        primary_team_id: payload.primary_team_id,
      },
    });

    console.log("User creation completed successfully:", newUserId);

    return new Response(
      JSON.stringify({ success: true, user_id: newUserId }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error:", error);
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
