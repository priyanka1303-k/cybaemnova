import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Task type to best AI model mapping
const TASK_MODEL_MAP: Record<string, { model: string; provider: string; description: string }> = {
  research: { model: "google/gemini-2.5-pro", provider: "gemini", description: "Deep research with context" },
  pitch: { model: "openai/gpt-5-mini", provider: "openai", description: "Sales pitch generation" },
  email: { model: "openai/gpt-5-mini", provider: "openai", description: "Email composition" },
  whatsapp: { model: "openai/gpt-5-mini", provider: "openai", description: "WhatsApp messages" },
  analysis: { model: "google/gemini-2.5-flash", provider: "gemini", description: "Data analysis" },
  summary: { model: "google/gemini-2.5-flash", provider: "gemini", description: "Summarization" },
  intent: { model: "google/gemini-3-flash-preview", provider: "gemini", description: "Intent detection" },
  decision_maker: { model: "google/gemini-2.5-flash", provider: "gemini", description: "Contact discovery" },
  service_match: { model: "google/gemini-3-flash-preview", provider: "gemini", description: "Service matching" },
  general: { model: "google/gemini-3-flash-preview", provider: "gemini", description: "General queries" },
};

// Fallback chain if primary model fails
const FALLBACK_CHAIN = [
  "google/gemini-3-flash-preview",
  "google/gemini-2.5-flash",
  "openai/gpt-5-mini",
];

interface AIRequest {
  task: string;
  prompt: string;
  context?: Record<string, unknown>;
  entityType?: "prospect" | "lead" | "client" | "deal" | "delivery";
  entityId?: string;
  forceModel?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");

    if (!lovableApiKey) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const authHeader = req.headers.get("authorization");

    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get user profile and tenant
    const { data: profile } = await supabase
      .from("profiles")
      .select("tenant_id, full_name")
      .eq("id", user.id)
      .single();

    const tenantId = profile?.tenant_id;

    // Check AI usage limits
    const { data: usageData } = await supabase
      .from("usage_analytics")
      .select("id")
      .eq("tenant_id", tenantId)
      .eq("event_category", "ai")
      .gte("created_at", new Date(new Date().setHours(0, 0, 0, 0)).toISOString());

    const dailyUsage = usageData?.length || 0;
    const dailyLimit = 500; // Configurable per tenant

    if (dailyUsage >= dailyLimit) {
      return new Response(JSON.stringify({ error: "Daily AI usage limit reached" }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { task, prompt, context, entityType, entityId, forceModel }: AIRequest = await req.json();

    // Determine best model for task
    const taskMapping = TASK_MODEL_MAP[task] || TASK_MODEL_MAP.general;
    const selectedModel = forceModel || taskMapping.model;

    // Build context from entity if provided
    let enrichedContext = context || {};

    if (entityType && entityId) {
      enrichedContext = await getEntityContext(supabaseUrl, supabaseKey, entityType, entityId, enrichedContext);
    }

    // Build system prompt based on task
    const systemPrompt = buildSystemPrompt(task, enrichedContext);

    // Try primary model, fallback on failure
    let response: Response | null = null;
    let usedModel = selectedModel;
    const modelsToTry = [selectedModel, ...FALLBACK_CHAIN.filter(m => m !== selectedModel)];

    for (const model of modelsToTry) {
      try {
        response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${lovableApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: prompt },
            ],
            temperature: task === "research" ? 0.2 : 0.5,
          }),
        });

        if (response.ok) {
          usedModel = model;
          break;
        }

        // Rate limit or payment required - don't fallback
        if (response.status === 429 || response.status === 402) {
          const errorData = await response.json();
          return new Response(JSON.stringify({ 
            error: response.status === 429 
              ? "Rate limit exceeded. Please try again later." 
              : "AI credits exhausted. Please add funds.",
            status: response.status 
          }), {
            status: response.status,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        console.log(`Model ${model} failed, trying next...`);
      } catch (err) {
        console.error(`Error with model ${model}:`, err);
      }
    }

    if (!response || !response.ok) {
      throw new Error("All AI models failed");
    }

    const aiData = await response.json();
    const content = aiData.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("No content from AI");
    }

    // Log AI usage
    await supabase.from("usage_analytics").insert({
      user_id: user.id,
      tenant_id: tenantId,
      event_type: `ai_${task}`,
      event_category: "ai",
      module_name: "ai_router",
      action: task,
      metadata: {
        model: usedModel,
        entity_type: entityType,
        entity_id: entityId,
        tokens_used: aiData.usage?.total_tokens || 0,
      },
    });

