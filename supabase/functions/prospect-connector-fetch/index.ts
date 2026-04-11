import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/* ─── Mock data generators per connector type ─────────────────────── */

const INDIAN_CITIES = ["Mumbai", "Delhi", "Bangalore", "Hyderabad", "Chennai", "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Lucknow"];
const INDUSTRIES = ["IT Services", "Manufacturing", "Healthcare", "Education", "Real Estate", "Retail", "Finance", "Logistics", "Construction", "Hospitality"];

function randomEl<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function randomScore(): number { return Math.floor(Math.random() * 60) + 30; }

interface MockProspect {
  company_name: string;
  contact_name: string;
  phone: string;
  email: string;
  source_type: string;
  source_link: string;
  raw_data: Record<string, unknown>;
  service_type: string;
  requirement_text: string;
  city: string;
  industry: string;
}

const SERVICE_KEYWORDS: Record<string, string[]> = {
  "Digital Marketing": ["seo", "leads", "social media", "google ads", "marketing", "branding"],
  "IT Infrastructure": ["server", "network", "it support", "hardware", "firewall", "lan"],
  "Cybersecurity": ["security audit", "data breach", "penetration testing", "iso 27001", "compliance"],
  "Cloud Services": ["cloud", "aws", "azure", "migration", "saas", "hosting"],
  "Staffing": ["hiring", "recruitment", "developer", "developer needed", "team augmentation"],
  "ERP/CRM": ["erp", "crm", "software", "automation", "billing system"],
  "Web Development": ["website", "web app", "ecommerce", "portal", "online store"],
};

function detectService(text: string): string {
  const lower = text.toLowerCase();
  for (const [service, keywords] of Object.entries(SERVICE_KEYWORDS)) {
    if (keywords.some(k => lower.includes(k))) return service;
  }
  return "General IT";
}

function generateIndiaMARTProspects(count: number): MockProspect[] {
  const requirements = [
    "Need SEO services for local business growth",
    "Looking for IT infrastructure setup for new office",
    "Require cloud migration services for 50 users",
    "Need website development for restaurant chain",
    "Looking for cybersecurity audit and compliance",
    "Hiring full-stack developers for product development",
    "Need ERP implementation for manufacturing unit",
    "Require digital marketing for real estate project",
    "Looking for network setup and firewall configuration",
    "Need CRM software for sales team of 20",
  ];
  return Array.from({ length: count }, (_, i) => {
    const req = randomEl(requirements);
    const city = randomEl(INDIAN_CITIES);
    return {
      company_name: `${randomEl(["Sharma", "Patel", "Singh", "Kumar", "Gupta"])} ${randomEl(["Enterprises", "Industries", "Solutions", "Technologies", "Infra"])}`,
      contact_name: `${randomEl(["Raj", "Amit", "Priya", "Rahul", "Neha"])} ${randomEl(["Sharma", "Patel", "Verma", "Singh", "Kumar"])}`,
      phone: `+91${Math.floor(7000000000 + Math.random() * 2999999999)}`,
      email: `inquiry${Date.now() + i}@indiamart-mock.com`,
      source_type: "indiamart",
      source_link: `https://www.indiamart.com/proddetail/mock-${Date.now() + i}.html`,
      raw_data: { requirement: req, budget: `₹${Math.floor(Math.random() * 5 + 1)} Lakh`, urgency: randomEl(["Immediate", "Within 1 week", "Within 1 month"]) },
      service_type: detectService(req),
      requirement_text: req,
      city,
      industry: randomEl(INDUSTRIES),
    };
  });
}

function generateJustdialProspects(count: number): MockProspect[] {
  const queries = [
    "IT support services near me",
    "Best digital marketing agency",
    "Cloud hosting provider in Mumbai",
    "Website design company",
    "CCTV and security solutions",
    "Computer hardware supplier",
    "Software development company",
    "Managed IT services",
    "Data backup and recovery",
    "ERP software vendor",
  ];
  return Array.from({ length: count }, (_, i) => {
    const query = randomEl(queries);
    const city = randomEl(INDIAN_CITIES);
    return {
      company_name: `${randomEl(["Excel", "Star", "Prime", "Ace", "Nova"])} ${randomEl(["Systems", "Tech", "Digital", "Infotech", "Services"])}`,
      contact_name: `${randomEl(["Vikram", "Deepak", "Sunita", "Anand", "Meera"])} ${randomEl(["Jain", "Agarwal", "Mehta", "Reddy", "Nair"])}`,
      phone: `+91${Math.floor(8000000000 + Math.random() * 1999999999)}`,
      email: `jd-lead${Date.now() + i}@justdial-mock.com`,
      source_type: "justdial",
      source_link: `https://www.justdial.com/mock/${Date.now() + i}`,
      raw_data: { search_query: query, rating: (Math.random() * 2 + 3).toFixed(1), reviews: Math.floor(Math.random() * 100) },
      service_type: detectService(query),
      requirement_text: query,
      city,
      industry: randomEl(INDUSTRIES),
    };
  });
}

