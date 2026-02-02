import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// IT-related job categories for signal classification
const JOB_CATEGORIES: Record<string, string[]> = {
  cloud_devops: ['devops', 'cloud', 'aws', 'azure', 'gcp', 'sre', 'infrastructure', 'platform engineer', 'kubernetes', 'docker'],
  cybersecurity: ['security', 'cybersecurity', 'infosec', 'soc', 'penetration', 'security analyst', 'ciso'],
  it_manager: ['it manager', 'it director', 'head of it', 'vp of it', 'cto', 'cio', 'technology director'],
  engineering: ['software engineer', 'developer', 'full stack', 'backend', 'frontend', 'mobile developer', 'tech lead'],
};

// Decision maker role categories
const ROLE_CATEGORIES: Record<string, string[]> = {
  c_level: ['ceo', 'cto', 'cio', 'cfo', 'coo', 'chief', 'founder', 'co-founder'],
  vp: ['vp', 'vice president', 'svp', 'evp'],
  director: ['director', 'head of'],
  manager: ['manager', 'lead', 'supervisor'],
};

function categorizeJob(title: string): string {
  const lowerTitle = title.toLowerCase();
  for (const [category, keywords] of Object.entries(JOB_CATEGORIES)) {
    if (keywords.some(kw => lowerTitle.includes(kw))) {
      return category;
    }
  }
  return 'other';
}

function categorizeRole(title: string): string {
  const lowerTitle = title.toLowerCase();
  for (const [category, keywords] of Object.entries(ROLE_CATEGORIES)) {
    if (keywords.some(kw => lowerTitle.includes(kw))) {
      return category;
    }
  }
  return 'other';
}

