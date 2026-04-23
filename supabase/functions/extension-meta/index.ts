import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

// Static service catalogue (matches CRM Nova service categories)
const SERVICES = [
  "Web Development",
  "Mobile App Development",
  "SEO & Digital Marketing",
  "Lead Generation",
  "Cloud & DevOps",
  "Cybersecurity",
  "IT Infrastructure",
  "Software Maintenance",
  "AI / Automation",
  "CRM Implementation",
  "E-commerce",
  "Branding & Design",
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("tenant_id")
      .eq("id", userData.user.id)
      .single();

    if (!profile?.tenant_id) {
      return new Response(JSON.stringify({ error: "Profile not found" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const [tagsRes, usersRes] = await Promise.all([
      supabase
        .from("tags")
        .select("id, name, color")
        .eq("tenant_id", profile.tenant_id)
        .order("name", { ascending: true })
        .limit(50),
      supabase
        .from("profiles")
        .select("id, full_name, email")
        .eq("tenant_id", profile.tenant_id)
        .eq("is_active", true)
        .order("full_name", { ascending: true })
        .limit(100),
    ]);

    return new Response(
      JSON.stringify({
        tags: tagsRes.data || [],
        users: (usersRes.data || []).map((u) => ({
          id: u.id,
          name: u.full_name || u.email,
          email: u.email,
        })),
        services: SERVICES,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("extension-meta error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