function generateSulekhaProspects(count: number): MockProspect[] {
  const requests = [
    "Need web development for my business",
    "Looking for social media management services",
    "Require server maintenance and support",
    "Need mobile app development",
    "Looking for billing software",
    "Need Google Ads management",
    "Require hardware procurement for office",
    "Looking for firewall and endpoint protection",
    "Need email marketing automation",
    "Require IT staffing solutions",
  ];
  return Array.from({ length: count }, (_, i) => {
    const req = randomEl(requests);
    const city = randomEl(INDIAN_CITIES);
    return {
      company_name: `${randomEl(["Global", "Smart", "Quick", "Fast", "Bright"])} ${randomEl(["Corp", "Solutions", "Group", "Ventures", "Hub"])}`,
      contact_name: `${randomEl(["Kiran", "Ravi", "Anjali", "Sanjay", "Pooja"])} ${randomEl(["Desai", "Iyer", "Bose", "Mishra", "Rao"])}`,
      phone: `+91${Math.floor(9000000000 + Math.random() * 999999999)}`,
      email: `sulekha-req${Date.now() + i}@sulekha-mock.com`,
      source_type: "sulekha",
      source_link: `https://www.sulekha.com/mock-request/${Date.now() + i}`,
      raw_data: { service_request: req, budget_range: randomEl(["Under ₹50K", "₹50K-₹2L", "₹2L-₹5L", "₹5L+"]), timeline: randomEl(["ASAP", "1-2 weeks", "1 month"]) },
      service_type: detectService(req),
      requirement_text: req,
      city,
      industry: randomEl(INDUSTRIES),
    };
  });
}

function generateLinkedInProspects(count: number): MockProspect[] {
  const signals = [
    "Posted about digital transformation initiative",
    "Hiring cloud engineers - likely needs cloud services",
    "Shared article about cybersecurity threats",
    "Company expanding to new city, needs IT setup",
    "Looking for marketing automation tools",
    "CTO posted about legacy system migration",
    "Hiring DevOps engineers",
    "Posted about scaling challenges",
    "Looking for ERP solutions",
    "Shared content about AI/ML adoption",
  ];
  return Array.from({ length: count }, (_, i) => {
    const signal = randomEl(signals);
    const city = randomEl(INDIAN_CITIES);
    return {
      company_name: `${randomEl(["TechVista", "InnoWave", "DataPrime", "CloudNine", "NextGen", "DigiCore", "ByteForce", "SyncPoint"])} ${randomEl(["Pvt Ltd", "Technologies", "Solutions"])}`,
      contact_name: `${randomEl(["Arjun", "Sneha", "Rohan", "Nisha", "Varun"])} ${randomEl(["Kapoor", "Bansal", "Choudhury", "Pillai", "Saxena"])}`,
      phone: `+91${Math.floor(7000000000 + Math.random() * 2999999999)}`,
      email: `linkedin-signal${Date.now() + i}@linkedin-mock.com`,
      source_type: "linkedin",
      source_link: `https://www.linkedin.com/company/mock-${Date.now() + i}`,
      raw_data: { signal_type: "content_engagement", signal_detail: signal, connections: Math.floor(Math.random() * 500 + 50) },
      service_type: detectService(signal),
      requirement_text: signal,
      city,
      industry: randomEl(INDUSTRIES),
    };
  });
}

function generateJobPortalProspects(count: number): MockProspect[] {
  const jobPosts = [
    "Hiring Cloud Architect - company scaling infrastructure",
    "Looking for Security Analyst - possible cybersecurity needs",
    "Hiring Digital Marketing Manager - expanding marketing",
    "Full-stack Developer needed - building new product",
    "DevOps Engineer required - modernizing infrastructure",
    "IT Manager position - restructuring IT department",
    "Network Engineer needed - office network overhaul",
    "Hiring Data Engineer - data infrastructure buildout",
    "System Administrator required - managing growing infrastructure",
    "Software Tester needed - quality assurance program",
  ];
  return Array.from({ length: count }, (_, i) => {
    const job = randomEl(jobPosts);
    const city = randomEl(INDIAN_CITIES);
    return {
      company_name: `${randomEl(["Vertex", "Pinnacle", "Momentum", "Catalyst", "Elevate", "Zenith", "Apex"])} ${randomEl(["Technologies", "Systems", "Infosystems", "Digital"])}`,
      contact_name: `HR - ${randomEl(["Talent Team", "Recruitment Desk", "People Ops"])}`,
      phone: `+91${Math.floor(8000000000 + Math.random() * 1999999999)}`,
      email: `careers-${Date.now() + i}@jobportal-mock.com`,
      source_type: "job_portals",
      source_link: `https://www.naukri.com/mock-job/${Date.now() + i}`,
      raw_data: { job_title: job, posted_days_ago: Math.floor(Math.random() * 14), applicants: Math.floor(Math.random() * 200) },
      service_type: detectService(job),
      requirement_text: job,
      city,
      industry: randomEl(INDUSTRIES),
    };
  });
}

