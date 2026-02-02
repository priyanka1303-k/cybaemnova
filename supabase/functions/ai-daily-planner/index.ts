import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const AI_DISCLAIMER = "AI suggestions are advisory only. Final decisions require human approval.";

interface ActionItem {
  id: string;
  type: 'priority' | 'time_sensitive' | 'call' | 'follow_up' | 'risk' | 'opportunity';
  title: string;
  description: string;
  reason: string;
  confidence: 'low' | 'medium' | 'high';
  entityType?: string;
  entityId?: string;
  suggestedAction?: string;
  dueTime?: string;
  priority: number;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userId } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Fetch user's role
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .single();

    const userRole = roleData?.role || "sales_executive";

    // Fetch user's profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, branch_id")
      .eq("id", userId)
      .single();

    // Fetch assigned leads with intent signals
    const { data: leads } = await supabase
      .from("leads")
      .select("id, company_name, contact_name, call_status, created_at, last_activity_at, interested_services, intent_score")
      .eq("sales_executive_id", userId)
      .eq("is_archived", false)
      .limit(50);

    // Fetch closures/deals
    const { data: closures } = await supabase
      .from("closures")
      .select("id, lead_id, created_at, delivery_status, sla_start_date, sla_deadline")
      .eq("sales_executive_id", userId)
      .eq("is_archived", false)
      .limit(30);

    // Fetch pending tasks
    const { data: tasks } = await supabase
      .from("tasks")
      .select("id, title, description, status, priority, due_date")
      .eq("assigned_to", userId)
      .in("status", ["pending", "in_progress"])
      .limit(20);

    // Fetch call logs for today
    const today = new Date().toISOString().split("T")[0];
    const { data: todayCalls } = await supabase
      .from("call_logs")
      .select("id, contact_name, outcome")
      .eq("caller_id", userId)
      .gte("call_timestamp", today)
      .limit(20);

    // Fetch AI prospects with high intent
    const { data: hotProspects } = await supabase
      .from("ai_prospects")
      .select("id, company_name, unified_intent_score, call_immediately")
      .eq("assigned_to", userId)
      .gte("unified_intent_score", 70)
      .is("converted_lead_id", null)
      .limit(15);

    // Fetch SLA alerts
    const { data: slaAlerts } = await supabase
      .from("sla_alerts")
      .select("id, closure_id, alert_type, is_acknowledged")
      .eq("is_acknowledged", false)
      .limit(10);

    // Build context for AI
    const context = {
      userRole,
      userName: profile?.full_name || "User",
      stats: {
        totalLeads: leads?.length || 0,
        hotLeads: leads?.filter(l => (l.intent_score || 0) >= 80).length || 0,
        warmLeads: leads?.filter(l => (l.intent_score || 0) >= 50 && (l.intent_score || 0) < 80).length || 0,
        pendingTasks: tasks?.length || 0,
        callsMadeToday: todayCalls?.length || 0,
        hotProspects: hotProspects?.length || 0,
        activeSlaAlerts: slaAlerts?.length || 0,
      },
      leads: leads?.slice(0, 10).map(l => ({
        id: l.id,
        company: l.company_name,
        contact: l.contact_name,
        status: l.call_status,
        intentScore: l.intent_score || 0,
        daysSinceActivity: l.last_activity_at 
          ? Math.floor((Date.now() - new Date(l.last_activity_at).getTime()) / (1000 * 60 * 60 * 24))
          : 999,
      })),
      tasks: tasks?.map(t => ({
        id: t.id,
        title: t.title,
        priority: t.priority,
        dueDate: t.due_date,
        isOverdue: t.due_date && new Date(t.due_date) < new Date(),
      })),
      prospects: hotProspects?.map(p => ({
        id: p.id,
        company: p.company_name,
        score: p.unified_intent_score,
        callImmediately: p.call_immediately,
      })),
    };

    const systemPrompt = `You are an AI Daily Action Planner for a CRM system. Generate a personalized, prioritized action plan.

ROLE-SPECIFIC FOCUS:
- sales_executive: Focus on calls, follow-ups, deal progression, hot leads
- branch_manager: Focus on team risks, missed follow-ups, SLA alerts, performance gaps
- admin/founder: Focus on revenue risks, pipeline health, service issues

IMPORTANT RULES:
- Generate actionable, specific items
- Include clear reasons for each action
- Assign confidence levels based on data quality
- Prioritize time-sensitive items

OUTPUT FORMAT (JSON array):
{
  "actions": [
    {
      "id": "unique_id",
      "type": "priority|time_sensitive|call|follow_up|risk|opportunity",
      "title": "Short action title",
      "description": "What to do",
      "reason": "Why this is important now",
      "confidence": "low|medium|high",
      "entityType": "lead|closure|task|prospect",
      "entityId": "uuid",
      "suggestedAction": "Specific next step",
      "priority": 1-10
    }
  ],
  "summary": "Brief summary of today's focus",
  "disclaimer": "${AI_DISCLAIMER}"
}`;

    const userPrompt = `Generate today's action plan for ${context.userName} (${userRole}).

Current stats:
- Total Leads: ${context.stats.totalLeads}
- HOT Leads (80+): ${context.stats.hotLeads}
- WARM Leads (50-79): ${context.stats.warmLeads}
- Pending Tasks: ${context.stats.pendingTasks}
- Calls Made Today: ${context.stats.callsMadeToday}
- HOT Prospects: ${context.stats.hotProspects}
- Active SLA Alerts: ${context.stats.activeSlaAlerts}

Top leads needing attention:
${JSON.stringify(context.leads, null, 2)}

Pending tasks:
${JSON.stringify(context.tasks, null, 2)}

Hot prospects to call:
${JSON.stringify(context.prospects, null, 2)}

Generate 8-12 prioritized actions for today.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits depleted. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    let result;
    try {
      let cleanContent = content?.trim() || "{}";
      if (cleanContent.startsWith("```json")) {
        cleanContent = cleanContent.replace(/```json\n?/, "").replace(/\n?```$/, "");
      } else if (cleanContent.startsWith("```")) {
        cleanContent = cleanContent.replace(/```\n?/, "").replace(/\n?```$/, "");
      }
      result = JSON.parse(cleanContent);
      result.disclaimer = AI_DISCLAIMER;
      result.generatedAt = new Date().toISOString();
      result.userRole = userRole;
    } catch (e) {
      console.error("Failed to parse AI response:", e);
      // Generate fallback actions
      result = {
        actions: [
          {
            id: "fallback_1",
            type: "priority",
            title: "Review HOT Leads",
            description: `You have ${context.stats.hotLeads} hot leads to review`,
            reason: "High intent signals detected",
            confidence: "medium",
            suggestedAction: "Call the top-scored lead first",
            priority: 1,
          },
          {
            id: "fallback_2",
            type: "call",
            title: "Make Follow-up Calls",
            description: `${context.stats.totalLeads} leads need attention`,
            reason: "Maintain momentum with prospects",
            confidence: "medium",
            suggestedAction: "Start with warm leads",
            priority: 2,
          },
          {
            id: "fallback_3",
            type: "time_sensitive",
            title: "Complete Pending Tasks",
            description: `${context.stats.pendingTasks} tasks pending`,
            reason: "Keep commitments on track",
            confidence: "high",
            suggestedAction: "Check overdue items first",
            priority: 3,
          },
        ],
        summary: "Focus on high-priority leads and pending tasks today.",
        disclaimer: AI_DISCLAIMER,
        generatedAt: new Date().toISOString(),
        userRole,
        isFallback: true,
      };
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("AI Daily Planner error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
