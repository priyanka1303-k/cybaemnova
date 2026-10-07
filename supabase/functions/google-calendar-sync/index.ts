/**
 * google-calendar-sync
 * Manually fetches upcoming events from Google Calendar and syncs them
 * as Meeting records + CRM Leads.
 * Also handles renewing expired push notification channels.
 *
 * Called by: frontend "Sync Now" button or a scheduled cron job.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // Auth: allow both authenticated users (manual sync) and service role (cron)
  const supabaseAuth  = createClient(supabaseUrl, serviceKey, {
    global: { headers: { Authorization: req.headers.get("Authorization") || "" } },
  });
  const supabase      = createClient(supabaseUrl, serviceKey);

  try {
    const { data: userData } = await supabaseAuth.auth.getUser();
    let tenantId: string | null = null;

    if (userData?.user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("tenant_id")
        .eq("id", userData.user.id)
        .maybeSingle();
      tenantId = profile?.tenant_id || null;
    }

    // For cron/service-role calls, allow tenant_id via body
    if (!tenantId) {
      try {
        const body = await req.json();
        tenantId = body?.tenant_id || null;
      } catch (_) {}
    }

    if (!tenantId) {
      return json({ error: "Could not determine tenant. Please log in." }, 401);
    }

    // Fetch connection
    const { data: conn, error: connErr } = await supabase
      .from("google_calendar_connections")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("status", "connected")
      .maybeSingle();

    if (connErr || !conn) {
      return json({ error: "No active Google Calendar connection found." }, 404);
    }

    // Refresh token if needed
    let accessToken = conn.access_token;
    if (conn.token_expires_at && new Date(conn.token_expires_at) <= new Date()) {
      accessToken = await refreshAccessToken(conn, supabase);
      if (!accessToken) {
        await supabase
          .from("google_calendar_connections")
          .update({ status: "error" })
          .eq("id", conn.id);
        return json({ error: "Access token refresh failed. Please reconnect Google Calendar." }, 401);
      }
    }

    // Sync window: past 7 days + next 90 days
    const timeMin = new Date(Date.now() - 7  * 24 * 60 * 60 * 1000).toISOString();
    const timeMax = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

    const calId     = encodeURIComponent(conn.calendar_id || "primary");
    const eventsUrl =
      `https://www.googleapis.com/calendar/v3/calendars/${calId}/events?` +
      new URLSearchParams({
        timeMin,
        timeMax,
        singleEvents: "true",
        maxResults:   "250",
        orderBy:      "startTime",
        showDeleted:  "true",
      });

    const eventsRes = await fetch(eventsUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!eventsRes.ok) {
      const et = await eventsRes.text();
      console.error("[gc-sync] Events fetch failed:", et);
      return json({ error: "Failed to fetch calendar events from Google." }, 500);
    }

    const eventsData = await eventsRes.json();
    const events: any[] = eventsData.items || [];

    // Only process events that look like appointment bookings
    // (have at least one external attendee)
    const organizer = conn.google_email || "";
    const bookingEvents = events.filter((e: any) => {
      const attendees: any[] = e.attendees || [];
      return attendees.some(
        (a: any) => a.email !== organizer && !a.organizer && !a.resource
      );
    });

    console.log(`[gc-sync] Total events: ${events.length}, Booking events: ${bookingEvents.length}`);

    let created = 0, updated = 0, skipped = 0;

    for (const event of bookingEvents) {
      const result = await syncEvent(event, tenantId, conn, accessToken, supabase);
      if (result === "created") created++;
      else if (result === "updated") updated++;
      else skipped++;
    }

    // Renew push channel if expired or missing
    await renewPushChannelIfNeeded(tenantId, conn, accessToken, supabaseUrl, supabase);

    await supabase
      .from("google_calendar_connections")
      .update({ last_sync_at: new Date().toISOString() })
      .eq("id", conn.id);

    return json({
      success: true,
      message: `Sync complete: ${created} created, ${updated} updated, ${skipped} skipped`,
      stats: { created, updated, skipped, total: bookingEvents.length },
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    console.error("[gc-sync] Error:", msg);
    return json({ error: msg }, 500);
  }
});

// ── Sync a single event ──────────────────────────────────────────────────────
async function syncEvent(
  event: any,
  tenantId: string,
  conn: any,
  _accessToken: string,
  supabase: any
): Promise<"created" | "updated" | "skipped"> {
  const googleEventId = event.id;
  const status        = event.status;
  const organizer     = conn.google_email || "";
  const attendees: any[] = event.attendees || [];

  const customerAttendee = attendees.find(
    (a: any) => a.email !== organizer && !a.organizer && !a.resource
  ) || attendees[0];

  if (!customerAttendee) return "skipped";

  const description = event.description || "";
  const phone            = parseDescriptionField(description, ["phone", "phone number", "mobile", "contact number"]);
  const city             = parseDescriptionField(description, ["city", "location", "city / location", "city/location"]);
  const solutionsRequired = parseDescriptionField(description, ["solutions", "solutions required", "service", "services required", "requirement"]);

  const dispName   = customerAttendee.displayName || "";
  const nameParts  = dispName.split(" ").filter(Boolean);
  const fullName   = dispName || customerAttendee.email?.split("@")[0] || "Unknown";
  const email      = customerAttendee.email || null;

  const startTime = event.start?.dateTime
    ? new Date(event.start.dateTime).toISOString()
    : event.start?.date
      ? new Date(event.start.date + "T00:00:00").toISOString()
      : new Date().toISOString();

  const endTime = event.end?.dateTime
    ? new Date(event.end.dateTime).toISOString()
    : event.end?.date
      ? new Date(event.end.date + "T00:00:00").toISOString()
      : null;

  const meetLink = event.conferenceData?.entryPoints?.find(
    (ep: any) => ep.entryPointType === "video"
  )?.uri || null;

  const attendeeEmails = attendees
    .filter((a: any) => a.email && a.email !== organizer)
    .map((a: any) => a.email);

  // Check if meeting already exists
  const { data: existing } = await supabase
    .from("meetings")
    .select("id, lead_id, google_status")
    .eq("google_event_id", googleEventId)
    .maybeSingle();

  const meetingPayload = {
    title:              event.summary || "Google Calendar Appointment",
    description:        description || null,
    meeting_type:       meetLink ? "video" : "in-person",
    start_time:         startTime,
    end_time:           endTime,
    location:           event.location || meetLink || null,
    participants:       attendeeEmails,
    google_event_id:    googleEventId,
    google_meet_link:   meetLink,
    google_html_link:   event.htmlLink || null,
    google_status:      status,
    booking_source:     "Google Calendar",
    attendee_email:     email,
    attendee_name:      fullName,
    phone,
    solutions_required: solutionsRequired,
    tenant_id:          tenantId,
  };

  if (existing) {
    // Update if status changed or rescheduled
    await supabase.from("meetings").update(meetingPayload).eq("id", existing.id);

    // If cancelled, update linked lead
    if (status === "cancelled" && existing.lead_id) {
      await supabase
        .from("leads")
        .update({ call_status: "lost", remarks: "Appointment cancelled" })
        .eq("id", existing.lead_id);
    }
    return "updated";
  }

  // Create new meeting
  const { data: newMeeting, error: mErr } = await supabase
    .from("meetings")
    .insert({ ...meetingPayload, created_by: conn.connected_by })
    .select()
    .single();

  if (mErr) {
    console.error("[gc-sync] Meeting insert error:", mErr);
    return "skipped";
  }

  // Create lead if we have contact info and appointment is not cancelled
  if (email && status !== "cancelled") {
    await createLeadFromBooking(
      { fullName, email, phone, city, solutionsRequired },
      newMeeting.id,
      googleEventId,
      startTime,
      meetLink,
      tenantId,
      conn,
      supabase
    );
  }

  return "created";
}

// ── Create a CRM Lead from booking info ─────────────────────────────────────
async function createLeadFromBooking(
  info: any,
  meetingId: string,
  googleEventId: string,
  startTime: string,
  meetLink: string | null,
  tenantId: string,
  conn: any,
  supabase: any
) {
  // Duplicate guard
  const { data: existing } = await supabase
    .from("leads")
    .select("id")
    .eq("tenant_id", tenantId)
    .ilike("remarks", `%${googleEventId}%`)
    .maybeSingle();

  if (existing) {
    await supabase.from("meetings").update({ lead_id: existing.id }).eq("id", meetingId);
    return;
  }

  const appointmentDate = new Date(startTime);
  const remarks = [
    `Google Calendar Appointment Booking`,
    `Event ID: ${googleEventId}`,
    `Appointment: ${appointmentDate.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
    info.phone              ? `Phone: ${info.phone}`              : null,
    info.city               ? `City: ${info.city}`                : null,
    info.solutionsRequired  ? `Solutions: ${info.solutionsRequired}` : null,
    meetLink                ? `Meet Link: ${meetLink}`            : null,
  ].filter(Boolean).join("\n");

  const { data: newLead, error: lErr } = await supabase
    .from("leads")
    .insert({
      business_name:      info.fullName || info.email,
      contact_person:     info.fullName || info.email,
      mobile:             info.phone    || "0000000000",
      email:              info.email    || null,
      city:               info.city     || null,
      call_status:        "new",
      lead_source:        "google_calendar",
      lead_priority:      "high",
      booking_source:     "Google Calendar",
      remarks,
      assigned_to:        conn.connected_by || null,
      created_by_user_id: conn.connected_by || null,
      source_created_by:  conn.connected_by || null,
      tenant_id:          tenantId,
      is_archived:        false,
    })
    .select()
    .single();

  if (lErr) {
    console.error("[gc-sync] Lead creation error:", lErr);
    return;
  }

  console.log(`[gc-sync] Created lead ${newLead.id} for: ${info.email}`);
  await supabase.from("meetings").update({ lead_id: newLead.id }).eq("id", meetingId);
}

// ── Renew push notification channel if expired ───────────────────────────────
async function renewPushChannelIfNeeded(
  tenantId: string,
  conn: any,
  accessToken: string,
  supabaseUrl: string,
  supabase: any
) {
  const { data: channel } = await supabase
    .from("google_calendar_channels")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Renew if no channel or expiring within 24 hours
  const shouldRenew = !channel ||
    (channel.expiration && new Date(channel.expiration).getTime() - Date.now() < 24 * 60 * 60 * 1000);

  if (!shouldRenew) return;

  try {
    const webhookUrl = `${supabaseUrl}/functions/v1/google-calendar-webhook?tenant_id=${tenantId}`;
    const channelId  = crypto.randomUUID();
    const expiration = Date.now() + 7 * 24 * 60 * 60 * 1000;

    const watchRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/watch`,
      {
        method:  "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          id:         channelId,
          type:       "web_hook",
          address:    webhookUrl,
          expiration: expiration.toString(),
        }),
      }
    );

    if (watchRes.ok) {
      const watchData = await watchRes.json();
      await supabase.from("google_calendar_channels").insert({
        tenant_id:     tenantId,
        connection_id: conn.id,
        channel_id:    channelId,
        resource_id:   watchData.resourceId || null,
        expiration:    new Date(expiration).toISOString(),
        calendar_id:   "primary",
      });
      console.log("[gc-sync] Push channel renewed:", channelId);
    } else {
      console.warn("[gc-sync] Push channel renewal failed:", await watchRes.text());
    }
  } catch (e) {
    console.warn("[gc-sync] Push channel renewal exception:", e);
  }
}

// ── Token refresh ────────────────────────────────────────────────────────────
async function refreshAccessToken(conn: any, supabase: any): Promise<string | null> {
  const clientId     = Deno.env.get("GOOGLE_CALENDAR_CLIENT_ID") ||
                       Deno.env.get("GOOGLE_CLIENT_ID") ||
                       Deno.env.get("GOOGLE_ADS_CLIENT_ID") ||
                       "946279293627-3thdj87d55dfcphgd52gofmb6b6gaov4.apps.googleusercontent.com";
  const clientSecret = Deno.env.get("GOOGLE_CALENDAR_CLIENT_SECRET") ||
                       Deno.env.get("GOOGLE_CLIENT_SECRET") ||
                       Deno.env.get("GOOGLE_ADS_CLIENT_SECRET") ||
                       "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";

  if (!conn.refresh_token) return null;

  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method:  "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id:     clientId,
        client_secret: clientSecret,
        refresh_token: conn.refresh_token,
        grant_type:    "refresh_token",
      }),
    });
    if (!res.ok) return null;
    const data = await res.json() as { access_token: string; expires_in: number };
    const expiresAt = new Date(Date.now() + (data.expires_in - 60) * 1000).toISOString();
    await supabase
      .from("google_calendar_connections")
      .update({ access_token: data.access_token, token_expires_at: expiresAt })
      .eq("id", conn.id);
    return data.access_token;
  } catch { return null; }
}

// ── Parse custom fields from description ────────────────────────────────────
function parseDescriptionField(description: string, fieldNames: string[]): string | null {
  const lines = description.split(/\n|<br\s*\/?>|&#10;/i);
  for (const line of lines) {
    const lower = line.toLowerCase().trim();
    for (const name of fieldNames) {
      if (lower.startsWith(name + ":") || lower.startsWith(name + " :")) {
        return line.substring(line.indexOf(":") + 1).replace(/<[^>]*>/g, "").trim() || null;
      }
    }
  }
  return null;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
