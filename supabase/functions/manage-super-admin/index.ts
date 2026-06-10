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

  const headers = { ...corsHeaders, "Content-Type": "application/json" };

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Verify requesting user is super_admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user: requestingUser }, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !requestingUser) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers });
    }

    const { data: roleCheck } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", requestingUser.id)
      .eq("role", "super_admin")
      .maybeSingle();

    if (!roleCheck) {
      return new Response(JSON.stringify({ error: "Only super admins can perform this action" }), { status: 403, headers });
    }

    const body = await req.json();
    const { action, target_user_id, full_name, email, password, is_active } = body;

    if (!target_user_id || !action) {
      return new Response(JSON.stringify({ error: "target_user_id and action are required" }), { status: 400, headers });
    }

    // Protect the primary SA identity from being edited by anyone other than itself
    const PRIMARY_SA_EMAIL = "nova@cybaemtech.com";
    const { data: targetProfile } = await supabaseAdmin
      .from("profiles")
      .select("id, email")
      .eq("id", target_user_id)
      .maybeSingle();

    if (!targetProfile) {
      return new Response(JSON.stringify({ error: "Target user not found" }), { status: 404, headers });
    }

    const isPrimarySA = (targetProfile.email || "").toLowerCase() === PRIMARY_SA_EMAIL;
    const isSelf = target_user_id === requestingUser.id;
    if (isPrimarySA && !isSelf) {
      return new Response(
        JSON.stringify({ error: "The primary super admin can only be edited by themselves" }),
        { status: 403, headers },
      );
    }

    // Best-effort audit log of every privileged mutation
    const auditPayload = {
      actor_user_id: requestingUser.id,
      target_user_id,
      action,
      details: {
        has_full_name: full_name !== undefined,
        has_email: email !== undefined,
        has_password: password !== undefined,
        is_active,
      },
    } as unknown as Record<string, unknown>;
    try {
      await supabaseAdmin.from("super_admin_audit_log").insert(auditPayload);
    } catch (_) { /* non-fatal */ }


    if (action === "update_profile") {
      // Update profile fields (name, is_active)
      const profileUpdate: Record<string, unknown> = {};
      if (full_name !== undefined && full_name.trim().length >= 2) {
        profileUpdate.full_name = full_name.trim();
      }
      if (is_active !== undefined) {
        profileUpdate.is_active = is_active;
        profileUpdate.user_status = is_active ? "active" : "disabled";
        if (!is_active) {
          profileUpdate.lifecycle_state = "disabled";
        } else {
          profileUpdate.lifecycle_state = "active";
        }
      }

      if (Object.keys(profileUpdate).length > 0) {
        const { error: profileError } = await supabaseAdmin
          .from("profiles")
          .update(profileUpdate)
          .eq("id", target_user_id);

        if (profileError) {
          return new Response(JSON.stringify({ error: profileError.message }), { status: 400, headers });
        }
      }

      // Update auth user metadata if name changed
      if (full_name !== undefined && full_name.trim().length >= 2) {
        await supabaseAdmin.auth.admin.updateUserById(target_user_id, {
          user_metadata: { full_name: full_name.trim() },
        });
      }

      // If disabling, also ban the auth user; if enabling, unban
      if (is_active !== undefined) {
        await supabaseAdmin.auth.admin.updateUserById(target_user_id, {
          ban_duration: is_active ? "none" : "876600h", // ~100 years
        });
      }

      return new Response(JSON.stringify({ success: true }), { status: 200, headers });
    }

    if (action === "update_email") {
      if (!email || !email.trim()) {
        return new Response(JSON.stringify({ error: "Email is required" }), { status: 400, headers });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) {
        return new Response(JSON.stringify({ error: "Invalid email format" }), { status: 400, headers });
      }

      // Check if email already in use
      const { data: existingProfile } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .ilike("email", normalizedEmail)
        .neq("id", target_user_id)
        .maybeSingle();

      if (existingProfile) {
        return new Response(JSON.stringify({ error: "Email already in use by another user" }), { status: 409, headers });
      }

      // Update auth email
      const { error: authUpdateError } = await supabaseAdmin.auth.admin.updateUserById(target_user_id, {
        email: normalizedEmail,
        email_confirm: true,
      });

      if (authUpdateError) {
        return new Response(JSON.stringify({ error: authUpdateError.message }), { status: 400, headers });
      }

      // Update profile email
      await supabaseAdmin.from("profiles").update({ email: normalizedEmail }).eq("id", target_user_id);

      return new Response(JSON.stringify({ success: true }), { status: 200, headers });
    }

    if (action === "update_password") {
      if (!password || password.length < 8) {
        return new Response(JSON.stringify({ error: "Password must be at least 8 characters" }), { status: 400, headers });
      }

      const { error: pwError } = await supabaseAdmin.auth.admin.updateUserById(target_user_id, {
        password,
      });

      if (pwError) {
        return new Response(JSON.stringify({ error: pwError.message }), { status: 400, headers });
      }

      return new Response(JSON.stringify({ success: true }), { status: 200, headers });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400, headers });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unexpected error";
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers });
  }
});
