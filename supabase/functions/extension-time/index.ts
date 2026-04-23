// CRM Nova — Time Tracker edge function for Chrome Extension
// Maps to public.time_entries (start/stop/log/list) with module_type + related_record_*
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const ENTITY_TO_MODULE: Record<string, string> = {
  lead: "sales",
  deal: "sales",
  task: "delivery",
  prospect: "sales",
  general: "general",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: claimsErr } = await supabase.auth.getUser(token);
    if (claimsErr || !claims?.user) return jsonResponse({ error: "Invalid token" }, 401);
    const userId = claims.user.id;

    const { data: profile } = await supabase
      .from("profiles")
      .select("tenant_id")
      .eq("id", userId)
      .single();
    const tenantId = profile?.tenant_id ?? null;

    const payload = await req.json().catch(() => ({}));
    const action: string = payload.action || "active";

    // ============ ACTIVE TIMER ============
    if (action === "active") {
      const { data, error } = await supabase
        .from("time_entries")
        .select("id, start_time, notes, module_type, related_record_id, related_record_name, project_id, task_id")
        .eq("user_id", userId)
        .eq("is_running", true)
        .order("start_time", { ascending: false })
        .maybeSingle();
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({ active: data || null });
    }

    // ============ START TIMER ============
    if (action === "start") {
      // Stop any running timers first (one active at a time)
      const stopAt = new Date().toISOString();
      await supabase
        .from("time_entries")
        .update({ is_running: false, end_time: stopAt })
        .eq("user_id", userId)
        .eq("is_running", true);

      const entityType: string = (payload.entity_type || "general").toString();
      const entityId: string | null = payload.entity_id || null;
      const entityName: string = (payload.entity_name || "").toString().slice(0, 200);
      const activityType: string = (payload.activity_type || "Client Work").toString().slice(0, 100);
      const moduleType = ENTITY_TO_MODULE[entityType] || "general";

      const insertRow: Record<string, unknown> = {
        user_id: userId,
        tenant_id: tenantId,
        start_time: new Date().toISOString(),
        is_running: true,
        is_billable: payload.is_billable ?? true,
        is_manual: false,
        entry_date: new Date().toISOString().split("T")[0],
        notes: `[${activityType}]${entityName ? " " + entityName : ""}`,
        module_type: moduleType,
        related_record_id: entityType === "task" ? null : entityId,
        related_record_name: entityName || null,
      };
      // For tasks, populate task_id which the CRM uses natively
      if (entityType === "task" && entityId) {
        insertRow.task_id = entityId;
      }
      // For deals/leads, store id in related_record_id (no FK constraint there)
      const { data, error } = await supabase
        .from("time_entries")
        .insert(insertRow as any)
        .select("id, start_time, notes, module_type, related_record_id, related_record_name, task_id")
        .single();
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({ active: data });
    }

    // ============ STOP TIMER ============
    if (action === "stop") {
      const id: string | undefined = payload.id;
      const endTime = new Date().toISOString();
      let q = supabase
        .from("time_entries")
        .update({ is_running: false, end_time: endTime })
        .eq("user_id", userId)
        .eq("is_running", true);
      if (id) q = q.eq("id", id);
      const { data, error } = await q.select("id, start_time, end_time, duration_minutes").single();
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({ stopped: data });
    }

    // ============ LOG (offline / completed session from background) ============
    if (action === "log") {
      const start = payload.start_time;
      const end = payload.end_time;
      if (!start || !end) return jsonResponse({ error: "start_time and end_time required" }, 400);
      const entityType: string = (payload.entity_type || "general").toString();
      const entityId: string | null = payload.entity_id || null;
      const entityName: string = (payload.entity_name || "").toString().slice(0, 200);
      const activityType: string = (payload.activity_type || "Client Work").toString().slice(0, 100);
      const moduleType = ENTITY_TO_MODULE[entityType] || "general";

      const row: Record<string, unknown> = {
        user_id: userId,
        tenant_id: tenantId,
        start_time: start,
        end_time: end,
        is_running: false,
        is_billable: payload.is_billable ?? true,
        is_manual: true,
        manual_reason: payload.manual_reason || "Logged from Chrome Extension",
        entry_date: String(start).split("T")[0],
        notes: `[${activityType}]${entityName ? " " + entityName : ""}`,
        module_type: moduleType,
        related_record_id: entityType === "task" ? null : entityId,
        related_record_name: entityName || null,
      };
      if (entityType === "task" && entityId) row.task_id = entityId;

      const { data, error } = await supabase
        .from("time_entries")
        .insert(row as any)
        .select("id, start_time, end_time, duration_minutes")
        .single();
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({ logged: data });
    }

    // ============ TODAY SUMMARY ============
    if (action === "today") {
      const today = new Date().toISOString().split("T")[0];
      const { data, error } = await supabase
        .from("time_entries")
        .select("id, duration_minutes, notes, related_record_name, module_type, is_running, start_time, end_time")
        .eq("user_id", userId)
        .eq("entry_date", today)
        .order("start_time", { ascending: false })
        .limit(50);
      if (error) return jsonResponse({ error: error.message }, 500);
      const entries = data || [];
      const totalMin = entries.reduce((s, e: any) => s + (e.duration_minutes || 0), 0);
      // Breakdown by activity tag inside notes (we prefix with [Activity])
      const breakdown: Record<string, number> = {};
      for (const e of entries as any[]) {
        const m = String(e.notes || "").match(/^\[([^\]]+)\]/);
        const k = m ? m[1] : (e.module_type || "Other");
        breakdown[k] = (breakdown[k] || 0) + (e.duration_minutes || 0);
      }
      return jsonResponse({
        total_minutes: totalMin,
        breakdown,
        entries: entries.slice(0, 10),
      });
    }

    // ============ CONTEXT OPTIONS (leads/deals/tasks for dropdowns) ============
    if (action === "context") {
      const search: string = (payload.search || "").toString().trim();
      const out: Record<string, Array<{ id: string; label: string; sub?: string }>> = {
        leads: [], deals: [], tasks: [],
      };

      // Leads — assigned to me OR created by me
      try {
        let q = supabase
          .from("leads")
          .select("id, lead_title, company_name")
          .eq("tenant_id", tenantId)
          .or(`assigned_to.eq.${userId},created_by.eq.${userId}`)
          .order("updated_at", { ascending: false })
          .limit(20);
        if (search) q = q.ilike("lead_title", `%${search}%`);
        const { data } = await q;
        out.leads = ((data || []) as any[]).map((l) => ({
          id: l.id,
          label: l.lead_title || l.company_name || "Untitled lead",
          sub: l.company_name || "",
        }));
      } catch { /* table/column variance ignored */ }

      // Deals
      try {
        let q = supabase
          .from("deals")
          .select("id, deal_name, client_name")
          .eq("tenant_id", tenantId)
          .order("updated_at", { ascending: false })
          .limit(20);
        if (search) q = q.ilike("deal_name", `%${search}%`);
        const { data } = await q;
        out.deals = ((data || []) as any[]).map((d) => ({
          id: d.id,
          label: d.deal_name || "Untitled deal",
          sub: d.client_name || "",
        }));
      } catch { /* ignore */ }

      // Tasks — assigned to me, not done
      try {
        let q = supabase
          .from("tasks")
          .select("id, title, status")
          .eq("assigned_to", userId)
          .neq("status", "completed")
          .order("updated_at", { ascending: false })
          .limit(25);
        if (search) q = q.ilike("title", `%${search}%`);
        const { data } = await q;
        out.tasks = ((data || []) as any[]).map((t) => ({
          id: t.id,
          label: t.title || "Untitled task",
          sub: t.status || "",
        }));
      } catch { /* ignore */ }

      return jsonResponse(out);
    }

    return jsonResponse({ error: `Unknown action: ${action}` }, 400);
  } catch (e) {
    console.error("extension-time error", e);
    return jsonResponse({ error: e instanceof Error ? e.message : "Time tracker error" }, 500);
  }
});
