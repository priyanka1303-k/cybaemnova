import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { domain_id } = await req.json();

    if (!domain_id) {
      return new Response(
        JSON.stringify({ error: "domain_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch the domain record
    const { data: domain, error: fetchError } = await supabase
      .from("domain_authentications")
      .select("*")
      .eq("id", domain_id)
      .single();

    if (fetchError || !domain) {
      return new Response(
        JSON.stringify({ error: "Domain not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const domainName = domain.domain_name;
    const results: Record<string, { verified: boolean; found: string | null; expected: string }> = {};

    // Check SPF
    try {
      const spfRecords = await Deno.resolveDns(domainName, "TXT");
      const spfFlat = spfRecords.flat();
      const spfFound = spfFlat.find((r: string) => r.startsWith("v=spf1"));
      results.spf = {
        verified: !!spfFound,
        found: spfFound || null,
        expected: domain.spf_record || "v=spf1 include:_spf.lovable.app ~all",
      };
    } catch {
      results.spf = { verified: false, found: null, expected: domain.spf_record || "" };
    }

    // Check DKIM
    const dkimHost = `${domain.dkim_selector || "crm"}._domainkey.${domainName}`;
    try {
      const dkimRecords = await Deno.resolveDns(dkimHost, "TXT");
      const dkimFlat = dkimRecords.flat();
      const dkimFound = dkimFlat.find((r: string) => r.includes("v=DKIM1") || r.includes("k=rsa"));
      results.dkim = {
        verified: !!dkimFound,
        found: dkimFound || null,
        expected: domain.dkim_record || "DKIM TXT record",
      };
    } catch {
      results.dkim = { verified: false, found: null, expected: domain.dkim_record || "" };
    }

    // Check DMARC
    const dmarcHost = `_dmarc.${domainName}`;
    try {
      const dmarcRecords = await Deno.resolveDns(dmarcHost, "TXT");
      const dmarcFlat = dmarcRecords.flat();
      const dmarcFound = dmarcFlat.find((r: string) => r.startsWith("v=DMARC1"));
      results.dmarc = {
        verified: !!dmarcFound,
        found: dmarcFound || null,
        expected: domain.dmarc_record || `v=DMARC1; p=none; rua=mailto:admin@${domainName}`,
      };
    } catch {
      results.dmarc = { verified: false, found: null, expected: domain.dmarc_record || "" };
    }

    const allVerified = results.spf.verified && results.dkim.verified && results.dmarc.verified;
    const anyVerified = results.spf.verified || results.dkim.verified || results.dmarc.verified;
    const status = allVerified ? "verified" : anyVerified ? "partial" : "failed";

    // Update domain record
    const { error: updateError } = await supabase
      .from("domain_authentications")
      .update({
        spf_verified: results.spf.verified,
        dkim_verified: results.dkim.verified,
        dmarc_verified: results.dmarc.verified,
        verification_status: status,
        last_verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", domain_id);

    if (updateError) {
      console.error("Update error:", updateError);
    }

    return new Response(
      JSON.stringify({ success: true, results, status }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("DNS verification error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
