const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

// Intent scoring model
const SIGNAL_SCORES: Record<string, number> = {
  devops_hiring: 30,
  security_hiring: 25,
  it_manager_hiring: 20,
  cto_hiring: 20,
  funding_announcement: 20,
  aws_usage: 15,
  azure_usage: 15,
  cloud_adoption: 15,
  tech_migration: 10,
  headcount_growth: 10,
  office_expansion: 8,
  website_change: 5,
  leadership_change: 5,
  security_concern: 8,
};

function calcIntentLevel(score: number): string {
  if (score >= 80) return 'HOT';
  if (score >= 50) return 'WARM';
  return 'COLD';
}

function extractDomain(website: string): string | null {
  if (!website) return null;
  try {
    const url = website.startsWith('http') ? website : `https://${website}`;
    const domain = new URL(url).hostname.replace(/^www\./, '');
    return domain.toLowerCase();
  } catch {
    return website.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0];
  }
}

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

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
    const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    const body = await req.json();
    const {
      targetIndustry,
      targetCountry,
      targetCity,
      employeeRange,
      signalTypes,
      count = 3,
      tenantId,
      userId,
    } = body;

    if (!tenantId) {
      return new Response(JSON.stringify({ error: 'tenantId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const industryContext = targetIndustry || 'IT Services, FinTech, Healthcare, Manufacturing, E-Commerce';
    const countryContext = targetCountry || 'India';
    const cityContext = targetCity || 'Mumbai, Bangalore, Delhi, Hyderabad, Chennai, Pune';
    const employeeContext = employeeRange || '50-500';
    const signalContext = signalTypes?.length
      ? signalTypes.join(', ')
      : 'Cloud/DevOps hiring, Security roles, IT infrastructure upgrades, Funding announcements, Tech stack migration';

    const systemPrompt = `You are an enterprise-grade B2B sales intelligence engine. You generate highly realistic, contextually accurate company prospect profiles based on real-world business patterns.

RULES:
- Generate realistic company names matching the target market (not generic like "TechSolutions Inc")
- Use authentic regional naming patterns (for India: "Zenith Infotech Pvt Ltd", "BluePeak Technologies", "Credence Analytics")
- All company data must be internally consistent (city/state/country alignment, industry/signals match)
- Each company must have specific, realistic intent signals — not vague ones
- Tech stack must be relevant to the company's industry
- Contact titles must be actual IT decision-maker roles
- Never repeat company names across the batch
- Domain must be realistic (e.g., "zenithtech.in", "bluepeak.co.in", "credenceanalytics.com")`;

    const safeCount = Math.min(count, 5); // cap to prevent JSON truncation
    const userPrompt = `Generate exactly ${safeCount} B2B company prospects matching these targeting criteria:

TARGET:
- Industries: ${industryContext}
- Country: ${countryContext}
- Cities: ${cityContext}
- Employee Range: ${employeeContext}
- Signal Focus: ${signalContext}

INTENT SCORING MODEL (sum all applicable signals, cap at 100):
+30 = Hiring DevOps/Cloud/SRE engineers (signal_type: devops_hiring)
+25 = Hiring Cybersecurity/SOC/CISO roles (signal_type: security_hiring)
+20 = Hiring IT Manager/VP IT/CTO (signal_type: it_manager_hiring)
+20 = Funding announced in last 6 months (signal_type: funding_announcement)
+15 = AWS/Azure infrastructure detected (signal_type: aws_usage or azure_usage)
+10 = Tech stack migration in progress (signal_type: tech_migration)
+10 = Rapid headcount growth >20% (signal_type: headcount_growth)
+8  = Office expansion (signal_type: office_expansion)
+5  = Website recently upgraded (signal_type: website_change)

CLASSIFICATION:
HOT = 80-100, WARM = 50-79, COLD = <50

Return ONLY a valid JSON array. No markdown. No explanation. Exact structure:
[
  {
    "company_name": "string",
    "domain": "string (e.g. company.com)",
    "website": "string (https://...)",
    "industry": "string",
    "sub_industry": "string",
    "country": "${countryContext}",
    "state": "string",
    "city": "string",
    "employee_range": "string (e.g. '100-250')",
    "employee_count_min": number,
    "employee_count_max": number,
    "revenue_range": "string (e.g. '$5M-$20M')",
    "tech_stack": ["string"],
    "detected_cloud": "string (AWS/Azure/GCP/None)",
    "intent_score": number (0-100),
    "intent_level": "HOT|WARM|COLD",
    "intent_signals": [
      {
        "type": "signal_type_key",
        "title": "Human readable signal title",
        "description": "Specific, detailed description of the signal",
        "score_impact": number,
        "detected_at": "ISO date string (within last 90 days)"
      }
    ],
    "last_signal_date": "ISO date string",
    "buying_probability": number (0-100),
    "account_heat": number (0-100),
    "ai_summary": "string (2-3 sentences: company context + why they're a hot prospect for IT services)",
    "ai_recommended_service": "string (specific Cybaem Tech service recommendation)",
    "ai_talking_points": ["string (3 specific talking points)"],
    "primary_contact_name": "string (realistic name for the region)",
    "primary_contact_title": "string (IT decision maker: CTO/VP IT/IT Manager/Head of Technology)",
    "primary_contact_email": "string (professional email)",
    "primary_contact_phone": "string (country-appropriate format)",
    "founding_year": number,
    "source": "ai_discovery"
  }
]`;

    // Try models in order — fallback on 5xx errors
    const MODELS = [
      'google/gemini-2.5-flash-lite',
      'google/gemini-2.5-flash',
      'openai/gpt-5-nano',
    ];

    let rawContent = '';
    let lastError = '';

    for (const model of MODELS) {
      try {
        console.log(`Trying model: ${model}`);
        const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${LOVABLE_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: 0.6,
            max_tokens: 6000,
          }),
        });

        if (!aiResponse.ok) {
          const errText = await aiResponse.text();
          console.error(`AI error (${model}):`, aiResponse.status, errText);

          if (aiResponse.status === 429) {
            return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again shortly.' }), {
              status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
          }
          // On 5xx, try next model
          lastError = errText;
          continue;
        }

        const aiData = await aiResponse.json();
        rawContent = aiData.choices?.[0]?.message?.content || '';
        if (rawContent) {
          console.log(`Success with model: ${model}`);
          break;
        }
        lastError = 'Empty response from model';
      } catch (modelErr) {
        lastError = modelErr instanceof Error ? modelErr.message : 'Unknown model error';
        console.error(`Model ${model} threw:`, lastError);
        continue;
      }
    }

    if (!rawContent) {
      return new Response(JSON.stringify({ error: 'AI service error', details: lastError }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let rawProspects: any[] = [];
    try {
      // Clean markdown code fences if present
      let cleaned = rawContent
        .replace(/```json\s*/gi, '')
        .replace(/```\s*/g, '')
        .trim();

      // Extract the JSON array portion
      const arrayStart = cleaned.indexOf('[');
      let arrayEnd = cleaned.lastIndexOf(']');

      if (arrayStart === -1) {
        throw new Error('No JSON array found in AI response');
      }

      // If truncated (no closing bracket or brace mismatch), attempt repair
      if (arrayEnd === -1 || arrayEnd < arrayStart) {
        console.warn('Response appears truncated — attempting repair');
        cleaned = cleaned.slice(arrayStart);
        // Remove the last incomplete object by finding the last complete one
        const lastComplete = cleaned.lastIndexOf('},');
        if (lastComplete !== -1) {
          cleaned = cleaned.slice(0, lastComplete + 1) + ']';
        } else {
          const lastObj = cleaned.lastIndexOf('{');
          cleaned = cleaned.slice(0, lastObj) + ']';
        }
      } else {
        cleaned = cleaned.slice(arrayStart, arrayEnd + 1);
      }

      // Fix common JSON issues (trailing commas, control chars)
      cleaned = cleaned
        .replace(/,\s*}/g, '}')
        .replace(/,\s*]/g, ']')
        .replace(/[\x00-\x1F\x7F]/g, ' ');

      rawProspects = JSON.parse(cleaned);
      if (!Array.isArray(rawProspects)) throw new Error('Parsed result is not an array');
      console.log(`Parsed ${rawProspects.length} prospects successfully`);
    } catch (e) {
      console.error('Parse error:', e, rawContent.slice(0, 500));
      return new Response(JSON.stringify({ error: 'Failed to parse AI response', details: String(e) }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fetch existing domains for this tenant to detect duplicates
    const existingDomainsRes = await fetch(
      `${SUPABASE_URL}/rest/v1/intelligence_prospects?tenant_id=eq.${tenantId}&select=domain&deleted_at=is.null`,
      {
        headers: {
          'apikey': SUPABASE_SERVICE_KEY,
          'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
        },
      }
    );
    const existingDomains = await existingDomainsRes.json();
    const existingDomainSet = new Set((existingDomains || []).map((r: any) => r.domain).filter(Boolean));

    let added = 0;
    let updated = 0;
    let duplicates = 0;
    const errors: string[] = [];
    const now = new Date().toISOString();

    for (const p of rawProspects) {
      try {
        const domain = extractDomain(p.domain || p.website || '');
        const intentScore = Math.min(100, Math.max(0, Number(p.intent_score) || 0));
        const intentLevel = calcIntentLevel(intentScore);

        // Normalize intent signals
        const signals = Array.isArray(p.intent_signals) ? p.intent_signals : [];
        const normalizedSignals = signals.map((s: any) => ({
          type: s.type || 'other',
          title: s.title || 'Signal detected',
          description: s.description || '',
          score_impact: Number(s.score_impact) || 0,
          detected_at: s.detected_at || now,
        }));

        const prospectPayload = {
          tenant_id: tenantId,
          company_name: p.company_name || 'Unknown Company',
          domain: domain || null,
          website: p.website || null,
          industry: p.industry || null,
          sub_industry: p.sub_industry || null,
          country: p.country || countryContext,
          state: p.state || null,
          city: p.city || null,
          employee_range: p.employee_range || null,
          employee_count_min: p.employee_count_min || null,
          employee_count_max: p.employee_count_max || null,
          revenue_range: p.revenue_range || null,
          tech_stack: p.tech_stack || [],
          detected_cloud: p.detected_cloud || null,
          intent_score: intentScore,
          intent_level: intentLevel,
          intent_signals: normalizedSignals,
          last_signal_date: p.last_signal_date || now,
          buying_probability: Math.min(100, Math.max(0, Number(p.buying_probability) || Math.round(intentScore * 0.85))),
          account_heat: Math.min(100, Math.max(0, Number(p.account_heat) || intentScore)),
          ai_summary: p.ai_summary || null,
          ai_recommended_service: p.ai_recommended_service || null,
          ai_talking_points: p.ai_talking_points || [],
          primary_contact_name: p.primary_contact_name || null,
          primary_contact_title: p.primary_contact_title || null,
          primary_contact_email: p.primary_contact_email || null,
          primary_contact_phone: p.primary_contact_phone || null,
          founding_year: p.founding_year || null,
          source: 'ai_discovery',
          enrichment_status: 'enriched',
          discovery_criteria: { targetIndustry, targetCountry, targetCity, employeeRange, signalTypes },
          created_by_user_id: userId || null,
          updated_at: now,
        };

        // Check for duplicate domain
        if (domain && existingDomainSet.has(domain)) {
          // UPDATE existing record with fresh signals
          const updateRes = await fetch(
            `${SUPABASE_URL}/rest/v1/intelligence_prospects?domain=eq.${encodeURIComponent(domain)}&tenant_id=eq.${tenantId}`,
            {
              method: 'PATCH',
              headers: {
                'apikey': SUPABASE_SERVICE_KEY,
                'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation',
              },
              body: JSON.stringify({
                intent_score: intentScore,
                intent_level: intentLevel,
                intent_signals: normalizedSignals,
                last_signal_date: now,
                buying_probability: prospectPayload.buying_probability,
                account_heat: prospectPayload.account_heat,
                ai_summary: prospectPayload.ai_summary,
                updated_at: now,
              }),
            }
          );
          if (updateRes.ok) updated++;
          else duplicates++;
          continue;
        }

        // INSERT new prospect
        const insertRes = await fetch(
          `${SUPABASE_URL}/rest/v1/intelligence_prospects`,
          {
            method: 'POST',
            headers: {
              'apikey': SUPABASE_SERVICE_KEY,
              'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
              'Content-Type': 'application/json',
              'Prefer': 'return=representation,resolution=ignore-duplicates',
            },
            body: JSON.stringify(prospectPayload),
          }
        );

        const insertData = await insertRes.json();
        if (insertRes.ok && Array.isArray(insertData) && insertData.length > 0) {
          added++;
          if (domain) existingDomainSet.add(domain);

          // Insert signals to prospect_signals table
          const prospectId = insertData[0].id;
          if (normalizedSignals.length > 0) {
            const signalRows = normalizedSignals.map((s: any) => ({
              tenant_id: tenantId,
              prospect_id: prospectId,
              signal_type: SIGNAL_SCORES[s.type] !== undefined ? s.type : 'tech_migration',
              signal_title: s.title,
              signal_description: s.description,
              signal_strength: Math.round((s.score_impact / 30) * 100),
              score_impact: s.score_impact,
              source: 'ai_discovery',
              detected_at: s.detected_at || now,
            }));

            await fetch(`${SUPABASE_URL}/rest/v1/prospect_signals`, {
              method: 'POST',
              headers: {
                'apikey': SUPABASE_SERVICE_KEY,
                'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(signalRows),
            });
          }
        } else if (insertRes.status === 409) {
          duplicates++;
        } else {
          const errMsg = JSON.stringify(insertData).slice(0, 200);
          errors.push(`Failed to insert ${p.company_name}: ${errMsg}`);
        }
      } catch (e) {
        errors.push(`Error processing ${p.company_name}: ${e instanceof Error ? e.message : 'unknown'}`);
      }
    }

    // Log this discovery run
    await fetch(`${SUPABASE_URL}/rest/v1/prospect_intelligence_logs`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SERVICE_KEY,
        'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tenant_id: tenantId,
        run_type: 'ai_discovery',
        prospects_discovered: added,
        prospects_updated: updated,
        duplicates_skipped: duplicates,
        errors: errors,
        status: errors.length === rawProspects.length ? 'error' : errors.length > 0 ? 'partial' : 'success',
        criteria: { targetIndustry, targetCountry, targetCity, employeeRange, signalTypes },
      }),
    });

    return new Response(JSON.stringify({
      success: true,
      added,
      updated,
      duplicates,
      errors: errors.slice(0, 5),
      total_processed: rawProspects.length,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    console.error('Discovery engine error:', err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
