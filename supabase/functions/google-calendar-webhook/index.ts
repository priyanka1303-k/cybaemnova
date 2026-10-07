/**
 * google-calendar-webhook
 * Receives Google Calendar push notifications (resource changed).
 * Parses ALL fields from your Google Appointment Scheduling form:
 *   - First name / Surname
 *   - Email address
 *   - Phone number
 *   - City Or Location
 *   - Company Name
 *   - Services Required
 *   - Share your business/industry related insights
 *
 * Creates/updates Meeting records and auto-creates CRM Leads.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, " +
    "x-goog-channel-id, x-goog-resource-state, x-goog-resource-id, " +
    "x-goog-message-number, x-goog-channel-expiration, x-goog-channel-token",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req) => {
  // ── CORS preflight ────────────────────────────────────────────────────────
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase    = createClient(supabaseUrl, serviceKey);

  try {
    const resourceState = req.headers.get("X-Goog-Resource-State") || "";
    const channelId     = req.headers.get("X-Goog-Channel-ID") || "";

    console.log(`[gc-webhook] state=${resourceState} channel=${channelId}`);

    // "sync" = Google's initial handshake, just acknowledge
    if (resourceState === "sync") {
      return new Response("OK", { status: 200, headers: corsHeaders });
    }

    // tenant_id is embedded in the webhook URL we registered
    const url      = new URL(req.url);
    const tenantId = url.searchParams.get("tenant_id");
    if (!tenantId) {
      console.error("[gc-webhook] Missing tenant_id in webhook URL");
      return new Response("Missing tenant_id", { status: 400, headers: corsHeaders });
    }

    // ── Fetch stored connection ──────────────────────────────────────────────
    const { data: conn, error: connErr } = await supabase
      .from("google_calendar_connections")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("status", "connected")
      .maybeSingle();

    if (connErr || !conn) {
      console.error("[gc-webhook] No active connection for tenant:", tenantId);
      return new Response("No active connection", { status: 200, headers: corsHeaders });
    }

    // ── Refresh token if expired ─────────────────────────────────────────────
    let accessToken = conn.access_token;
    if (conn.token_expires_at && new Date(conn.token_expires_at) <= new Date()) {
      accessToken = await refreshAccessToken(conn, supabase);
      if (!accessToken) {
        await supabase
          .from("google_calendar_connections")
          .update({ status: "error" })
          .eq("id", conn.id);
        return new Response("Token refresh failed", { status: 200, headers: corsHeaders });
      }
    }

    // ── Fetch recently changed events (last 90 seconds) ──────────────────────
    const since    = new Date(Date.now() - 90_000).toISOString();
    const calId    = encodeURIComponent(conn.calendar_id || "primary");
    const eventsRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${calId}/events?` +
        new URLSearchParams({
          updatedMin:   since,
          singleEvents: "true",
          maxResults:   "50",
          orderBy:      "updated",
          showDeleted:  "true",
        }),
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!eventsRes.ok) {
      console.error("[gc-webhook] events fetch failed:", await eventsRes.text());
      return new Response("Events fetch failed", { status: 200, headers: corsHeaders });
    }

    const eventsData = await eventsRes.json();
    const events: any[] = eventsData.items || [];
    console.log(`[gc-webhook] Processing ${events.length} events`);

    for (const event of events) {
      await processCalendarEvent(event, tenantId, conn, supabase);
    }

    await supabase
      .from("google_calendar_connections")
      .update({ last_sync_at: new Date().toISOString() })
      .eq("id", conn.id);

    return new Response("OK", { status: 200, headers: corsHeaders });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    console.error("[gc-webhook] Error:", msg);
    return new Response("Internal error", { status: 200, headers: corsHeaders });
  }
});

// ── Process a single calendar event ─────────────────────────────────────────
async function processCalendarEvent(
  event:    any,
  tenantId: string,
  conn:     any,
  supabase: any
) {
  const googleEventId = event.id;
  const status        = event.status; // confirmed | tentative | cancelled

  // ── Handle cancellation ──────────────────────────────────────────────────
  if (status === "cancelled") {
    const { data: existing } = await supabase
      .from("meetings")
      .select("id, lead_id")
      .eq("google_event_id", googleEventId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("meetings")
        .update({ google_status: "cancelled" })
        .eq("id", existing.id);

      if (existing.lead_id) {
        await supabase
          .from("leads")
          .update({ call_status: "lost", remarks: "Google Calendar appointment cancelled by customer." })
          .eq("id", existing.lead_id);
      }
      console.log(`[gc-webhook] Cancelled meeting ${existing.id}`);
    }
    return;
  }

  // ── Extract all booking form fields ──────────────────────────────────────
  const info      = extractBookingInfo(event, conn.google_email);
  const startTime = parseEventTime(event.start);
  const endTime   = parseEventTime(event.end);

  const meetLink = event.conferenceData?.entryPoints?.find(
    (ep: any) => ep.entryPointType === "video"
  )?.uri || null;

  const attendeeEmails = (event.attendees || [])
    .filter((a: any) => a.email && a.email !== conn.google_email)
    .map((a: any) => a.email);

  // ── Check for existing meeting (for reschedule handling) ─────────────────
  const { data: existing } = await supabase
    .from("meetings")
    .select("id, lead_id")
    .eq("google_event_id", googleEventId)
    .maybeSingle();

  const meetingPayload = {
    title:               event.summary || "Google Appointment",
    description:         event.description || null,
    meeting_type:        meetLink ? "video" : "in-person",
    start_time:          startTime,
    end_time:            endTime,
    location:            event.location || meetLink || null,
    participants:        attendeeEmails,
    // Google fields
    google_event_id:     googleEventId,
    google_meet_link:    meetLink,
    google_html_link:    event.htmlLink || null,
    google_status:       status,
    booking_source:      "Google Calendar",
    // Form fields from your appointment schedule
    attendee_first_name: info.firstName,
    attendee_last_name:  info.lastName,
    attendee_name:       info.fullName,
    attendee_email:      info.email,
    phone:               info.phone,
    city_location:       info.cityLocation,
    company_name:        info.companyName,
    solutions_required:  info.servicesRequired,
    business_insights:   info.businessInsights,
    tenant_id:           tenantId,
  };

  let meetingId: string | null = existing?.id || null;

  if (existing) {
    await supabase.from("meetings").update(meetingPayload).eq("id", existing.id);
    console.log(`[gc-webhook] Updated meeting: ${existing.id}`);
  } else {
    const { data: newMeeting, error: mErr } = await supabase
      .from("meetings")
      .insert({ ...meetingPayload, created_by: conn.connected_by })
      .select()
      .single();

    if (mErr) {
      console.error("[gc-webhook] Meeting insert error:", mErr);
      return;
    }
    meetingId = newMeeting.id;
    console.log(`[gc-webhook] Created meeting: ${meetingId}`);
  }

  // ── Create CRM Lead for new bookings ────────────────────────────────────
  if (!existing && info.email) {
    await createCrmLead(info, meetingId, googleEventId, startTime, meetLink, tenantId, conn, supabase);
  }
}

// ── Extract all booking form fields from event ───────────────────────────────
// Google Appointment Scheduling places the customer's form answers in
// event.description as plain-text lines like:
//   Phone number: +91 98765 43210
//   City Or Location: Mumbai
//   Company Name: Acme Corp
//   Services Required: Cloud Migration
//   Share your business/industry related insights: We are scaling...
//
// The attendee display name may contain "First name + Surname".
function extractBookingInfo(event: any, organizerEmail: string) {
  const attendees: any[] = event.attendees || [];
  const customerAttendee = attendees.find(
    (a: any) => a.email !== organizerEmail && !a.organizer && !a.resource
  ) || attendees[0] || {};

  const email    = customerAttendee.email || "";
  const dispName = customerAttendee.displayName || "";

  // Split display name into first / last
  const parts     = dispName.trim().split(/\s+/).filter(Boolean);
  const firstName = parts[0]          || parseDescriptionField(event.description || "", ["first name", "firstname"]) || "";
  const lastName  = parts.slice(1).join(" ") || parseDescriptionField(event.description || "", ["surname", "last name", "lastname"]) || "";
  const fullName  = dispName.trim()   || `${firstName} ${lastName}`.trim() || email.split("@")[0] || "Unknown";

  const desc = event.description || "";

  // Match your EXACT Google form field labels:
  const phone           = parseDescriptionField(desc, ["phone number", "phone", "mobile", "contact number"]);
  const cityLocation    = parseDescriptionField(desc, ["city or location", "city/location", "city", "location"]);
  const companyName     = parseDescriptionField(desc, ["company name", "company", "organisation", "organization"]);
  const servicesRequired = parseDescriptionField(desc, ["services required", "service required", "solutions required", "solutions", "services"]);
  const businessInsights = parseDescriptionField(desc, [
    "share your business/industry related insights",
    "business/industry related insights",
    "business insights",
    "industry insights",
    "insights",
  ]);

  return {
    firstName,
    lastName,
    fullName,
    email,
    phone,
    cityLocation,
    companyName,
    servicesRequired,
    businessInsights,
    attendeeEmails: attendees
      .filter((a: any) => a.email && a.email !== organizerEmail)
      .map((a: any) => a.email),
  };
}

// ── Parse a labelled field from description text ─────────────────────────────
// Handles: "Phone number: +91 98765 43210" or "Phone number : +91 98765 43210"
// Also handles HTML <br> line breaks Google sometimes inserts
function parseDescriptionField(description: string, fieldNames: string[]): string | null {
  // Strip HTML tags first (Google may embed <html> in description)
  const plain = description.replace(/<[^>]*>/g, "\n");
  const lines = plain.split(/\n|\r\n?/);

  for (const line of lines) {
    const stripped = line.trim();
    const lower    = stripped.toLowerCase();
    for (const name of fieldNames) {
      // Check "fieldname:" or "fieldname :" at start of line
      if (lower.startsWith(name + ":") || lower.startsWith(name + " :")) {
        const colonIdx = stripped.indexOf(":");
        const value    = stripped.substring(colonIdx + 1).trim();
        return value || null;
      }
    }
  }
  return null;
}

// ── Parse event time (handles dateTime and all-day date) ────────────────────
function parseEventTime(timeObj: any): string {
  if (!timeObj) return new Date().toISOString();
  if (timeObj.dateTime) return new Date(timeObj.dateTime).toISOString();
  if (timeObj.date)     return new Date(timeObj.date + "T00:00:00").toISOString();
  return new Date().toISOString();
}

// ── Create CRM Lead from booking info ───────────────────────────────────────
async function createCrmLead(
  info:         any,
  meetingId:    string | null,
  googleEventId: string,
  startTime:    string,
  meetLink:     string | null,
  tenantId:     string,
  conn:         any,
  supabase:     any
) {
  try {
    // Duplicate guard via Event ID in remarks
    const { data: existingLead } = await supabase
      .from("leads")
      .select("id")
      .eq("tenant_id", tenantId)
      .ilike("remarks", `%${googleEventId}%`)
      .maybeSingle();

    if (existingLead) {
      if (meetingId) {
        await supabase.from("meetings").update({ lead_id: existingLead.id }).eq("id", meetingId);
      }
      return;
    }

    const apptDate = new Date(startTime).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

    const remarks = [
      `📅 Google Calendar Appointment Booking`,
      `Event ID: ${googleEventId}`,
      `Appointment: ${apptDate}`,
      info.phone            ? `Phone: ${info.phone}`                     : null,
      info.cityLocation     ? `City/Location: ${info.cityLocation}`      : null,
      info.companyName      ? `Company: ${info.companyName}`             : null,
      info.servicesRequired ? `Services Required: ${info.servicesRequired}` : null,
      info.businessInsights ? `Business Insights: ${info.businessInsights}` : null,
      meetLink              ? `Meet Link: ${meetLink}`                   : null,
    ].filter(Boolean).join("\n");

    // Use company name as business_name if available, else customer name
    const businessName = info.companyName || info.fullName || info.email;

    const { data: newLead, error: lErr } = await supabase
      .from("leads")
      .insert({
        business_name:      businessName,
        contact_person:     info.fullName  || info.email,
        mobile:             info.phone     || "0000000000",
        email:              info.email     || null,
        city:               info.cityLocation || null,
        call_status:        "new",
        lead_source:        "google_calendar",
        lead_priority:      "high",
        booking_source:     "Google Calendar",
        remarks:            remarks,
        assigned_to:        conn.connected_by || null,
        created_by_user_id: conn.connected_by || null,
        source_created_by:  conn.connected_by || null,
        tenant_id:          tenantId,
        is_archived:        false,
      })
      .select()
      .single();

    if (lErr) {
      console.error("[gc-webhook] Lead creation error:", lErr);
      return;
    }

    console.log(`[gc-webhook] Created Lead ${newLead.id} for: ${info.email}`);

    // Link meeting → lead
    if (meetingId) {
      await supabase.from("meetings").update({ lead_id: newLead.id }).eq("id", meetingId);
    }

    // Fire new-lead notification (fire-and-forget)
    supabase.functions.invoke("notify-new-lead", {
      body: { lead_id: newLead.id, business_name: newLead.business_name, tenant_id: tenantId },
    }).catch((e: any) => console.warn("[gc-webhook] notify error:", e));

  } catch (e) {
    console.error("[gc-webhook] createCrmLead exception:", e);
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
  if (!conn.refresh_token || !clientId || !clientSecret) return null;

  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id:     clientId,
        client_secret: clientSecret,
        refresh_token: conn.refresh_token,
        grant_type:    "refresh_token",
      }),
    });
    if (!res.ok) return null;
    const data       = await res.json() as { access_token: string; expires_in: number };
    const expiresAt  = new Date(Date.now() + (data.expires_in - 60) * 1000).toISOString();
    await supabase
      .from("google_calendar_connections")
      .update({ access_token: data.access_token, token_expires_at: expiresAt })
      .eq("id", conn.id);
    return data.access_token;
  } catch { return null; }
}
