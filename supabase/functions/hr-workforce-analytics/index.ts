import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const auth = req.headers.get("Authorization") || "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: corsHeaders });

    const { data: profile } = await supabase.from("profiles").select("tenant_id").eq("id", user.id).single();
    const tenantId = (profile as any)?.tenant_id;
    if (!tenantId) return new Response(JSON.stringify({ error: "no tenant" }), { status: 400, headers: corsHeaders });

    // Pull workforce snapshot
    const [empRes, attRes, leaveRes, lifeRes] = await Promise.all([
      supabase.from("hr_employees").select("id,full_name,department,designation,joining_date,employment_status,lifecycle_stage").eq("tenant_id", tenantId).limit(500),
      supabase.from("hr_attendance").select("employee_id,status,attendance_date,total_hours,late_minutes").eq("tenant_id", tenantId).gte("attendance_date", new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10)).limit(5000),
      supabase.from("hr_leave_requests").select("employee_id,status,total_days,from_date").eq("tenant_id", tenantId).gte("from_date", new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10)).limit(2000),
      supabase.from("hr_lifecycle_events").select("employee_id,from_stage,to_stage,effective_date").eq("tenant_id", tenantId).limit(1000),
    ]);

    const snapshot = {
      employees: empRes.data?.length || 0,
      attendance_records: attRes.data?.length || 0,
      leave_records: leaveRes.data?.length || 0,
      sample_employees: (empRes.data || []).slice(0, 30),
      attendance_aggregate: aggregateAttendance(attRes.data || []),
      leave_aggregate: aggregateLeave(leaveRes.data || []),
      recent_lifecycle: (lifeRes.data || []).slice(0, 20),
    };

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) return new Response(JSON.stringify({ error: "AI gateway not configured" }), { status: 500, headers: corsHeaders });

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You are an HR workforce analyst. Return a JSON object with keys: attendance_trends (string), attrition_risks (array of {name, score 0-100, reason}), productivity_insights (string), engagement_signals (string), top_recommendations (array of strings). Keep concise." },
          { role: "user", content: `Analyze this workforce snapshot and return JSON only:\n${JSON.stringify(snapshot)}` },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiRes.ok) {
      const txt = await aiRes.text();
      return new Response(JSON.stringify({ error: "AI failed", detail: txt, status: aiRes.status }), { status: aiRes.status, headers: corsHeaders });
    }

    const aiJson = await aiRes.json();
    const content = aiJson.choices?.[0]?.message?.content || "{}";
    let parsed: any = {};
    try { parsed = JSON.parse(content); } catch { parsed = { raw: content }; }

    return new Response(JSON.stringify({ snapshot_meta: { employees: snapshot.employees }, insights: parsed }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: corsHeaders });
  }
});

function aggregateAttendance(rows: any[]) {
  const byEmp: Record<string, { present: number; absent: number; late: number; hours: number }> = {};
  for (const r of rows) {
    const k = r.employee_id;
    if (!byEmp[k]) byEmp[k] = { present: 0, absent: 0, late: 0, hours: 0 };
    if (r.status === "present") byEmp[k].present++;
    else if (r.status === "absent") byEmp[k].absent++;
    if ((r.late_minutes || 0) > 0) byEmp[k].late++;
    byEmp[k].hours += r.total_hours || 0;
  }
  return byEmp;
}

function aggregateLeave(rows: any[]) {
  const byEmp: Record<string, { taken: number; pending: number; rejected: number }> = {};
  for (const r of rows) {
    const k = r.employee_id;
    if (!byEmp[k]) byEmp[k] = { taken: 0, pending: 0, rejected: 0 };
    if (r.status === "approved") byEmp[k].taken += r.total_days || 0;
    else if (r.status === "pending") byEmp[k].pending++;
    else if (r.status === "rejected") byEmp[k].rejected++;
  }
  return byEmp;
}