function parseEmployeeCount(sizeRange: string): { min: number; max: number } {
  // Parse LinkedIn employee size strings like "51-200 employees"
  const match = sizeRange.match(/(\d+)-(\d+)/);
  if (match) {
    return { min: parseInt(match[1]), max: parseInt(match[2]) };
  }
  const singleMatch = sizeRange.match(/(\d+)\+/);
  if (singleMatch) {
    return { min: parseInt(singleMatch[1]), max: parseInt(singleMatch[1]) * 10 };
  }
  return { min: 0, max: 0 };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: authError } = await supabase.auth.getUser(token);

    if (authError || !userData?.user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = userData.user.id;

    // Get user's tenant
    const { data: profile } = await supabase
      .from("profiles")
      .select("tenant_id")
      .eq("id", userId)
      .single();

    if (!profile?.tenant_id) {
      return new Response(
        JSON.stringify({ error: "User profile not found" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const tenantId = profile.tenant_id;

    // Check rate limit
    const { data: rateLimitCheck } = await supabase.rpc("check_linkedin_rate_limit", {
      p_user_id: userId,
      p_tenant_id: tenantId,
    });

    if (rateLimitCheck && !rateLimitCheck.allowed) {
      return new Response(
        JSON.stringify({ error: rateLimitCheck.reason, rate_limit: rateLimitCheck }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { action, linkedinUrl, prospectId, companyData, jobData, decisionMakerData } = body;

    // Log the request
    await supabase.from("linkedin_usage_logs").insert({
      user_id: userId,
      tenant_id: tenantId,
      action_type: action,
      linkedin_url: linkedinUrl,
      request_source: body.source || "manual",
    });

    switch (action) {
      case "enrich_company": {
        if (!linkedinUrl && !companyData) {
          return new Response(
            JSON.stringify({ error: "LinkedIn URL or company data required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Check cache first
        if (linkedinUrl) {
          const { data: cached } = await supabase
            .from("linkedin_company_cache")
            .select("*")
            .eq("linkedin_url", linkedinUrl)
            .eq("tenant_id", tenantId)
            .gt("expires_at", new Date().toISOString())
            .single();

          if (cached) {
            return new Response(
              JSON.stringify({ success: true, data: cached, source: "cache" }),
              { headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }
        }

        // Process company data from extension or manual input
        if (companyData) {
          const employeeCounts = parseEmployeeCount(companyData.employeeSize || "");

          // Store in cache
          const { data: cacheEntry, error: cacheError } = await supabase
            .from("linkedin_company_cache")
            .upsert({
              tenant_id: tenantId,
              linkedin_url: linkedinUrl || companyData.linkedinUrl,
              company_name: companyData.name,
              industry: companyData.industry,
              location: companyData.location,
              employee_size_range: companyData.employeeSize,
              employee_count_min: employeeCounts.min,
              employee_count_max: employeeCounts.max,
              website: companyData.website,
              description: companyData.description,
              open_jobs_count: companyData.openJobsCount,
              specialties: companyData.specialties,
              founded_year: companyData.foundedYear,
              raw_data: companyData,
              fetched_at: new Date().toISOString(),
              expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            }, { onConflict: "tenant_id,linkedin_url" })
            .select()
            .single();

          // If prospect ID provided, update the prospect
          if (prospectId) {
            await supabase
              .from("ai_prospects")
              .update({
                website: companyData.website,
                industry: companyData.industry,
                city: companyData.location,
                employee_size_label: companyData.employeeSize,
                employee_size_min: employeeCounts.min,
                employee_size_max: employeeCounts.max,
                founding_year: companyData.foundedYear,
                last_enriched_at: new Date().toISOString(),
                data_source: "linkedin_enrichment",
                updated_at: new Date().toISOString(),
              })
              .eq("id", prospectId);

            // Recalculate score
            await supabase.rpc("calculate_it_prospect_score", { p_prospect_id: prospectId });
          }

          // Update log with success
          await supabase
            .from("linkedin_usage_logs")
            .update({ 
              success: true, 
              data_fetched: companyData,
              company_name: companyData.name
            })
            .eq("user_id", userId)
            .eq("action_type", action)
            .order("created_at", { ascending: false })
            .limit(1);

          return new Response(
            JSON.stringify({ 
              success: true, 
              data: cacheEntry, 
              source: "live",
              prospect_updated: !!prospectId
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({ error: "Company data required for enrichment" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "add_job_signal": {
        if (!prospectId || !jobData) {
          return new Response(
            JSON.stringify({ error: "Prospect ID and job data required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const jobCategory = categorizeJob(jobData.title);

        const { data: jobSignal, error: jobError } = await supabase
          .from("linkedin_job_signals")
          .insert({
            tenant_id: tenantId,
            prospect_id: prospectId,
            job_title: jobData.title,
            job_category: jobCategory,
            job_url: jobData.url,
            job_location: jobData.location,
          })
          .select()
          .single();

        if (jobError) {
          throw jobError;
        }

        return new Response(
          JSON.stringify({ 
            success: true, 
            job_signal: jobSignal,
            category: jobCategory,
            message: `Job signal added with ${jobSignal.intent_weight} intent weight`
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "add_decision_maker": {
        if (!prospectId || !decisionMakerData) {
          return new Response(
            JSON.stringify({ error: "Prospect ID and decision maker data required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const roleCategory = categorizeRole(decisionMakerData.title);

        const { data: dm, error: dmError } = await supabase
          .from("linkedin_decision_makers")
          .insert({
            tenant_id: tenantId,
            prospect_id: prospectId,
            full_name: decisionMakerData.name,
            title: decisionMakerData.title,
            role_category: roleCategory,
            linkedin_url: decisionMakerData.linkedinUrl,
            company_name: decisionMakerData.company,
            is_primary_contact: roleCategory === "c_level",
            last_verified_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (dmError) {
          throw dmError;
        }

        // Update prospect primary contact if this is a C-level
        if (roleCategory === "c_level" || roleCategory === "vp") {
          await supabase
            .from("ai_prospects")
            .update({
              primary_contact_name: decisionMakerData.name,
              primary_contact_title: decisionMakerData.title,
              primary_contact_linkedin: decisionMakerData.linkedinUrl,
              updated_at: new Date().toISOString(),
            })
            .eq("id", prospectId);
        }

        return new Response(
          JSON.stringify({ 
            success: true, 
            decision_maker: dm,
            role_category: roleCategory,
            is_primary: roleCategory === "c_level"
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "bulk_add_jobs": {
        if (!prospectId || !Array.isArray(jobData)) {
          return new Response(
            JSON.stringify({ error: "Prospect ID and jobs array required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const jobsToInsert = jobData.map((job: any) => ({
          tenant_id: tenantId,
          prospect_id: prospectId,
          job_title: job.title,
          job_category: categorizeJob(job.title),
          job_url: job.url,
          job_location: job.location,
        }));

        const { data: insertedJobs, error: bulkError } = await supabase
          .from("linkedin_job_signals")
          .insert(jobsToInsert)
          .select();

        if (bulkError) {
          throw bulkError;
        }

        const itJobs = insertedJobs?.filter(j => j.job_category !== "other") || [];

        return new Response(
          JSON.stringify({ 
            success: true, 
            total_added: insertedJobs?.length || 0,
            it_relevant_jobs: itJobs.length,
            jobs: insertedJobs
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "check_job_change": {
        if (!decisionMakerData?.linkedinUrl) {
          return new Response(
            JSON.stringify({ error: "LinkedIn URL required for job change check" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Get existing decision maker record
        const { data: existing } = await supabase
          .from("linkedin_decision_makers")
          .select("*")
          .eq("linkedin_url", decisionMakerData.linkedinUrl)
          .eq("tenant_id", tenantId)
          .single();

        if (!existing) {
          return new Response(
            JSON.stringify({ job_changed: false, reason: "No existing record to compare" }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Check if company or title changed
        const companyChanged = existing.company_name !== decisionMakerData.company;
        const titleChanged = existing.title !== decisionMakerData.title;

        if (companyChanged || titleChanged) {
          // Update with job change info
          await supabase
            .from("linkedin_decision_makers")
            .update({
              previous_company: existing.company_name,
              previous_title: existing.title,
              company_name: decisionMakerData.company,
              title: decisionMakerData.title,
              job_change_detected: true,
              job_change_date: new Date().toISOString(),
              last_verified_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq("id", existing.id);

          return new Response(
            JSON.stringify({ 
              job_changed: true, 
              company_changed: companyChanged,
              title_changed: titleChanged,
              previous: {
                company: existing.company_name,
                title: existing.title,
              },
              current: {
                company: decisionMakerData.company,
                title: decisionMakerData.title,
              }
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Just update verification date
        await supabase
          .from("linkedin_decision_makers")
          .update({ last_verified_at: new Date().toISOString() })
          .eq("id", existing.id);

        return new Response(
          JSON.stringify({ job_changed: false, last_verified: new Date().toISOString() }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case "get_usage_stats": {
        const today = new Date().toISOString().split("T")[0];

        const { data: stats } = await supabase
          .from("linkedin_usage_logs")
          .select("action_type, success")
          .eq("user_id", userId)
          .gte("created_at", `${today}T00:00:00`);

        const summary = {
          total_requests: stats?.length || 0,
          company_fetches: stats?.filter(s => s.action_type === "enrich_company").length || 0,
          job_signals_added: stats?.filter(s => s.action_type === "add_job_signal").length || 0,
          decision_makers_added: stats?.filter(s => s.action_type === "add_decision_maker").length || 0,
          success_rate: stats?.length 
            ? Math.round((stats.filter(s => s.success).length / stats.length) * 100)
            : 100,
          rate_limit: rateLimitCheck,
        };

        return new Response(
          JSON.stringify({ success: true, stats: summary }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: `Unknown action: ${action}` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("LinkedIn enrichment error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Failed to process LinkedIn data" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
