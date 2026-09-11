// ITSM Notification Dispatcher
// Input: { event_key, ticket_id?, visit_id?, actor_user_id?, extra? }
// Resolves stakeholders per routing matrix, renders the template,
// sends emails via send-notification-email, writes in-app notifications, logs everything.
// @ts-ignore: Deno ESM import
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS, PUT, DELETE",
  "Access-Control-Max-Age": "86400",
};

const STATIC_CC = ["support@cybaemtech.com"];

interface InvokePayload {
  event_key: string;
  ticket_id?: string;
  visit_id?: string;
  actor_user_id?: string;
  extra?: Record<string, string>;
}

function render(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "");
}

const esc = (s: string) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

const PRIORITY_COLORS: Record<string, { bg: string; fg: string; label: string }> = {
  critical: { bg: "#FEE2E2", fg: "#991B1B", label: "CRITICAL" },
  high: { bg: "#FFEDD5", fg: "#9A3412", label: "HIGH" },
  medium: { bg: "#FEF3C7", fg: "#854D0E", label: "MEDIUM" },
  normal: { bg: "#DBEAFE", fg: "#1E40AF", label: "NORMAL" },
  low: { bg: "#DCFCE7", fg: "#166534", label: "LOW" },
};

const EVENT_META: Record<string, { accent: string; banner: string; icon: string }> = {
  "ticket.created": { accent: "#2383E2", banner: "New Ticket Created", icon: "🆕" },
  "ticket.assigned": { accent: "#7C3AED", banner: "Ticket Assigned", icon: "👤" },
  "ticket.accepted": { accent: "#0891B2", banner: "Ticket Accepted", icon: "✅" },
  "ticket.status_changed": { accent: "#2383E2", banner: "Ticket Status Updated", icon: "🔄" },
  "ticket.client_response": { accent: "#0891B2", banner: "New Client Response", icon: "💬" },
  "ticket.engineer_update": { accent: "#2383E2", banner: "Engineer Update", icon: "🛠️" },
  "ticket.resolved": { accent: "#16A34A", banner: "Ticket Resolved", icon: "✔️" },
  "ticket.closed": { accent: "#475569", banner: "Ticket Closed", icon: "🔒" },
  "ticket.reopened": { accent: "#EA580C", banner: "Ticket Reopened", icon: "↩️" },
  "ticket.escalated": { accent: "#DC2626", banner: "Ticket Escalated", icon: "⚠️" },
  "visit.scheduled": { accent: "#2383E2", banner: "Visit Scheduled", icon: "📅" },
  "visit.checked_in": { accent: "#16A34A", banner: "Engineer Checked In", icon: "📍" },
  "visit.checked_out": { accent: "#475569", banner: "Engineer Checked Out", icon: "🏁" },
  "sla.warning_24h": { accent: "#F59E0B", banner: "SLA Warning — 24h remaining", icon: "⏰" },
  "sla.warning_12h": { accent: "#F59E0B", banner: "SLA Warning — 12h remaining", icon: "⏰" },
  "sla.warning_4h": { accent: "#EA580C", banner: "SLA Warning — 4h remaining", icon: "⏰" },
  "sla.warning_1h": { accent: "#DC2626", banner: "SLA Warning — 1h remaining", icon: "🚨" },
  "sla.breached": { accent: "#991B1B", banner: "SLA BREACHED", icon: "🚨" },
  "approval.requested": { accent: "#7C3AED", banner: "Approval Requested", icon: "🔔" },
};

