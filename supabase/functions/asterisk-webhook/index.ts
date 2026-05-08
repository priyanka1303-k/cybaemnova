// Asterisk → CRM webhook. Receives call lifecycle events from PBX.
// Auth: header `X-PBX-Secret: <pbx_settings.webhook_secret>` + `X-Tenant-Id: <uuid>`
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-pbx-secret, x-tenant-id",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface WebhookBody {
  event: "call_started" | "answered" | "hangup" | "recording_ready" | "dtmf" | "transfer";
  pbx_call_id: string;
  direction?: "inbound" | "outbound" | "internal";
  from_number?: string;
  to_number?: string;
  from_extension?: string;
  to_extension?: string;
  agent_extension?: string;       // who picked up
  duration_seconds?: number;
  hangup_cause?: string;
  recording_path?: string;        // path inside call-recordings bucket (file already uploaded by Asterisk)
  recording_duration?: number;
  recording_size?: number;
  payload?: Record<string, unknown>;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const tenantId = req.headers.get("x-tenant-id");
    const secret = req.headers.get("x-pbx-secret");
    if (!tenantId || !secret) {
      return json({ error: "missing tenant or secret" }, 401);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Verify shared secret for tenant
    const { data: pbx, error: pbxErr } = await supabase
      .from("pbx_settings")
      .select("webhook_secret, enabled")
      .eq("tenant_id", tenantId)
      .maybeSingle();
    if (pbxErr || !pbx || pbx.webhook_secret !== secret || !pbx.enabled) {
      return json({ error: "invalid pbx credentials" }, 403);
    }

    const body = (await req.json()) as WebhookBody;
    if (!body?.event || !body?.pbx_call_id) {
      return json({ error: "event and pbx_call_id required" }, 400);
    }

    // Resolve agent_user_id from extension if provided
    let agentUserId: string | null = null;
    if (body.agent_extension) {
      const { data: ext } = await supabase
        .from("sip_extensions")
        .select("user_id")
        .eq("tenant_id", tenantId)
        .eq("extension", body.agent_extension)
        .maybeSingle();
      agentUserId = ext?.user_id ?? null;
    }

    // Locate or create the call row
    const { data: existing } = await supabase
      .from("calls")
      .select("id, status")
      .eq("tenant_id", tenantId)
      .eq("pbx_call_id", body.pbx_call_id)
      .maybeSingle();

    let callId = existing?.id as string | undefined;

    if (!callId && body.event === "call_started") {
      const { data: ins, error: insErr } = await supabase
        .from("calls")
        .insert({
          tenant_id: tenantId,
          pbx_call_id: body.pbx_call_id,
          direction: body.direction ?? "inbound",
          from_number: body.from_number,
          to_number: body.to_number,
          from_extension: body.from_extension,
          to_extension: body.to_extension,
          agent_user_id: agentUserId,
          status: "ringing",
        })
        .select("id")
        .single();
      if (insErr) return json({ error: insErr.message }, 500);
      callId = ins.id;
    }

    if (!callId) {
      // Late event arrived before call_started — create a stub
      const { data: stub, error: stubErr } = await supabase
        .from("calls")
        .insert({
          tenant_id: tenantId,
          pbx_call_id: body.pbx_call_id,
          direction: body.direction ?? "inbound",
          from_number: body.from_number,
          to_number: body.to_number,
          agent_user_id: agentUserId,
          status: "in_progress",
        })
        .select("id")
        .single();
      if (stubErr) return json({ error: stubErr.message }, 500);
      callId = stub.id;
    }

    // State transitions per event
    if (body.event === "answered") {
      await supabase
        .from("calls")
        .update({
          status: "in_progress",
          answered_at: new Date().toISOString(),
          agent_user_id: agentUserId ?? undefined,
        })
        .eq("id", callId);
    } else if (body.event === "hangup") {
      const status = body.hangup_cause === "no-answer"
        ? "missed"
        : body.hangup_cause === "busy"
        ? "busy"
        : "completed";
      await supabase
        .from("calls")
        .update({
          status,
          duration_seconds: body.duration_seconds ?? 0,
          hangup_cause: body.hangup_cause,
          ended_at: new Date().toISOString(),
        })
        .eq("id", callId);
    } else if (body.event === "recording_ready" && body.recording_path) {
      await supabase.from("call_recordings").insert({
        tenant_id: tenantId,
        call_id: callId,
        storage_path: body.recording_path,
        duration_seconds: body.recording_duration,
        size_bytes: body.recording_size,
      });
    }

    // Always log event
    await supabase.from("call_events").insert({
      tenant_id: tenantId,
      call_id: callId,
      event_type: body.event,
      event_payload: body.payload ?? {},
    });

    return json({ ok: true, call_id: callId });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "unknown" }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
