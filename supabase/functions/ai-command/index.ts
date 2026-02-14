import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");

    if (!lovableApiKey) throw new Error("LOVABLE_API_KEY not configured");

    const supabase = createClient(supabaseUrl, supabaseKey);
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: profile } = await supabase.from("profiles").select("tenant_id, full_name").eq("id", user.id).single();
    const tenantId = profile?.tenant_id;

    // Get user roles
    const { data: userRoles } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
    const roles = userRoles?.map(r => r.role) || [];

    const { command } = await req.json();

    const systemPrompt = `You are an AI command interpreter for Cybaem Tech CRM. The user typed a natural language command.

User roles: ${roles.join(", ")}
Tenant ID: ${tenantId}

Analyze the command and return a JSON response with:
{
  "type": "query" | "action" | "report" | "navigation",
  "intent": "brief description of what user wants",
  "module": "leads" | "closures" | "clients" | "tasks" | "projects" | "prospects" | "time_tracking" | "sla" | "general",
  "parameters": { ... extracted parameters like filters, assignments, etc },
  "requires_confirmation": boolean (true for destructive/bulk actions),
  "confirmation_message": "message to show if confirmation needed",
  "sql_description": "human-readable description of the data operation",
  "navigation_path": "/path if navigation type",
  "is_permitted": boolean (based on user roles - sales can't delete, only admin can bulk update, etc),
  "denial_reason": "reason if not permitted"
}

Permission rules:
- admin/super_admin: full access
- sales_executive: can view own leads/closures, cannot delete, cannot bulk reassign
- delivery: can view delivery/tasks only, no financial data
- branch_manager: can view team data, limited admin

Be strict with permissions. If action is destructive, always set requires_confirmation=true.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: command },
        ],
        tools: [{
          type: "function",
          function: {
            name: "interpret_command",
            description: "Interpret the user's natural language CRM command",
            parameters: {
              type: "object",
              properties: {
                type: { type: "string", enum: ["query", "action", "report", "navigation"] },
                intent: { type: "string" },
                module: { type: "string" },
                parameters: { type: "object" },
                requires_confirmation: { type: "boolean" },
                confirmation_message: { type: "string" },
                sql_description: { type: "string" },
                navigation_path: { type: "string" },
                is_permitted: { type: "boolean" },
                denial_reason: { type: "string" },
              },
              required: ["type", "intent", "module", "is_permitted"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "interpret_command" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error("AI gateway error");
    }

    const aiData = await response.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    
    let interpretation;
    if (toolCall?.function?.arguments) {
      interpretation = JSON.parse(toolCall.function.arguments);
    } else {
      const content = aiData.choices?.[0]?.message?.content || "";
      try {
        const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/);
        interpretation = jsonMatch ? JSON.parse(jsonMatch[1]) : JSON.parse(content);
      } catch {
        interpretation = { type: "query", intent: content, module: "general", is_permitted: true };
      }
    }

    // Execute query-type commands
    let results = null;
    if (interpretation.is_permitted && interpretation.type === "query" && !interpretation.requires_confirmation) {
      results = await executeQuery(supabase, interpretation, tenantId);
    }

    // Log the command
    await supabase.from("usage_analytics").insert({
      user_id: user.id,
      tenant_id: tenantId,
      event_type: "ai_command",
      event_category: "ai",
      module_name: "ai_command",
      action: interpretation.type,
      metadata: { command, interpretation: interpretation.intent },
    });

    return new Response(JSON.stringify({
      success: true,
      interpretation,
      results,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("AI Command error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function executeQuery(supabase: any, interpretation: any, tenantId: string | null) {
  const { module, parameters } = interpretation;
  
  try {
    switch (module) {
      case "leads": {
        let query = supabase.from("leads").select("id, business_name, status, created_at, amount").eq("tenant_id", tenantId).is("deleted_at", null).limit(20);
        if (parameters?.status) query = query.eq("status", parameters.status);
        if (parameters?.min_amount) query = query.gte("amount", parameters.min_amount);
        const { data } = await query;
        return data;
      }
      case "closures": {
        let query = supabase.from("closures").select("id, business_name, amount, payment_status, created_at").eq("tenant_id", tenantId).limit(20);
        if (parameters?.min_amount) query = query.gte("amount", parameters.min_amount);
        if (parameters?.payment_status) query = query.eq("payment_status", parameters.payment_status);
        const { data } = await query;
        return data;
      }
      case "tasks": {
        let query = supabase.from("tasks").select("id, title, status, priority, due_date").eq("tenant_id", tenantId).is("deleted_at", null).limit(20);
        if (parameters?.status) query = query.eq("status", parameters.status);
        if (parameters?.priority) query = query.eq("priority", parameters.priority);
        const { data } = await query;
        return data;
      }
      case "clients": {
        let query = supabase.from("clients").select("id, company_name, contact_person, status").eq("tenant_id", tenantId).is("deleted_at", null).limit(20);
        const { data } = await query;
        return data;
      }
      case "prospects": {
        let query = supabase.from("ai_prospects").select("id, company_name, lead_score, status, industry").eq("tenant_id", tenantId).is("deleted_at", null).limit(20);
        if (parameters?.min_score) query = query.gte("lead_score", parameters.min_score);
        if (parameters?.status) query = query.eq("status", parameters.status);
        const { data } = await query;
        return data;
      }
      default:
        return null;
    }
  } catch (err) {
    console.error("Query execution error:", err);
    return null;
  }
}