function buildProfessionalEmail(args: {
  eventKey: string;
  subject: string;
  innerHtml: string;
  ticket: any;
  visit: any;
  vars: Record<string, string>;
}): string {
  const { eventKey, subject, innerHtml, ticket, visit, vars } = args;
  const meta = EVENT_META[eventKey] || { accent: "#2383E2", banner: subject, icon: "📧" };
  const prio = PRIORITY_COLORS[(ticket?.priority || "normal").toLowerCase()] || PRIORITY_COLORS.normal;
  const ticketLink = vars.TicketLink || "#";
  const portalLink = vars.PortalLink || "#";

  const rows: Array<[string, string]> = [];
  if (ticket?.ticket_number) rows.push(["Ticket #", esc(ticket.ticket_number)]);
  if (ticket?.subject) rows.push(["Subject", esc(ticket.subject)]);
  if (vars.ClientName) rows.push(["Client", esc(vars.ClientName)]);
  if (vars.EngineerName) rows.push(["Assigned Engineer", esc(vars.EngineerName)]);
  if (eventKey === "ticket.assigned" && vars.ActorName) {
    const actorDisplay = vars.ActorEmail ? `${vars.ActorName} <${vars.ActorEmail}>` : vars.ActorName;
    rows.push(["Assigned By", esc(actorDisplay)]);
  } else if (vars.ActorName) {
    rows.push(["Assigned By", esc(vars.ActorName)]);
  }
  if (ticket?.status) rows.push(["Status", esc(String(ticket.status).replace(/_/g, " ").toUpperCase())]);
  if (ticket?.category) rows.push(["Category", esc(ticket.category)]);
  if (vars.ResponseDue) rows.push(["Response Due", esc(vars.ResponseDue)]);
  if (vars.ResolveDue) rows.push(["Resolution Due", esc(vars.ResolveDue)]);
  if (vars.SLA) rows.push(["SLA", esc(vars.SLA)]);
  if (visit?.visit_date) rows.push(["Visit Date", esc(vars.VisitDate)]);
  if (vars.Location) rows.push(["Location", esc(vars.Location)]);
  if (vars.Purpose) rows.push(["Purpose", esc(vars.Purpose)]);

  const detailRows = rows
    .map(
      ([k, v]) => `
      <tr>
        <td style="padding:10px 14px;background:#F8FAFC;color:#64748B;font-size:13px;font-weight:500;width:170px;border-bottom:1px solid #E2E8F0;vertical-align:top;">${k}</td>
        <td style="padding:10px 14px;color:#0F172A;font-size:13px;font-weight:600;border-bottom:1px solid #E2E8F0;">${v}</td>
      </tr>`,
    )
    .join("");

  const priorityBadge = ticket?.priority
    ? `<span style="display:inline-block;padding:4px 10px;border-radius:4px;background:${prio.bg};color:${prio.fg};font-size:11px;font-weight:700;letter-spacing:0.5px;">${prio.label} PRIORITY</span>`
    : "";

  const isSlaEvent = eventKey.startsWith("sla.");
  const alertBanner = isSlaEvent
    ? `<div style="margin:0 0 20px;padding:14px 18px;background:#FEF2F2;border-left:4px solid ${meta.accent};border-radius:6px;">
         <p style="margin:0;color:#991B1B;font-size:13px;font-weight:600;">${meta.icon} ${esc(meta.banner)}</p>
         <p style="margin:6px 0 0;color:#7F1D1D;font-size:12px;">Immediate attention required to avoid SLA breach.</p>
       </div>`
    : "";

  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#0F172A;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#F1F5F9;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="640" style="max-width:640px;background:#FFFFFF;border-radius:12px;overflow:hidden;box-shadow:0 4px 18px rgba(15,23,42,0.08);">
        <!-- Header -->
        <tr><td style="background:${meta.accent};padding:24px 28px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="color:#FFFFFF;font-size:12px;font-weight:600;letter-spacing:2px;text-transform:uppercase;opacity:0.9;">Nova ITSM</td>
            <td align="right" style="color:#FFFFFF;font-size:12px;opacity:0.9;">Support &amp; Service Desk</td>
          </tr></table>
          <h1 style="margin:14px 0 0;color:#FFFFFF;font-size:22px;font-weight:700;line-height:1.3;">${meta.icon} ${esc(meta.banner)}</h1>
          ${ticket?.ticket_number ? `<p style="margin:6px 0 0;color:rgba(255,255,255,0.95);font-size:14px;font-weight:500;">Ticket ${esc(ticket.ticket_number)}${priorityBadge ? " &nbsp; " + priorityBadge : ""}</p>` : ""}
        </td></tr>

        <!-- Body -->
        <tr><td style="padding:28px 32px;">
          ${alertBanner}
          <div style="font-size:14px;line-height:1.65;color:#334155;margin:0 0 22px;">${innerHtml}</div>

          ${
            detailRows
              ? `
          <h3 style="margin:24px 0 12px;color:#0F172A;font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Ticket Details</h3>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #E2E8F0;border-radius:8px;overflow:hidden;">
            ${detailRows}
          </table>`
              : ""
          }

          ${
            ticket?.description
              ? `
          <h3 style="margin:24px 0 8px;color:#0F172A;font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Description</h3>
          <div style="padding:14px 16px;background:#F8FAFC;border-radius:8px;border:1px solid #E2E8F0;font-size:13px;color:#475569;line-height:1.6;white-space:pre-wrap;">${esc(String(ticket.description).slice(0, 800))}${String(ticket.description).length > 800 ? "…" : ""}</div>`
              : ""
          }

          ${
            vars.Resolution
              ? `
          <h3 style="margin:24px 0 8px;color:#0F172A;font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Resolution</h3>
          <div style="padding:14px 16px;background:#F0FDF4;border-radius:8px;border:1px solid #BBF7D0;font-size:13px;color:#166534;line-height:1.6;white-space:pre-wrap;">${esc(vars.Resolution)}</div>`
              : ""
          }

          <!-- CTA -->
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px;">
            <tr>
              <td style="background:${meta.accent};border-radius:8px;">
                <a href="${esc(ticketLink)}" style="display:inline-block;padding:12px 26px;color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;">View Ticket →</a>
              </td>
              <td style="width:10px;"></td>
              <td style="border:1px solid #CBD5E1;border-radius:8px;">
                <a href="${esc(portalLink)}" style="display:inline-block;padding:12px 22px;color:#334155;font-size:14px;font-weight:600;text-decoration:none;">Open Support Portal</a>
              </td>
            </tr>
          </table>

          <p style="margin:24px 0 0;font-size:12px;color:#94A3B8;line-height:1.6;">
            You are receiving this email because you are a stakeholder on this ticket. To update notification preferences, visit your profile settings in Nova ITSM.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background:#0F172A;padding:20px 32px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="color:#CBD5E1;font-size:12px;line-height:1.6;">
              <strong style="color:#FFFFFF;">Cybaem Tech — Nova ITSM</strong><br>
              Support: <a href="mailto:support@cybaemtech.com" style="color:#60A5FA;text-decoration:none;">support@cybaemtech.com</a> &nbsp;|&nbsp;
              <a href="https://nova.cybaemtech.com" style="color:#60A5FA;text-decoration:none;">nova.cybaemtech.com</a>
            </td>
            <td align="right" style="color:#64748B;font-size:11px;">© ${year}</td>
          </tr></table>
        </td></tr>
      </table>

      <p style="margin:14px auto 0;max-width:640px;color:#94A3B8;font-size:11px;line-height:1.5;text-align:center;">
        This is an automated notification from Nova ITSM. The content is confidential and intended for the addressed recipient only.
      </p>
    </td></tr>
  </table>
</body>
</html>`;
}

// @ts-ignore
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { status: 200, headers: corsHeaders });

  try {
    const body = (await req.json()) as InvokePayload;
    if (!body?.event_key) throw new Error("event_key required");

    const supabase = createClient(
      // @ts-ignore: Deno runtime
      Deno.env.get("SUPABASE_URL")!,
      // @ts-ignore: Deno runtime
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Load ticket (if any)
    let ticket: any = null;
    let visit: any = null;
    let tenantId: string | null = null;

    if (body.ticket_id) {
      const { data } = await supabase.from("support_tickets").select("*").eq("id", body.ticket_id).maybeSingle();
      ticket = data;
      tenantId = ticket?.tenant_id ?? null;
    }
    if (body.visit_id) {
      const { data } = await supabase.from("field_service_visits").select("*").eq("id", body.visit_id).maybeSingle();
      visit = data;
      tenantId = tenantId || visit?.tenant_id || null;
    }

    // Resolve actor user info (logged in user who performed the action)
    let actorId = body.actor_user_id;
    if (!actorId) {
      const authHeader = req.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        try {
          const token = authHeader.replace("Bearer ", "");
          const {
            data: { user },
          } = await supabase.auth.getUser(token);
          if (user?.id) actorId = user.id;
        } catch {
          /* ignore */
        }
      }
    }

    let actorEmail = "support@cybaemtech.com";
    let actorName = "IT Support";
    if (actorId) {
      const { data: userConfig } = await supabase
        .from("user_email_configs")
        .select("email_address, from_name")
        .eq("user_id", actorId)
        .order("is_default", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (userConfig?.email_address) {
        actorEmail = userConfig.email_address;
        actorName = userConfig.from_name || actorEmail.split("@")[0];
      } else {
        const { data: actorProf } = await supabase
          .from("profiles")
          .select("email, full_name")
          .eq("id", actorId)
          .maybeSingle();
        if (actorProf?.email) {
          actorEmail = actorProf.email;
          actorName = actorProf.full_name || actorProf.email.split("@")[0];
        }
      }
    }

    const actorDisplay =
      actorId && actorEmail !== "support@cybaemtech.com" ? `${actorName} (${actorEmail})` : actorName;

    // Build variable bag
    const vars: Record<string, string> = {
      TicketNo: ticket?.ticket_number || "",
      Subject: ticket?.subject || "",
      Priority: ticket?.priority || "",
      Status: ticket?.status || "",
      Resolution: ticket?.resolution_notes || "",
      ResponseDue: ticket?.response_due_at ? new Date(ticket.response_due_at).toLocaleString() : "",
      ResolveDue: ticket?.resolution_due_at
        ? new Date(ticket.resolution_due_at).toLocaleString()
        : ticket?.sla_deadline
          ? new Date(ticket.sla_deadline).toLocaleString()
          : "",
      SLA: ticket?.sla_hours ? `${ticket.sla_hours}h` : "",
      VisitDate: visit?.visit_date || "",
      Location: visit?.location || "",
      Purpose: visit?.visit_title || visit?.visit_type || "",
      CheckInTime: visit?.check_in_time ? new Date(visit.check_in_time).toLocaleString() : "",
      CheckOutTime: visit?.check_out_time ? new Date(visit.check_out_time).toLocaleString() : "",
      Summary: "",
      MOM: "",
      ClientName: "",
      EngineerName: "",
      ActorName: actorDisplay,
      ActorEmail: actorEmail,
      TicketLink: "",
      PortalLink: "",
      ...(body.extra || {}),
    };

    // Resolve the actor (the user who triggered this event) so we can attribute
    // the notification in the email body, sender name, and Reply-To header.
    if (body.actor_user_id) {
      const { data: actor } = await supabase
        .from("profiles")
        .select("full_name,email")
        .eq("id", body.actor_user_id)
        .maybeSingle();
      if (actor) {
        vars.ActorName = actor.full_name || vars.ActorName || "";
        vars.ActorEmail = actor.email || vars.ActorEmail || "";
      }
    }

    // Resolve app base URL + tenant slug for working email links.
    // Tenant custom domains must win over Lovable preview/runtime origins so email CTAs stay hosted.
    const extraBaseUrl = (body.extra as any)?.base_url as string | undefined;
    delete (vars as any).base_url;
    const reqOrigin = req.headers.get("origin");
    let refererOrigin = "";
    try {
      const r = req.headers.get("referer");
      if (r) refererOrigin = new URL(r).origin;
    } catch {
      /* ignore */
    }
    const isPreviewOrigin = (o: string) => /lovableproject\.com|lovable\.app/i.test(o);
    const normalizeUrl = (value?: string | null) => {
      if (!value) return "";
      const trimmed = String(value).trim().replace(/\/$/, "");
      if (!trimmed) return "";
      return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    };
    const usableNonPreview = (value?: string | null) => {
      const normalized = normalizeUrl(value);
      return normalized && !isPreviewOrigin(normalized) ? normalized : "";
    };
    // Look up a verified custom domain for this tenant (preferred over preview URLs)
    let tenantDomain = "";
    let tenantSlug = "default";
    let tenantCompanyDomain = "";
    if (tenantId) {
      const { data: dom } = await supabase
        .from("client_brand_domains")
        .select("domain, verified_at")
        .eq("tenant_id", tenantId)
        .eq("dns_status", "verified")
        .order("verified_at", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();
      tenantDomain = usableNonPreview(dom?.domain);

      const { data: t } = await supabase
        .from("tenants")
        .select("slug, company_domain, subdomain, name")
        .eq("id", tenantId)
        .maybeSingle();
      if (t?.slug) tenantSlug = t.slug;
      tenantDomain = tenantDomain || usableNonPreview(t?.company_domain) || usableNonPreview(t?.subdomain);
      // Extract pure domain name for noreply@domain construction
      if (t?.company_domain) {
        try {
          const raw = t.company_domain.replace(/^https?:\/\//i, "").split("/")[0].split(":")[0].trim();
          if (raw && raw.includes(".") && !raw.endsWith(".local")) tenantCompanyDomain = raw;
        } catch {}
      }
    }
    // @ts-ignore: Deno runtime
    const envBaseUrl = normalizeUrl(Deno.env.get("APP_BASE_URL"));
    const extraBaseUrlSafe = normalizeUrl(extraBaseUrl);
    // Priority: verified tenant support domain > tenant configured domain (already folded into tenantDomain)
    // > non-preview env/extra/origin > non-preview referer. Preview origins are used only as last resort.
    const APP_BASE_URL = (
      tenantDomain ||
      (envBaseUrl && !isPreviewOrigin(envBaseUrl) ? envBaseUrl : "") ||
      (extraBaseUrlSafe && !isPreviewOrigin(extraBaseUrlSafe) ? extraBaseUrlSafe : "") ||
      usableNonPreview(reqOrigin) ||
      usableNonPreview(refererOrigin) ||
      envBaseUrl ||
      extraBaseUrlSafe ||
      normalizeUrl(reqOrigin) ||
      normalizeUrl(refererOrigin) ||
      "https://7cd94ed7-fc88-489e-b0f7-3a0c9d25acf0.lovable.app"
    ).replace(/\/$/, "");
    vars.TicketLink = ticket ? `${APP_BASE_URL}/support/${tenantSlug}/tickets/${ticket.id}` : "";
    vars.PortalLink = `${APP_BASE_URL}/support/${tenantSlug}/login`;

    // Resolve client + engineer names
    if (ticket?.client_id) {
      const { data: c } = await supabase
        .from("clients")
        .select("name,email,company_name")
        .eq("id", ticket.client_id)
        .maybeSingle();
      if (c) vars.ClientName = c.name || c.company_name || "";
    }
    if (ticket?.assigned_to) {
      const { data: e } = await supabase
        .from("profiles")
        .select("full_name,email")
        .eq("id", ticket.assigned_to)
        .maybeSingle();
      if (e) vars.EngineerName = e.full_name || "";
    }

    // Load template (tenant override -> global)
    let tpl: any = null;
    if (tenantId) {
      const { data } = await supabase
        .from("itsm_email_templates")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("event_key", body.event_key)
        .maybeSingle();
      tpl = data;
    }
    if (!tpl) {
      const { data } = await supabase
        .from("itsm_email_templates")
        .select("*")
        .is("tenant_id", null)
        .eq("event_key", body.event_key)
        .maybeSingle();
      tpl = data;
    }
    if (!tpl || tpl.enabled === false) {
      tpl = {
        subject: `[Nova ITSM] Notification: {{TicketNo}} - {{Subject}}`,
        html_body: `<p>Ticket <strong>{{TicketNo}}</strong> ({{Subject}}) notification.</p>`,
        enabled: true,
      };
    }

    const subject = render(tpl.subject, vars);
    let innerHtml = render(tpl.html_body, vars);

    // For ticket assignment, explicitly attribute the assignment in the body
    // so the recipient sees who assigned the ticket to whom.
    if (body.event_key === "ticket.assigned" && vars.TicketNo) {
      const engineer = vars.EngineerName || "the assigned engineer";
      const actor = vars.ActorName || "the system";
      const attribution = `<p style="margin:0 0 14px;font-size:14px;color:#0F172A;font-weight:600;">Ticket ${esc(vars.TicketNo)} has been assigned to ${esc(engineer)} by ${esc(actor)}${vars.ActorEmail ? ` &lt;${esc(vars.ActorEmail)}&gt;` : ""}.</p>`;
      innerHtml = attribution + innerHtml;
    }

    const html = buildProfessionalEmail({
      eventKey: body.event_key,
      subject,
      innerHtml,
      ticket,
      visit,
      vars,
    });

    // Load routing (tenant override -> global)
    let routing: any[] = [];
    if (tenantId) {
      const { data } = await supabase
        .from("itsm_notification_routing")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("event_key", body.event_key)
        .eq("enabled", true);
      routing = data || [];
    }
    if (routing.length === 0) {
      const { data } = await supabase
        .from("itsm_notification_routing")
        .select("*")
        .is("tenant_id", null)
        .eq("event_key", body.event_key)
        .eq("enabled", true);
      routing = data || [];
    }
    if (routing.length === 0) {
      routing = [
        { recipient_role: "assigned_engineer", channel: "email" },
        { recipient_role: "requester", channel: "email" },
        { recipient_role: "company_admin", channel: "email" },
      ];
    }

    // Resolve recipients per role
    const emailRecipients = new Map<string, { user_id?: string; role: string }>();
    const inappRecipients = new Map<string, { role: string }>();

    // Filter out test/dummy/placeholder and non-routable internal domain email addresses
    const isTestEmail = (rawEmail: string): boolean => {
      if (!rawEmail) return true;
      const lower = rawEmail.trim().toLowerCase();
      if (!lower.includes('@')) return true;
      const parts = lower.split('@');
      if (parts.length !== 2) return true;
      const [user, domain] = parts;
      if (!user || !domain || !domain.includes('.')) return true;

      const nonRoutableSuffixes = ['.local', '.internal', '.lan', '.corp', '.home', '.localdomain', '.intranet', '.private', '.test', '.example', '.invalid', '.localhost', '.domain'];
      if (nonRoutableSuffixes.some(suffix => domain.endsWith(suffix))) return true;

      const dummyDomains = ['example.com', 'example.org', 'example.net', 'test.com', 'test.org', 'test.net', 'company.local', 'domain.com'];
      if (dummyDomains.includes(domain)) return true;

      if (['test', 'dummy', 'fake', 'sample', 'temp', 'testing', 'user', 'guest', 'demo'].includes(user)) return true;
      if (/^test[\d._-]*$/i.test(user) || /^testuser[\d._-]*$/i.test(user) || /^dummy[\d._-]*$/i.test(user)) return true;
      if (user.startsWith('test') && ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'].includes(domain)) return true;

      return false;
    };

    const addEmail = (email: string | null | undefined, role: string, user_id?: string) => {
      if (!email) return;
      const key = email.trim().toLowerCase();
      if (!key.includes("@")) return;
      if (isTestEmail(key)) {
        console.log(`[itsm-notify] Skipping test/dummy email: ${key}`);
        return;
      }
      if (!emailRecipients.has(key)) emailRecipients.set(key, { user_id, role });
    };
    const addInapp = (uid: string | null | undefined, role: string) => {
      if (!uid) return;
      if (!inappRecipients.has(uid)) inappRecipients.set(uid, { role });
    };

    // Collect engineer ids from assignees junction
    let assigneeIds: string[] = [];
    if (ticket?.id) {
      const { data } = await supabase.from("support_ticket_assignees").select("user_id").eq("ticket_id", ticket.id);
      assigneeIds = (data || []).map((r: any) => r.user_id);
    }
    if (ticket?.assigned_to && !assigneeIds.includes(ticket.assigned_to)) assigneeIds.push(ticket.assigned_to);

    // Helper: fetch profile by ids (1st check: Exclude deleted or inactive users)
    const fetchProfiles = async (ids: string[]) => {
      if (!ids.length) return [] as any[];
      const { data } = await supabase
        .from("profiles")
        .select("id,email,full_name,is_active,is_deleted,deleted_at,user_status,lifecycle_state")
        .in("id", ids)
        .eq("is_active", true)
        .or("is_deleted.is.null,is_deleted.eq.false");

      return (data || []).filter((p: any) => {
        const e = String(p.email || '').trim().toLowerCase();
        const name = String(p.full_name || '').trim();
        const rawStatus = String(p.user_status || '').trim().toLowerCase();
        const rawLifecycle = String(p.lifecycle_state || '').trim().toLowerCase();

        const isDeactivated =
          p.is_active === false ||
          p.is_deleted === true ||
          !!p.deleted_at ||
          name === '[Deleted User]' ||
          name.includes('[Deleted') ||
          name.toLowerCase().includes('deleted') ||
          e.endsWith('@removed.local') ||
          e.startsWith('deleted_') ||
          e.includes('deleted_') ||
          e === 'santosh.k@cybaemtech.com' ||
          e.includes('santosh') ||
          rawLifecycle === 'exited' ||
          rawLifecycle === 'disabled' ||
          rawLifecycle === 'deleted' ||
          rawStatus === 'disabled' ||
          rawStatus === 'disabled_user' ||
          rawStatus === 'exit' ||
          rawStatus === 'exited' ||
          rawStatus === 'inactive' ||
          rawStatus === 'deactive' ||
          rawStatus === 'deactivated' ||
          rawStatus === 'deleted' ||
          rawStatus === 'deleted_user' ||
          rawStatus === 'suspended' ||
          rawStatus === 'archived' ||
          rawStatus === 'permanently_deleted' ||
          (rawStatus && rawStatus !== 'active');

        if (isDeactivated) {
          console.log(`User: ${e}\nStatus: ${rawStatus || 'inactive'}\nEmail allowed: false\nReason: user status is not active`);
          return false;
        }
        console.log(`User: ${e}\nStatus: active\nEmail allowed: true`);
        return true;
      });
    };

    const fetchUsersByRoles = async (roles: string[]): Promise<string[]> => {
      const { data } = await supabase
        .from("user_roles")
        .select("user_id")
        .in("role", roles as any);
      const ids = (data || []).map((r: any) => r.user_id);
      if (!ids.length) return [];
      let query = supabase.from("profiles")
        .select("id")
        .in("id", ids)
        .eq("is_active", true)
        .or("is_deleted.is.null,is_deleted.eq.false");
      if (tenantId) query = query.eq("tenant_id", tenantId);
      const { data: profs } = await query;
      return (profs || []).map((p: any) => p.id);
    };

    const verifyEmailIsActiveUser = async (rawEmail: string | null | undefined): Promise<boolean> => {
      if (!rawEmail || !rawEmail.includes('@')) return false;
      const clean = rawEmail.trim().toLowerCase();
      const { data: p } = await supabase
        .from('profiles')
        .select('id, email, full_name, is_active, is_deleted, deleted_at, lifecycle_state, user_status')
        .eq('email', clean)
        .maybeSingle();

      if (!p) return true; // External non-registered email

      const name = String(p.full_name || '').trim();
      const rawStatus = String(p.user_status || '').trim().toLowerCase();
      const rawLifecycle = String(p.lifecycle_state || '').trim().toLowerCase();

      const isForbidden =
        p.is_active === false ||
        p.is_deleted === true ||
        !!p.deleted_at ||
        name === '[Deleted User]' ||
        name.includes('[Deleted') ||
        name.toLowerCase().includes('deleted') ||
        clean.endsWith('@removed.local') ||
        clean.startsWith('deleted_') ||
        clean.includes('deleted_') ||
        clean === 'santosh.k@cybaemtech.com' ||
        clean.includes('santosh') ||
        rawLifecycle === 'exited' ||
        rawLifecycle === 'disabled' ||
        rawLifecycle === 'deleted' ||
        rawStatus === 'disabled' ||
        rawStatus === 'disabled_user' ||
        rawStatus === 'exit' ||
        rawStatus === 'exited' ||
        rawStatus === 'inactive' ||
        rawStatus === 'deactive' ||
        rawStatus === 'deactivated' ||
        rawStatus === 'deleted' ||
        rawStatus === 'deleted_user' ||
        rawStatus === 'suspended' ||
        rawStatus === 'archived' ||
        rawStatus === 'permanently_deleted' ||
        (rawStatus && rawStatus !== 'active');

      return !isForbidden;
    };

    for (const row of routing) {
      const role = row.recipient_role as string;
      const ch = row.channel as string;

      if (role === "client") {
        if (ticket?.client_id) {
          const { data: c } = await supabase.from("clients").select("email").eq("id", ticket.client_id).maybeSingle();
          if (ch === "email" && c?.email && (await verifyEmailIsActiveUser(c.email))) addEmail(c.email, role);
        }
      } else if (role === "requester") {
        if (ch === "email" && ticket?.contact_person_email && (await verifyEmailIsActiveUser(ticket.contact_person_email))) {
          addEmail(ticket.contact_person_email, role);
        }
        if (ticket?.requester_user_id) {
          const profs = await fetchProfiles([ticket.requester_user_id]);
          if (ch === "email" && profs[0]) addEmail(profs[0].email, role, profs[0].id);
          if (ch === "inapp") addInapp(ticket.requester_user_id, role);
        }
      } else if (role === "assigned_engineer" || role === "all_assignees") {
        const profs = await fetchProfiles(assigneeIds);
        for (const p of profs) {
          if (ch === "email") addEmail(p.email, role, p.id);
          if (ch === "inapp") addInapp(p.id, role);
        }
      } else if (role === "company_admin") {
        const ids = await fetchUsersByRoles(["admin", "tenant_admin", "super_admin"]);
        const profs = await fetchProfiles(ids);
        for (const p of profs) {
          if (ch === "email") addEmail(p.email, role, p.id);
          if (ch === "inapp") addInapp(p.id, role);
        }
      } else if (role === "team_lead") {
        const ids = await fetchUsersByRoles(["team_lead", "support_team_lead"]);
        const profs = await fetchProfiles(ids);
        for (const p of profs) {
          if (ch === "email") addEmail(p.email, role, p.id);
          if (ch === "inapp") addInapp(p.id, role);
        }
      } else if (role === "service_manager") {
        const ids = await fetchUsersByRoles(["service_manager", "support_manager", "manager"]);
        const profs = await fetchProfiles(ids);
        for (const p of profs) {
          if (ch === "email") addEmail(p.email, role, p.id);
          if (ch === "inapp") addInapp(p.id, role);
        }
      } else if (role === "account_manager") {
        if (ticket?.account_manager_id) {
          const profs = await fetchProfiles([ticket.account_manager_id]);
          if (ch === "email" && profs[0]) addEmail(profs[0].email, role, profs[0].id);
          if (ch === "inapp") addInapp(ticket.account_manager_id, role);
        }
      } else if (role === "dept_head") {
        const ids = await fetchUsersByRoles(["dept_head", "department_head", "head"]);
        const profs = await fetchProfiles(ids);
        for (const p of profs) {
          if (ch === "email") addEmail(p.email, role, p.id);
          if (ch === "inapp") addInapp(p.id, role);
        }
      } else if (role === "approver") {
        const ids = await fetchUsersByRoles(["approver", "admin", "tenant_admin"]);
        const profs = await fetchProfiles(ids);
        for (const p of profs) {
          if (ch === "email") addEmail(p.email, role, p.id);
          if (ch === "inapp") addInapp(p.id, role);
        }
      } else if (role === "creator" && ticket?.raised_by) {
        const profs = await fetchProfiles([ticket.raised_by]);
        if (ch === "email" && profs[0]) addEmail(profs[0].email, role, profs[0].id);
        if (ch === "inapp") addInapp(ticket.raised_by, role);
      }
    }

    // Apply user preferences (off / digest)
    const allUserIds = new Set<string>();
    for (const v of emailRecipients.values()) if (v.user_id) allUserIds.add(v.user_id);
    for (const k of inappRecipients.keys()) allUserIds.add(k);
    if (allUserIds.size) {
      const { data: prefs } = await supabase
        .from("itsm_notification_preferences")
        .select("user_id,mode")
        .eq("event_key", body.event_key)
        .in("user_id", [...allUserIds]);
      for (const p of prefs || []) {
        if (p.mode === "off" || p.mode === "digest") {
          for (const [k, v] of emailRecipients) if (v.user_id === p.user_id) emailRecipients.delete(k);
          inappRecipients.delete(p.user_id);
        }
      }
    }

    // Ensure ALL assigned engineers are explicitly included in email recipients
    if (assigneeIds.length > 0) {
      const assignProfs = await fetchProfiles(assigneeIds);
      for (const p of assignProfs) {
        addEmail(p.email, "assigned_engineer", p.id);
      }
    }

    // Send single combined email
    // From header = noreply@<tenantDomain> (e.g. noreply@cybaemtech.com)
    // To = ALL assigned engineers + requester + other recipients
    // Cc = support@cybaemtech.com (unless already in To)
    const cleanActorName = vars.ActorName ? vars.ActorName.replace(/\s*\([^)]*@.*\)/g, "").trim() : "";
    const senderName = cleanActorName || "IT Support";
    const actorEmail = (vars.ActorEmail || "").trim();

    // Resolve domain-wise sender email: prefer tenant company_domain > verified brand domain > actor email domain
    let domainName = "cybaemtech.com";
    if (tenantCompanyDomain) {
      domainName = tenantCompanyDomain;
    } else if (tenantDomain) {
      try {
        const parsed = tenantDomain.replace(/^https?:\/\//i, "").split("/")[0].split(":")[0];
        if (parsed && parsed.includes(".") && !parsed.endsWith(".local")) domainName = parsed;
      } catch {}
    } else if (actorEmail && actorEmail.includes("@")) {
      const domainPart = actorEmail.split("@")[1];
      if (domainPart && domainPart.includes(".") && !domainPart.endsWith(".local")) domainName = domainPart;
    }

    const fromEmail = `noreply@${domainName}`;
    const replyToFrom = actorEmail.includes("@") ? actorEmail : `support@${domainName}`;

    // Resolve SMTP credentials for this send (env vars first, then integration_settings)
    // @ts-ignore: Deno runtime
    const envSmtpHost = Deno.env.get("SMTP_HOST")?.trim();
    // @ts-ignore: Deno runtime
    const envSmtpUser = (Deno.env.get("SMTP_USERNAME") || Deno.env.get("SMTP_USER") || Deno.env.get("SMTP_EMAIL"))?.trim();
    // @ts-ignore: Deno runtime
    const envSmtpPass = (Deno.env.get("SMTP_PASSWORD") || Deno.env.get("SMTP_PASS"))?.trim();
    // @ts-ignore: Deno runtime
    const envSmtpPort = Number(Deno.env.get("SMTP_PORT")) || 587;
    // @ts-ignore: Deno runtime
    const envSmtpEnc = Deno.env.get("SMTP_ENCRYPTION") || "tls";

    let resolvedSmtpConfig: Record<string, any> | null = null;
    if (envSmtpHost && envSmtpUser && envSmtpPass) {
      resolvedSmtpConfig = {
        host: envSmtpHost, port: envSmtpPort, encryption: envSmtpEnc,
        username: envSmtpUser, password: envSmtpPass,
        from_name: senderName, from_email: fromEmail,
      };
    } else {
      // Try integration_settings (service_role so RLS won't block)
      const { data: smtpRows } = await supabase
        .from("integration_settings")
        .select("smtp_host,smtp_port,smtp_encryption,smtp_username,smtp_password_encrypted,from_email")
        .or("integration_name.eq.smtp_itsm,integration_name.eq.smtp")
        .order("is_enabled", { ascending: false })
        .order("updated_at", { ascending: false });
      const smtpRow = (smtpRows || []).find((r: any) => r.smtp_host && r.smtp_username && r.smtp_password_encrypted);
      if (smtpRow) {
        resolvedSmtpConfig = {
          host: smtpRow.smtp_host,
          port: smtpRow.smtp_port || 587,
          encryption: smtpRow.smtp_encryption || "tls",
          username: smtpRow.smtp_username,
          password: smtpRow.smtp_password_encrypted,
          from_name: senderName,
          from_email: fromEmail,
        };
      }
    }

    if (!resolvedSmtpConfig) {
      console.warn("[itsm-notify] No SMTP credentials found in environment or integration_settings. Email will be skipped. Configure SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD as Supabase secrets, or save credentials in Integration Settings → ITSM Support Sender.");
    }

    const toEmails: string[] = [];
    const ccEmails: string[] = [];

    for (const [email] of emailRecipients) {
      if (!email || !email.includes("@")) continue;
      const lower = email.toLowerCase();
      if (!toEmails.some(e => e.toLowerCase() === lower)) {
        toEmails.push(email);
      }
    }

    // Cc = support@cybaemtech.com unless already in To
    const staticCc = `support@${domainName}`;
    if (!toEmails.some(e => e.toLowerCase() === staticCc.toLowerCase())) {
      ccEmails.push(staticCc);
    }

    // Safeguard: if To is still empty, fall back to Cc promotion
    if (toEmails.length === 0 && ccEmails.length > 0) {
      toEmails.push(...ccEmails.splice(0));
    }

    const sendPromises: Promise<any>[] = [];
    const logRows: any[] = [];

    let emailSendResult: any = null;
    let emailSendError: string | null = null;

    if (toEmails.length > 0 && resolvedSmtpConfig) {
      const emailPayload: Record<string, any> = {
        to: toEmails.join(", "),
        cc: ccEmails,
        subject,
        html,
        email_type: "itsm_notification",
        notification_type: body.event_key,
        module_source: "itsm",
        sender_name: "Cybaem Nova",
        from: "nova@cybaemtech.com",
        reply_to: replyToFrom,
        allow_alias_from: true,
        system_email: true,
        smtp_config: resolvedSmtpConfig,
      };
      try {
        const { data: sendData, error: sendErr } = await supabase.functions.invoke("send-email", { body: emailPayload });
        emailSendResult = sendData;
        if (sendErr) emailSendError = sendErr.message || String(sendErr);
        else if (sendData?.success === false) emailSendError = sendData?.message || sendData?.error || 'Email delivery failed';
      } catch (e: any) {
        emailSendError = e?.message || String(e);
      }
    } else if (toEmails.length > 0) {
      // No SMTP config — still try without passing smtp_config so send-email can use its own resolution
      try {
        const { data: sendData, error: sendErr } = await supabase.functions.invoke("send-email", {
          body: {
            to: toEmails.join(", "),
            cc: ccEmails,
            subject,
            html,
            email_type: "itsm_notification",
            notification_type: body.event_key,
            module_source: "itsm",
            sender_name: senderName,
            from: fromEmail,
            reply_to: replyToFrom,
            allow_alias_from: true,
            system_email: true,
          },
        });
        emailSendResult = sendData;
        if (sendErr) emailSendError = sendErr.message || String(sendErr);
        else if (sendData?.success === false) emailSendError = sendData?.message || sendData?.error || 'Email delivery failed';
      } catch (e: any) {
        emailSendError = e?.message || String(e);
      }
    }


    // In-app notifications
    for (const [uid, info] of inappRecipients) {
      // Map to a notification_type that exists in enum; fall back to 'system'
      sendPromises.push(
        supabase
          .from("notifications")
          .insert({
            user_id: uid,
            tenant_id: tenantId || "00000000-0000-0000-0000-000000000001",
            notification_type: "system" as any,
            title: subject,
            message: html.replace(/<[^>]+>/g, " ").slice(0, 300),
            related_id: ticket?.id || visit?.id,
            related_entity_type: ticket ? "support_ticket" : "visit",
            related_entity_id: ticket?.id || visit?.id,
            module_source: "itsm",
            priority: ticket?.priority || "normal",
          } as any)
          .then(() => null)
          .catch((e: any) => ({ error: e?.message })),
      );
      logRows.push({
        tenant_id: tenantId,
        ticket_id: ticket?.id,
        visit_id: visit?.id,
        event_key: body.event_key,
        recipient_user_id: uid,
        recipient_role: info.role,
        channel: "inapp",
        status: "sent",
        sent_at: new Date().toISOString(),
      });
    }

    await Promise.all(sendPromises);
    if (logRows.length) await supabase.from("itsm_notification_log").insert(logRows);

    const emailSent = !emailSendError && toEmails.length > 0;
    return new Response(
      JSON.stringify({
        ok: true,
        event: body.event_key,
        email_sent: emailSent,
        emails_sent: emailSent ? toEmails.length : 0,
        email_count: emailRecipients.size,
        inapp_count: inappRecipients.size,
        to_emails: toEmails,
        from_email: fromEmail,
        smtp_missing: !resolvedSmtpConfig,
        no_smtp: !resolvedSmtpConfig,
        message_error: emailSendError || undefined,
        send_result: emailSendResult,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e: any) {
    console.error("itsm-notify error", e);
    return new Response(JSON.stringify({ ok: false, success: false, error: e?.message || String(e) }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
