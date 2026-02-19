const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: 'AI service not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { targetIndustry, targetCountry, targetCity, employeeRange, signalTypes, count = 8 } = await req.json();

    const industryContext = targetIndustry || 'IT Services, FinTech, Healthcare, E-Commerce, Manufacturing';
    const countryContext = targetCountry || 'India';
    const cityContext = targetCity || 'Mumbai, Bangalore, Delhi, Hyderabad, Chennai, Pune';
    const employeeContext = employeeRange || '50-500';
    const signalContext = signalTypes?.length
      ? signalTypes.join(', ')
      : 'Cloud/DevOps hiring, Security roles, IT infrastructure upgrades, funding announcements, tech stack migration';

    const systemPrompt = `You are an expert B2B sales intelligence engine specialized in identifying companies with strong IT buying signals. You generate highly realistic, plausible company profiles based on real-world market patterns.

IMPORTANT RULES:
- Generate REALISTIC company names that could actually exist in the target market (not generic like "TechSolutions Inc")
- Use authentic Indian corporate naming patterns (e.g., "Zenith Infotech Pvt Ltd", "Reliant Systems", "BluePeak Technologies")
- Vary company sizes, industries, and signal types
- Intent scores must follow the scoring model strictly
- All data must be contextually consistent (city/state/country, industry/signals alignment)
- Never repeat the same company name`;

    const userPrompt = `Generate ${count} B2B prospect companies with strong IT buying intent signals.

TARGET CRITERIA:
- Industries: ${industryContext}
- Country: ${countryContext}
- Cities: ${cityContext}
- Employee Range: ${employeeContext}
- Signal Types to detect: ${signalContext}

INTENT SCORING MODEL:
- +30 points: Hiring DevOps / Cloud / SRE engineers
- +25 points: Hiring Cybersecurity / SOC Analyst roles
- +20 points: Hiring IT Manager / CTO / VP Engineering
- +15 points: Funding round announced (Series A/B/C or Seed)
- +10 points: Tech stack migration signals (moving to cloud/SaaS)
- +8 points: Rapid headcount growth (>20% in 6 months)
- +5 points: Website recently updated / rebranded
- +5 points: New office expansion announced

Max score = 100. Classify as:
- HOT: 70-100
- WARM: 40-69
- COLD: < 40

Return ONLY a valid JSON array (no markdown, no explanation) with this exact structure:
[
  {
    "company_name": "string",
    "website": "string (realistic domain)",
    "industry": "string",
    "country": "${countryContext}",
    "state": "string",
    "city": "string",
    "employee_count": "string (e.g. '150-200')",
    "lead_score": number,
    "lead_classification": "hot|warm|cold",
    "intent_level": "high|medium|low",
    "discovery_signals": ["signal 1", "signal 2"],
    "signal_categories": ["hiring|funding|growth|tech_migration|expansion"],
    "primary_contact_name": "string (realistic Indian name)",
    "primary_contact_title": "string (IT decision maker title)",
    "primary_contact_email": "string (professional email)",
    "primary_contact_phone": "string (+91 format)",
    "ai_research_summary": "string (2-3 sentence business context explaining why this is a hot prospect)",
    "tech_stack_hints": ["string"],
    "founded_year": number,
    "revenue_range": "string"
  }
]`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again shortly.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'AI credits exhausted. Please add credits to continue.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const errText = await response.text();
      console.error('AI gateway error:', response.status, errText);
      return new Response(JSON.stringify({ error: 'AI service error' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const aiData = await response.json();
    const rawContent = aiData.choices?.[0]?.message?.content || '';

    // Parse JSON from AI response (strip markdown if present)
    let prospects = [];
    try {
      const jsonMatch = rawContent.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        prospects = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON array found in AI response');
      }
    } catch (parseErr) {
      console.error('Failed to parse AI response:', parseErr, 'Raw:', rawContent.slice(0, 500));
      return new Response(JSON.stringify({ error: 'Failed to parse AI discovery results' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Normalize and validate each prospect
    const now = new Date().toISOString();
    const normalized = prospects.map((p: any) => ({
      id: `ai_disc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      company_name: p.company_name || 'Unknown Company',
      website: p.website || null,
      industry: p.industry || null,
      country: p.country || countryContext,
      city: p.city || null,
      employee_count: p.employee_count || null,
      lead_score: Math.min(100, Math.max(0, Number(p.lead_score) || 50)),
      lead_classification: (['hot', 'warm', 'cold'].includes(p.lead_classification) ? p.lead_classification : 'warm') as 'hot' | 'warm' | 'cold',
      intent_level: (['high', 'medium', 'low'].includes(p.intent_level) ? p.intent_level : 'medium') as 'high' | 'medium' | 'low',
      status: 'new' as const,
      source: 'AI Auto Discovery',
      discovery_signals: Array.isArray(p.discovery_signals) ? p.discovery_signals : [],
      primary_contact_name: p.primary_contact_name || null,
      primary_contact_email: p.primary_contact_email || null,
      primary_contact_phone: p.primary_contact_phone || null,
      ai_research_summary: p.ai_research_summary || null,
      discovered_at: now,
      updated_at: now,
    }));

    return new Response(JSON.stringify({ success: true, prospects: normalized, count: normalized.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Discovery engine error:', err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
