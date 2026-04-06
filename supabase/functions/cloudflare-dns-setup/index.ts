import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const CF_API = "https://api.cloudflare.com/client/v4";

async function cfFetch(path: string, token: string, opts: RequestInit = {}) {
  const res = await fetch(`${CF_API}${path}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  return res.json();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { action, api_token, zone_id, domain_id, domain_name, records } = await req.json();

    if (!api_token) {
      return new Response(JSON.stringify({ error: "api_token required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Action: verify token
    if (action === "verify_token") {
      const data = await cfFetch("/user/tokens/verify", api_token);
      return new Response(JSON.stringify({ success: data.success, result: data.result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: list zones
    if (action === "list_zones") {
      const data = await cfFetch("/zones?per_page=50&status=active", api_token);
      const zones = (data.result || []).map((z: any) => ({
        id: z.id, name: z.name, status: z.status,
      }));
      return new Response(JSON.stringify({ success: true, zones }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: auto_configure - create SPF, DKIM, DMARC records
    if (action === "auto_configure") {
      if (!zone_id || !domain_id || !domain_name) {
        return new Response(JSON.stringify({ error: "zone_id, domain_id, domain_name required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Fetch domain config
      const { data: domain } = await supabase
        .from("domain_authentications")
        .select("*")
        .eq("id", domain_id)
        .single();

      if (!domain) {
        return new Response(JSON.stringify({ error: "Domain not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const dnsRecords = [
        {
          type: "TXT",
          name: domain_name,
          content: domain.spf_record || "v=spf1 include:_spf.lovable.app ~all",
          label: "SPF",
        },
        {
          type: "TXT",
          name: `${domain.dkim_selector || "crm"}._domainkey.${domain_name}`,
          content: domain.dkim_record || `v=DKIM1; k=rsa; p=${domain.dkim_public_key || "MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC..."}`,
          label: "DKIM",
        },
        {
          type: "TXT",
          name: `_dmarc.${domain_name}`,
          content: domain.dmarc_record || `v=DMARC1; p=none; rua=mailto:admin@${domain_name}`,
          label: "DMARC",
        },
      ];

      const results: { label: string; success: boolean; error?: string }[] = [];

      for (const rec of dnsRecords) {
        // Check if record exists
        const existing = await cfFetch(
          `/zones/${zone_id}/dns_records?type=TXT&name=${encodeURIComponent(rec.name)}`,
          api_token
        );

        let result;
        if (existing.result?.length > 0) {
          // Update existing
          const existingId = existing.result[0].id;
          result = await cfFetch(`/zones/${zone_id}/dns_records/${existingId}`, api_token, {
            method: "PATCH",
            body: JSON.stringify({ type: rec.type, name: rec.name, content: rec.content, ttl: 1 }),
          });
        } else {
          // Create new
          result = await cfFetch(`/zones/${zone_id}/dns_records`, api_token, {
            method: "POST",
            body: JSON.stringify({ type: rec.type, name: rec.name, content: rec.content, ttl: 1 }),
          });
        }

        results.push({
          label: rec.label,
          success: result.success || false,
          error: result.errors?.[0]?.message,
        });
      }

      // Save cloudflare connection
      await supabase.from("cloudflare_connections").upsert({
        tenant_id: domain.tenant_id,
        api_token_encrypted: api_token.substring(0, 8) + "..." + api_token.substring(api_token.length - 4),
        zone_id,
        zone_name: domain_name,
        domain_authentication_id: domain_id,
        connection_status: results.every((r) => r.success) ? "connected" : "failed",
        last_synced_at: new Date().toISOString(),
      }, { onConflict: "id" });

      return new Response(JSON.stringify({ success: true, results }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Cloudflare DNS error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
