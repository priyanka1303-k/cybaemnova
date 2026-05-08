// Transcribes a call recording using Lovable AI Gateway (Gemini) and updates the row.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const { recording_id } = await req.json();
    if (!recording_id) return new Response(JSON.stringify({ error: "recording_id required" }), { status: 400, headers: corsHeaders });

    const { data: rec, error: recErr } = await supabase
      .from("call_recordings").select("id, tenant_id, storage_path, transcription_status").eq("id", recording_id).maybeSingle();
    if (recErr || !rec) return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: corsHeaders });

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    await admin.from("call_recordings").update({ transcription_status: "processing" }).eq("id", rec.id);

    const { data: signed } = await admin.storage.from("call-recordings").createSignedUrl(rec.storage_path, 300);
    if (!signed?.signedUrl) throw new Error("Failed to sign recording URL");

    const audioRes = await fetch(signed.signedUrl);
    const buf = await audioRes.arrayBuffer();
    const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) throw new Error("LOVABLE_API_KEY not configured");

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{
          role: "user",
          content: [
            { type: "text", text: "Transcribe this call audio. Then return JSON {\"transcript\":string,\"summary\":string,\"sentiment\":\"positive|neutral|negative\",\"keywords\":string[]}. Only JSON, no prose." },
            { type: "image_url", image_url: { url: `data:audio/wav;base64,${b64}` } },
          ],
        }],
      }),
    });

    if (!aiRes.ok) {
      const t = await aiRes.text();
      await admin.from("call_recordings").update({ transcription_status: "failed" }).eq("id", rec.id);
      return new Response(JSON.stringify({ error: t }), { status: aiRes.status, headers: corsHeaders });
    }
    const aiJson = await aiRes.json();
    const text = aiJson.choices?.[0]?.message?.content ?? "";
    let parsed: any = {};
    try { parsed = JSON.parse(text.replace(/```json|```/g, "").trim()); } catch { parsed = { transcript: text }; }

    await admin.from("call_recordings").update({
      transcription: parsed.transcript ?? text,
      summary: parsed.summary ?? null,
      sentiment: parsed.sentiment ?? null,
      keywords: parsed.keywords ?? null,
      transcription_status: "completed",
    }).eq("id", rec.id);

    return new Response(JSON.stringify({ ok: true, ...parsed }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: corsHeaders });
  }
});
