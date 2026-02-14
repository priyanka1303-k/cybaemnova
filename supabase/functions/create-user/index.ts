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
    
    // Create admin client with service role
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Verify the requesting user is an admin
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

    const { data: roleData } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", requestingUser.id)
      .single();

    if (roleData?.role !== "admin") {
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

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(payload.email)) {
      return new Response(
        JSON.stringify({ error: "Invalid email format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate password length
    if (payload.password.length < 8) {
      return new Response(
        JSON.stringify({ error: "Password must be at least 8 characters" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if email already exists
    const { data: existingUser } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("email", payload.email.toLowerCase())
      .maybeSingle();

    if (existingUser) {
      return new Response(
        JSON.stringify({ error: "A user with this email already exists" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create the auth user
    const { data: authData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: payload.email.toLowerCase(),
      password: payload.password,
      email_confirm: true, // Auto-confirm email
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

    // Update profile with additional fields
    const profileUpdate: Record<string, any> = {
      mobile: payload.mobile || null,
      branch_id: payload.branch_id || null,
      city: payload.city || null,
      is_active: true,
      user_status: 'active',
    };

    // Add optional fields if provided
    if (payload.pod) {
      profileUpdate.pod = payload.pod;
    }
    if (payload.reports_to) {
      profileUpdate.reports_to = payload.reports_to;
    }
    if (payload.primary_team_id) {
      profileUpdate.primary_team_id = payload.primary_team_id;
    }
    if (payload.start_date) {
      profileUpdate.start_date = payload.start_date;
    }

    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update(profileUpdate)
      .eq("id", newUserId);

    if (profileError) {
      console.error("Profile update error:", profileError);
      // Don't fail the whole operation, just log it
    }

    // Update user role (trigger already creates default role, we just update it)
    const roleToSet = payload.role || 'sales_executive';
    const { error: roleError } = await supabaseAdmin
      .from("user_roles")
      .update({ role: roleToSet })
      .eq("user_id", newUserId);

    if (roleError) {
      console.error("Role update error:", roleError);
      // Try to insert if update failed (race condition with trigger)
      const { error: roleInsertError } = await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: newUserId, role: roleToSet });
      
      if (roleInsertError) {
        console.error("Role insert error:", roleInsertError);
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
