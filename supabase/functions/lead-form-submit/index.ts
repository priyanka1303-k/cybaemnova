import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Public endpoint - no auth required for lead form submissions
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const body = await req.json();
    const { form_id, submission_data, utm_source, utm_medium, utm_campaign } = body;

    if (!form_id || !submission_data) {
      return new Response(JSON.stringify({ error: "form_id and submission_data are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get form details
    const { data: form, error: formError } = await adminClient
      .from("dm_lead_forms")
      .select("*")
      .eq("id", form_id)
      .single();

    if (formError || !form) {
      return new Response(JSON.stringify({ error: "Form not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Save submission
    const { data: submission, error: subError } = await adminClient
      .from("dm_lead_form_submissions")
      .insert({
        form_id,
        tenant_id: form.tenant_id,
        submission_data,
        utm_source,
        utm_medium,
        utm_campaign,
        ip_address: req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || null,
        user_agent: req.headers.get("user-agent") || null,
      })
      .select()
      .single();

    if (subError) throw subError;

    // Auto-create prospect in CRM
    const name = submission_data.name || submission_data.full_name || submission_data.contact_name || "";
    const email = submission_data.email || "";
    const phone = submission_data.phone || submission_data.mobile || "";
    const company = submission_data.company || submission_data.business_name || "";
    const serviceInterest = submission_data.service_interest || submission_data.service || "";

    if (name || email || phone) {
      // Check for duplicate prospect by email or phone
      let existingProspect = null;
      if (email) {
        const { data: existing } = await adminClient
          .from("ai_prospects")
          .select("id")
          .eq("tenant_id", form.tenant_id)
          .eq("email", email)
          .maybeSingle();
        existingProspect = existing;
      }
      if (!existingProspect && phone) {
        const { data: existing } = await adminClient
          .from("ai_prospects")
          .select("id")
          .eq("tenant_id", form.tenant_id)
          .eq("phone", phone)
          .maybeSingle();
        existingProspect = existing;
      }

      if (!existingProspect) {
        // Create new prospect
        await adminClient.from("ai_prospects").insert({
          tenant_id: form.tenant_id,
          company_name: company || `Lead from ${form.form_name}`,
          contact_name: name,
          email,
          phone,
          source: "social_campaign",
          status: "new",
          score: 50,
          tags: ["Digital Lead", `Form: ${form.form_name}`],
          notes: `Auto-captured from lead form "${form.form_name}". Service interest: ${serviceInterest || "N/A"}`,
        });
      }

      // Create campaign lead entry if campaign linked
      if (form.campaign_id) {
        await adminClient.from("dm_campaign_leads").insert({
          campaign_id: form.campaign_id,
          tenant_id: form.tenant_id,
          lead_name: name,
          lead_email: email,
          lead_phone: phone,
          lead_data: submission_data,
          source: "lead_form",
          status: "new",
        });
      }
    }

    return new Response(JSON.stringify({ success: true, message: "Thank you! We'll be in touch." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Lead form submission error:", error);
    return new Response(
      JSON.stringify({ error: "Submission failed. Please try again." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