    // Parse structured response if applicable
    let parsedContent = content;
    try {
      const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/) ||
        content.match(/```\n?([\s\S]*?)\n?```/);
      if (jsonMatch) {
        parsedContent = JSON.parse(jsonMatch[1].trim());
      } else if (content.trim().startsWith("{") || content.trim().startsWith("[")) {
        parsedContent = JSON.parse(content.trim());
      }
    } catch {
      // Keep as string
    }

    return new Response(
      JSON.stringify({
        success: true,
        response: parsedContent,
        model: usedModel,
        task,
        usage: {
          daily_used: dailyUsage + 1,
          daily_limit: dailyLimit,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("AI Router error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function getEntityContext(
  supabaseUrl: string,
  supabaseKey: string,
  entityType: string,
  entityId: string,
  existingContext: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const supabase = createClient(supabaseUrl, supabaseKey);
  const context: Record<string, unknown> = { ...existingContext };
  switch (entityType) {
    case "prospect": {
      const { data: prospect } = await supabase
        .from("ai_prospects")
        .select(`
          *,
          decision_makers:ai_prospect_decision_makers(*),
          intent_signals:ai_prospect_intent_signals(*),
          it_signals:ai_prospect_it_signals(*)
        `)
        .eq("id", entityId)
        .single();
      context.prospect = prospect;
      break;
    }
    case "lead": {
      const { data: lead } = await supabase
        .from("leads")
        .select("*, industry:industries(name), services:services(*)")
        .eq("id", entityId)
        .single();
      context.lead = lead;
      break;
    }
    case "client": {
      const { data: client } = await supabase
        .from("clients")
        .select("*, closures(*), industry:industries(name)")
        .eq("id", entityId)
        .single();
      context.client = client;
      break;
    }
    case "deal": {
      const { data: closure } = await supabase
        .from("closures")
        .select("*, client:clients(*), lead:leads(*)")
        .eq("id", entityId)
        .single();
      context.deal = closure;
      break;
    }
    case "delivery": {
      const { data: delivery } = await supabase
        .from("delivery_sla")
        .select("*, closure:closures(*, client:clients(*))")
        .eq("id", entityId)
        .single();
      context.delivery = delivery;
      break;
    }
  }

  return context;
}

function buildSystemPrompt(task: string, context: Record<string, unknown>): string {
  const cybaemServices = `
Cybaem Nova Services:
- IT Infrastructure Management (India)
- Managed IT Services & AMC (India)
- Cloud Services & DevOps (Global)
- Cybersecurity Solutions (India/Global)
- Website Development (India)
- Digital Marketing (India)
- IT Staff Augmentation (Global)
- Software Development (Global)
`;

  const baseContext = `
You are Cybaem Nova AI, an intelligent sales and research assistant for Cybaem Nova, an IT services company.
You help sales teams research companies, identify IT needs, and generate personalized outreach.

${cybaemServices}

Context data:
${JSON.stringify(context, null, 2)}
`;

  const taskPrompts: Record<string, string> = {
    research: `${baseContext}

Task: Deep company research
- Analyze the company's business, size, and industry
- Identify potential IT needs and pain points
- Suggest relevant Cybaem Nova services
- Find key decision makers if possible

Provide structured, actionable insights.`,

    pitch: `${baseContext}

Task: Generate sales pitch
- Create a compelling 2-3 sentence pitch
- Reference specific company needs/signals
- Match to relevant Cybaem Nova services
- Be conversational but professional

Output a JSON with: { pitch, key_points: [], recommended_service, confidence }`,

    email: `${baseContext}

Task: Generate cold email
- Subject line that gets opened
- Personalized opening referencing company/industry
- Clear value proposition
- Soft call-to-action
- Keep under 150 words

Output: { subject, body, recommended_followup_days }`,

    whatsapp: `${baseContext}

Task: Generate WhatsApp message
- Short, conversational tone
- Reference specific business context
- One clear call-to-action
- Under 80 words

Output: { message, followup_message }`,

    analysis: `${baseContext}

Task: Analyze data
- Identify patterns and trends
- Highlight risks and opportunities
- Provide actionable recommendations
- Include confidence level

Be specific with numbers and names.`,

    summary: `${baseContext}

Task: Summarize information
- Key points in bullet format
- Most important insights first
- Actionable takeaways
- Keep concise`,

    intent: `${baseContext}

Task: Detect buying intent
- Analyze signals for IT service needs
- Rate intent level: high/medium/low
- Identify specific IT requirements
- Suggest timing for outreach

Output: { intent_level, signals: [], it_needs: [], recommended_action, timing }`,

    decision_maker: `${baseContext}

Task: Identify decision makers
- Find likely IT/Tech decision makers
- Infer roles from company size/type
- Suggest email patterns
- Rate contact quality

Output: { decision_makers: [{ name?, role, department, confidence }], approach_strategy }`,

    service_match: `${baseContext}

Task: Match Cybaem Nova services
- Analyze company signals and needs
- Match to specific Cybaem services
- Provide pitch points for each match
- Rank by relevance

Output: { matches: [{ service, relevance_score, pitch, signals_matched }] }`,

    general: `${baseContext}

Task: Answer the user's question
- Be helpful and specific
- Reference available data
- Suggest next actions if relevant`,
  };

  return taskPrompts[task] || taskPrompts.general;
}