const GENERATORS: Record<string, (n: number) => MockProspect[]> = {
  indiamart: generateIndiaMARTProspects,
  justdial: generateJustdialProspects,
  sulekha: generateSulekhaProspects,
  linkedin: generateLinkedInProspects,
  job_portals: generateJobPortalProspects,
};

/* ─── Scoring logic ───────────────────────────────────────────────── */
function scoreProspect(p: MockProspect): number {
  let score = 0;
  const lower = p.requirement_text.toLowerCase();

  // Requirement posted = +50
  if (["indiamart", "sulekha"].includes(p.source_type)) score += 50;
  // Hiring signal = +40
  if (lower.includes("hiring") || lower.includes("looking for") || p.source_type === "job_portals") score += 40;
  // Running ads = +30
  if (lower.includes("ads") || lower.includes("marketing") || lower.includes("seo")) score += 30;
  // Weak online presence = +20
  if (lower.includes("website") || lower.includes("online") || lower.includes("digital")) score += 20;
  // Urgency bonus
  const rawUrgency = (p.raw_data as any)?.urgency || (p.raw_data as any)?.timeline || "";
  if (typeof rawUrgency === "string" && (rawUrgency.toLowerCase().includes("immediate") || rawUrgency.toLowerCase().includes("asap"))) score += 10;

  return Math.min(score, 100);
}

function classifyIntent(score: number): string {
  if (score >= 80) return "hot";
  if (score >= 50) return "warm";
  return "cold";
}

function generateAISummary(p: MockProspect, score: number): string {
  const intent = classifyIntent(score);
  const summaries: Record<string, string> = {
    hot: `🔥 High-priority prospect. ${p.company_name} from ${p.city} is actively seeking ${p.service_type} services. "${p.requirement_text}". Recommended: Immediate outreach.`,
    warm: `⚡ Moderate interest detected. ${p.company_name} shows signals for ${p.service_type}. "${p.requirement_text}". Recommended: Send proposal within 48 hours.`,
    cold: `❄️ Early-stage prospect. ${p.company_name} may need ${p.service_type} services based on activity. Monitor and nurture.`,
  };
  return summaries[intent] || summaries.cold;
}

function recommendedAction(score: number): string {
  if (score >= 80) return "Immediate call";
  if (score >= 50) return "Send proposal";
  return "Nurture";
}

/* ─── Main handler ────────────────────────────────────────────────── */
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { connectorId, connectorType, tenantId, count = 5 } = await req.json();
    if (!connectorId || !connectorType || !tenantId) {
      return new Response(JSON.stringify({ error: "Missing connectorId, connectorType, or tenantId" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Create run record
    const { data: run, error: runErr } = await supabase
      .from("prospect_connector_runs")
      .insert({ connector_id: connectorId, tenant_id: tenantId, status: "running" })
      .select("id")
      .single();
    if (runErr) throw new Error(`Failed to create run: ${runErr.message}`);

    const generator = GENERATORS[connectorType];
    if (!generator) throw new Error(`Unknown connector type: ${connectorType}`);

    const mockProspects = generator(Math.min(count, 10));
    let created = 0;
    let skipped = 0;

    for (const p of mockProspects) {
      // Dedup by phone or email
      const { data: existing } = await supabase
        .from("prospects")
        .select("id")
        .eq("tenant_id", tenantId)
        .or(`mobile.eq.${p.phone},email.eq.${p.email}`)
        .limit(1);

      if (existing && existing.length > 0) {
        skipped++;
        continue;
      }

      const score = scoreProspect(p);
      const intent = classifyIntent(score);
      const summary = generateAISummary(p, score);

      const { error: insertErr } = await supabase.from("prospects").insert({
        tenant_id: tenantId,
        business_name: p.company_name,
        contact_person: p.contact_name,
        mobile: p.phone,
        email: p.email,
        source: p.source_type as any,
        source_detail: p.source_link,
        city: p.city,
        description: p.requirement_text,
        notes: summary,
        ai_score: score,
        intent_signal: intent,
        status: "not_called",
        source_connector_id: connectorId,
      });

      if (insertErr) {
        console.error("Insert error:", insertErr.message);
        skipped++;
      } else {
        created++;
      }
    }

    // Update run
    await supabase.from("prospect_connector_runs").update({
      status: "success",
      records_fetched: mockProspects.length,
      records_created: created,
      records_skipped: skipped,
      completed_at: new Date().toISOString(),
    }).eq("id", run.id);

    // Update connector stats - increment total_fetched
    const { data: currentConnector } = await supabase
      .from("prospect_connectors")
      .select("total_fetched")
      .eq("id", connectorId)
      .single();

    const currentTotal = currentConnector?.total_fetched || 0;

    await supabase.from("prospect_connectors").update({
      last_fetched_at: new Date().toISOString(),
      total_fetched: currentTotal + created,
      last_error: null,
    }).eq("id", connectorId);

    return new Response(JSON.stringify({
      success: true,
      fetched: mockProspects.length,
      created,
      skipped,
      runId: run.id,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Connector fetch error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
