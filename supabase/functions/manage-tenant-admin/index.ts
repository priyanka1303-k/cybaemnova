import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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

    // Verify super_admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const token = authHeader.replace("Bearer ", "");
    const { data: { user: saUser }, error: authErr } = await supabaseAdmin.auth.getUser(token);
    if (authErr || !saUser) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { data: roleData } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", saUser.id).eq("role", "super_admin").maybeSingle();
    if (!roleData) {
      return new Response(JSON.stringify({ error: "Forbidden: Super Admin only" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const body = await req.json();
    const { action } = body;

    const respond = (data: any, status = 200) =>
      new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const auditLog = async (actionType: string, tenantId: string, targetUserId: string | null, oldValues: any, newValues: any, metadata?: any) => {
      await supabaseAdmin.from("super_admin_audit_log").insert({
        admin_user_id: saUser.id,
        action_type: actionType,
        target_tenant_id: tenantId,
        target_user_id: targetUserId,
        entity_type: actionType.startsWith("subscription") || actionType.startsWith("plan") ? "subscription" : actionType.startsWith("user_limit") ? "user_limit" : "tenant_admin",
        old_values: oldValues,
        new_values: newValues,
        metadata: metadata || null,
      });
    };

    switch (action) {
      // ===== LIST TENANT ADMINS =====
      case "list_admins": {
        const { tenant_id } = body;

        // Primary: fetch users via profiles.tenant_id (handles orgs not using memberships table)
        const { data: profileUsers } = await supabaseAdmin
          .from("profiles")
          .select("id, email, full_name, mobile, is_active, created_at")
          .eq("tenant_id", tenant_id)
          .eq("is_active", true)
          .eq("is_deleted", false);

        // Supplemental: also check tenant_memberships for any additional users
        const { data: members } = await supabaseAdmin
          .from("tenant_memberships")
          .select("user_id, is_owner, is_active, joined_at")
          .eq("tenant_id", tenant_id)
          .eq("is_active", true);

        // Merge: combine both sources, deduplicate by user id
        const memberMap = new Map((members || []).map((m: any) => [m.user_id, m]));
        const profileMap = new Map((profileUsers || []).map((p: any) => [p.id, p]));

        // Add membership-only users not already in profiles query
        const memberOnlyIds = (members || [])
          .filter((m: any) => !profileMap.has(m.user_id))
          .map((m: any) => m.user_id);

        let extraProfiles: any[] = [];
        if (memberOnlyIds.length > 0) {
          const { data: ep } = await supabaseAdmin
            .from("profiles")
            .select("id, email, full_name, mobile, is_active, created_at")
            .in("id", memberOnlyIds);
          extraProfiles = ep || [];
        }

        const allProfiles = [...(profileUsers || []), ...extraProfiles];
        if (allProfiles.length === 0) return respond({ admins: [] });

        const allUserIds = allProfiles.map((p: any) => p.id);
        const { data: roles } = await supabaseAdmin
          .from("user_roles")
          .select("user_id, role")
          .in("user_id", allUserIds);

        const roleMap = new Map((roles || []).map((r: any) => [r.user_id, r.role]));

        const admins = allProfiles.map((p: any) => ({
          ...p,
          role: roleMap.get(p.id) || "sales_executive",
          is_owner: memberMap.get(p.id)?.is_owner || false,
          joined_at: memberMap.get(p.id)?.joined_at || p.created_at,
          membership_active: memberMap.has(p.id) ? memberMap.get(p.id)?.is_active : true,
        }));

        return respond({ admins });
      }

      // ===== CREATE ADMIN =====
      case "create_admin": {
        const { tenant_id, email, password, full_name, mobile, role } = body;

        // Validate
        if (!email || !password || !full_name) return respond({ error: "Email, password, and name required" }, 400);
        if (password.length < 8) return respond({ error: "Password must be at least 8 characters" }, 400);

        // Check unique email
        const { data: existing } = await supabaseAdmin.from("profiles").select("id").eq("email", email.toLowerCase()).maybeSingle();
        if (existing) return respond({ error: "Email already exists" }, 400);

        // Create auth user
        const { data: authData, error: createErr } = await supabaseAdmin.auth.admin.createUser({
          email: email.toLowerCase(),
          password,
          email_confirm: true,
          user_metadata: { full_name, role: role || "admin" },
        });
        if (createErr) return respond({ error: createErr.message }, 400);

        const newUserId = authData.user.id;

        // Update profile with tenant
        await supabaseAdmin.from("profiles").update({
          mobile: mobile || null,
          tenant_id: tenant_id,
          is_active: true,
          user_status: "active",
        }).eq("id", newUserId);

        // Set role
        await supabaseAdmin.from("user_roles").upsert({ user_id: newUserId, role: role || "admin" }, { onConflict: "user_id" });

        // Add to tenant membership
        await supabaseAdmin.from("tenant_memberships").insert({
          tenant_id,
          user_id: newUserId,
          is_owner: false,
          is_active: true,
        });

        await auditLog("admin_create", tenant_id, newUserId, null, { email, full_name, role });

        return respond({ success: true, user_id: newUserId });
      }

      // ===== UPDATE ADMIN =====
      case "update_admin": {
        const { tenant_id, user_id, full_name, mobile, role, is_active } = body;

        const { data: oldProfile } = await supabaseAdmin.from("profiles").select("*").eq("id", user_id).single();
        const updates: Record<string, any> = {};
        if (full_name !== undefined) updates.full_name = full_name;
        if (mobile !== undefined) updates.mobile = mobile;
        if (is_active !== undefined) updates.is_active = is_active;
        updates.updated_at = new Date().toISOString();

        if (Object.keys(updates).length > 1) {
          await supabaseAdmin.from("profiles").update(updates).eq("id", user_id);
        }

        if (role) {
          await supabaseAdmin.from("user_roles").upsert({ user_id, role }, { onConflict: "user_id" });
        }

        await auditLog("admin_edit", tenant_id, user_id, oldProfile, { ...updates, role });

        return respond({ success: true });
      }

      // ===== UPDATE EMAIL =====
      case "update_email": {
        const { tenant_id, user_id, new_email } = body;
        if (!new_email) return respond({ error: "New email required" }, 400);

        // Check unique
        const { data: existingEmail } = await supabaseAdmin.from("profiles").select("id").eq("email", new_email.toLowerCase()).maybeSingle();
        if (existingEmail && existingEmail.id !== user_id) return respond({ error: "Email already in use" }, 400);

        const { data: oldProfile } = await supabaseAdmin.from("profiles").select("email").eq("id", user_id).single();

        // Update auth email
        const { error: emailErr } = await supabaseAdmin.auth.admin.updateUserById(user_id, { email: new_email.toLowerCase() });
        if (emailErr) return respond({ error: emailErr.message }, 400);

        // Update profile
        await supabaseAdmin.from("profiles").update({ email: new_email.toLowerCase(), updated_at: new Date().toISOString() }).eq("id", user_id);

        // Sign out all sessions
        await supabaseAdmin.auth.admin.signOut(user_id, "global");

        await auditLog("email_change", tenant_id, user_id, { email: oldProfile?.email }, { email: new_email });

        return respond({ success: true });
      }

      // ===== RESET PASSWORD =====
      case "reset_password": {
        const { tenant_id, user_id, temp_password, send_reset_email } = body;

        if (send_reset_email) {
          // Get user email
          const { data: profile } = await supabaseAdmin.from("profiles").select("email").eq("id", user_id).single();
          if (profile?.email) {
            await supabaseAdmin.auth.admin.generateLink({ type: "recovery", email: profile.email });
          }
        } else if (temp_password) {
          if (temp_password.length < 8) return respond({ error: "Temp password must be at least 8 characters" }, 400);
          const { error } = await supabaseAdmin.auth.admin.updateUserById(user_id, { password: temp_password });
          if (error) return respond({ error: error.message }, 400);
        }

        // Force logout
        await supabaseAdmin.auth.admin.signOut(user_id, "global");

        await auditLog("password_reset", tenant_id, user_id, null, { method: send_reset_email ? "email" : "temp_password" });

        return respond({ success: true });
      }

      // ===== FORCE LOGOUT =====
      case "force_logout": {
        const { tenant_id, user_id } = body;
        await supabaseAdmin.auth.admin.signOut(user_id, "global");
        await auditLog("force_logout", tenant_id, user_id, null, { action: "all_sessions_invalidated" });
        return respond({ success: true });
      }

      // ===== DEACTIVATE =====
      case "deactivate_admin": {
        const { tenant_id, user_id } = body;
        await supabaseAdmin.from("profiles").update({ is_active: false, user_status: "disabled", updated_at: new Date().toISOString() }).eq("id", user_id);
        await supabaseAdmin.from("tenant_memberships").update({ is_active: false }).eq("tenant_id", tenant_id).eq("user_id", user_id);
        await supabaseAdmin.auth.admin.signOut(user_id, "global");
        await auditLog("admin_deactivate", tenant_id, user_id, null, { status: "disabled" });
        return respond({ success: true });
      }

      // ===== REACTIVATE =====
      case "reactivate_admin": {
        const { tenant_id, user_id } = body;
        await supabaseAdmin.from("profiles").update({ is_active: true, user_status: "active", updated_at: new Date().toISOString() }).eq("id", user_id);
        await supabaseAdmin.from("tenant_memberships").update({ is_active: true }).eq("tenant_id", tenant_id).eq("user_id", user_id);
        await auditLog("admin_reactivate", tenant_id, user_id, null, { status: "active" });
        return respond({ success: true });
      }

      // ===== DELETE ADMIN =====
      case "delete_admin": {
        const { tenant_id, user_id } = body;

        // Check if owner
        const { data: membership } = await supabaseAdmin.from("tenant_memberships").select("is_owner").eq("tenant_id", tenant_id).eq("user_id", user_id).single();
        if (membership?.is_owner) return respond({ error: "Cannot delete tenant owner. Transfer ownership first." }, 400);

        // Soft delete
        await supabaseAdmin.from("profiles").update({ is_deleted: true, is_active: false, user_status: "exit", deleted_at: new Date().toISOString(), deleted_by: saUser.id }).eq("id", user_id);
        await supabaseAdmin.from("tenant_memberships").update({ is_active: false }).eq("tenant_id", tenant_id).eq("user_id", user_id);
        await supabaseAdmin.auth.admin.signOut(user_id, "global");

        await auditLog("admin_delete", tenant_id, user_id, null, { soft_delete: true });
        return respond({ success: true });
      }

      // ===== SUBSCRIPTION ACTIONS =====
      case "update_subscription": {
        const { tenant_id, plan_name, billing_interval, discount_percent, price_per_user, active_users, status } = body;

        const { data: oldSub } = await supabaseAdmin.from("tenant_subscriptions").select("*").eq("tenant_id", tenant_id).maybeSingle();

        // Build upsert payload — always include tenant_id and required fields for new row
        const upsertPayload: Record<string, any> = {
          tenant_id,
          plan_name: plan_name || oldSub?.plan_name || "free",
          billing_interval: billing_interval || oldSub?.billing_interval || "monthly",
          price_per_user: price_per_user !== undefined ? Number(price_per_user) : (oldSub?.price_per_user ?? 0),
          currency: oldSub?.currency || "INR",
          active_users: active_users !== undefined ? Number(active_users) : (oldSub?.active_users ?? 1),
          is_active: true,
          updated_at: new Date().toISOString(),
        };
        if (discount_percent !== undefined) upsertPayload.discount_percent = Number(discount_percent);

        // Upsert handles both create and update cases
        await supabaseAdmin
          .from("tenant_subscriptions")
          .upsert(upsertPayload, { onConflict: "tenant_id" });

        // Sync tenant.plan and optionally status
        const tenantUpdates: Record<string, any> = { updated_at: new Date().toISOString() };
        if (plan_name) tenantUpdates.plan = plan_name;
        if (status) tenantUpdates.status = status;
        await supabaseAdmin.from("tenants").update(tenantUpdates).eq("id", tenant_id);

        await auditLog("subscription_change", tenant_id, null, oldSub, upsertPayload);
        return respond({ success: true });
      }

      // ===== USER LIMIT =====
      case "update_user_limit": {
        const { tenant_id, max_users } = body;
        if (!max_users || max_users < 1) return respond({ error: "Invalid user limit" }, 400);

        const { data: oldTenant } = await supabaseAdmin.from("tenants").select("max_users").eq("id", tenant_id).single();
        await supabaseAdmin.from("tenants").update({ max_users, updated_at: new Date().toISOString() }).eq("id", tenant_id);

        await auditLog("user_limit_change", tenant_id, null, { max_users: oldTenant?.max_users }, { max_users });
        return respond({ success: true });
      }

      // ===== MANUAL PAYMENT =====
      case "record_payment": {
        const { tenant_id, amount, currency, method, reference, notes } = body;

        // Insert into payment log (using audit log for now)
        await auditLog("manual_payment", tenant_id, null, null, { amount, currency, method, reference, notes });

        // Activate subscription if suspended
        const { data: tenant } = await supabaseAdmin.from("tenants").select("status").eq("id", tenant_id).single();
        if (tenant?.status === "suspended" || tenant?.status === "locked") {
          await supabaseAdmin.from("tenants").update({ status: "active", is_read_only: false, updated_at: new Date().toISOString() }).eq("id", tenant_id);
          await supabaseAdmin.from("tenant_subscriptions").update({ is_active: true, updated_at: new Date().toISOString() }).eq("tenant_id", tenant_id);
        }

        return respond({ success: true });
      }

      // ===== CREATE TENANT =====
      case "create_tenant": {
        const { company_name, admin_name, admin_email, admin_password, plan, user_limit, trial_days, country, currency } = body;

        if (!company_name || !admin_name || !admin_email || !admin_password) {
          return respond({ error: "Company name, admin name, email and password are required" }, 400);
        }
        if (admin_password.length < 8) return respond({ error: "Password must be at least 8 characters" }, 400);

        // Check email uniqueness
        const { data: emailCheck } = await supabaseAdmin.from("profiles").select("id").eq("email", admin_email.toLowerCase()).maybeSingle();
        if (emailCheck) return respond({ error: "Email already exists" }, 400);

        const slug = company_name.toLowerCase().trim().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-");
        const now = new Date();
        const trialEnd = new Date(now.getTime() + (trial_days || 7) * 24 * 60 * 60 * 1000);

        // Create tenant
        const { data: newTenant, error: tenantErr } = await supabaseAdmin
          .from("tenants")
          .insert({
            name: company_name.trim(),
            slug,
            company_domain: slug,
            country: country || "India",
            currency: currency || "INR",
            status: plan === "trial" || !plan ? "trial" : "active",
            plan: plan || "trial",
            max_users: user_limit || 5,
            user_limit: user_limit || 5,
            trial_starts_at: now.toISOString(),
            trial_expires_at: trialEnd.toISOString(),
            is_read_only: false,
          })
          .select()
          .single();

        if (tenantErr) return respond({ error: "Failed to create tenant: " + tenantErr.message }, 500);

        // Create admin auth user
        const { data: newAuthData, error: newAuthErr } = await supabaseAdmin.auth.admin.createUser({
          email: admin_email.toLowerCase().trim(),
          password: admin_password,
          email_confirm: true,
          user_metadata: { full_name: admin_name.trim(), role: "admin", tenant_id: newTenant.id },
        });

        if (newAuthErr) {
          await supabaseAdmin.from("tenants").delete().eq("id", newTenant.id);
          return respond({ error: "Failed to create admin: " + newAuthErr.message }, 400);
        }

        const newAdminId = newAuthData.user.id;

        // Set tenant primary admin
        await supabaseAdmin.from("tenants").update({ primary_admin_id: newAdminId }).eq("id", newTenant.id);

        // Update profile
        await supabaseAdmin.from("profiles").upsert({
          id: newAdminId,
          email: admin_email.toLowerCase().trim(),
          full_name: admin_name.trim(),
          tenant_id: newTenant.id,
          is_active: true,
          lifecycle_state: "active",
        });

        // Create membership
        await supabaseAdmin.from("tenant_memberships").insert({
          tenant_id: newTenant.id,
          user_id: newAdminId,
          is_owner: true,
          is_active: true,
        });

        // Set role
        await supabaseAdmin.from("user_roles").upsert({ user_id: newAdminId, role: "admin" }, { onConflict: "user_id" });

        // Create subscription record
        await supabaseAdmin.from("tenant_subscriptions").insert({
          tenant_id: newTenant.id,
          plan_name: plan || "trial",
          price_per_user: 0,
          currency: currency || "INR",
          billing_interval: "monthly",
          active_users: 1,
          is_active: true,
        });

        await auditLog("tenant_create", newTenant.id, newAdminId, null, {
          company_name,
          admin_email,
          plan: plan || "trial",
          user_limit: user_limit || 5,
          trial_days: trial_days || 7,
        });

        return respond({ success: true, tenant_id: newTenant.id });
      }

      default:
        return respond({ error: `Unknown action: ${action}` }, 400);
    }
  } catch (error: unknown) {
    console.error("Error:", error);
    const msg = error instanceof Error ? error.message : "Unexpected error";
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
