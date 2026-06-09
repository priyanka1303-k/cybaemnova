
# ITSM Communication Center — Implementation Plan

Delivers an end-to-end notification framework for ITSM: templated emails for every ticket/visit lifecycle event, full stakeholder routing matrix, in-app notifications, and scheduled SLA/digest jobs.

## 1. Database (one migration)

New tables (all tenant-scoped, RLS + grants):

- `itsm_email_templates` — `tenant_id`, `event_key` (unique per tenant), `name`, `subject`, `html_body`, `variables jsonb`, `enabled bool`, `is_system bool`. Seeded with 20 system templates (one per event below).
- `itsm_notification_routing` — `tenant_id`, `event_key`, `recipient_role` (enum: client, requester, company_admin, assigned_engineer, team_lead, service_manager, account_manager, dept_head, approver, all_assignees), `channel` (email|inapp), `enabled bool`. Seeded with the spec's matrix.
- `itsm_notification_preferences` — `user_id`, `tenant_id`, `event_key`, `mode` (all|critical|digest|off). Optional per-user override.
- `itsm_notification_log` — `tenant_id`, `ticket_id`, `event_key`, `recipient_email`, `recipient_user_id`, `channel`, `status` (queued|sent|failed|opened|clicked), `provider_msg_id`, `error`, timestamps. Audit trail.
- `itsm_sla_alert_state` — `ticket_id` PK, `last_threshold_sent` (24|12|4|1|0). Prevents duplicate SLA alerts.

Event keys (20): `ticket.created`, `ticket.assigned`, `ticket.accepted`, `ticket.status_changed`, `ticket.client_response`, `ticket.engineer_update`, `ticket.resolved`, `ticket.closed`, `ticket.reopened`, `ticket.escalated`, `visit.scheduled`, `visit.checked_in`, `visit.checked_out`, `sla.warning_24h`, `sla.warning_12h`, `sla.warning_4h`, `sla.warning_1h`, `sla.breached`, `approval.requested`, `digest.engineer_daily`, `digest.manager_daily`, `digest.client_weekly`, `digest.manager_weekly`.

## 2. Edge Function: `itsm-notify` (single dispatcher)

Input: `{ event_key, ticket_id, actor_user_id?, extra? }`.

Flow:
1. Load ticket + client + requester + assignees + team + branch + tenant brand.
2. Read `itsm_notification_routing` for the event → resolve recipients per role.
3. Apply per-user `itsm_notification_preferences` filter.
4. Load `itsm_email_templates` row, render `{{TicketNo}}`, `{{ClientName}}`, `{{EngineerName}}`, `{{Status}}`, `{{Priority}}`, `{{VisitDate}}`, `{{Resolution}}`, `{{SLA}}`, `{{PortalLink}}`, `{{TicketLink}}`, `{{ResponseDue}}`, `{{ResolveDue}}`, `{{Summary}}`, `{{MOM}}`.
5. Wrap with tenant brand header/footer/logo/signature via existing branded email engine.
6. For email channel → call existing `send-notification-email` to `support@cybaemtech.com` + recipient.
7. For inapp channel → insert into `notifications` table.
8. Log every send into `itsm_notification_log`.

## 3. Edge Function: `itsm-scheduled-jobs` (cron worker)

Runs every 15 min via pg_cron. Three jobs:
- SLA scan: tickets with `due_at` not closed → compute hours-to-breach → if crosses 24/12/4/1/0 threshold and `last_threshold_sent` lower → fire `sla.warning_*` / `sla.breached` via `itsm-notify`.
- Escalation scan: tickets past breach + not escalated → set `status='escalated'` and fire `ticket.escalated`.
- Daily digests at 08:00 tenant TZ (compare hour): engineer + manager. Weekly at Monday 08:00: client + manager.

## 4. Wire all triggers (frontend hooks/components)

Call `itsm-notify` from:
- `useItsmTickets.create` → `ticket.created`
- `useItsmTickets.update` when status changes → `ticket.status_changed` (+ `resolved`/`closed`/`reopened` specializations)
- `AssignEngineersDialog` → `ticket.assigned`
- Engineer accept action → `ticket.accepted`
- `ticket_comments` insert by client → `ticket.client_response`; by engineer → `ticket.engineer_update`
- Visit create/check-in/check-out hooks → `visit.*`
- Approval request creation → `approval.requested`

Replace existing scattered email calls with single `itsm-notify` invocation.

## 5. Template Center (read-only viewer for this phase)

Route `/itsm/admin/notifications` with three tabs:
- **Templates**: list of system templates, view subject + HTML preview, toggle enabled.
- **Routing Matrix**: table event × role with channel checkboxes; admin-editable.
- **Audit Log**: paginated `itsm_notification_log` with filters by event, status, ticket; expandable rows.

Admin-only via existing `useUnifiedAccess`.

## 6. User Preferences

Settings page section `/settings/notifications` — per-event mode dropdown writing to `itsm_notification_preferences`.

## Out of scope (later phases)

WhatsApp/SMS/Teams/Slack, full HTML WYSIWYG editor, CSAT survey form rendering, open/click tracking pixels (column exists, populated later).

## Files

New:
- `supabase/functions/itsm-notify/index.ts`
- `supabase/functions/itsm-scheduled-jobs/index.ts`
- `supabase/functions/_shared/itsm-templates.ts` (default HTML bodies for seed)
- `src/lib/itsmNotify.ts` (client helper)
- `src/pages/itsm/admin/NotificationCenter.tsx`
- `src/components/itsm/admin/TemplateList.tsx`, `RoutingMatrix.tsx`, `NotificationAuditLog.tsx`
- `src/components/settings/NotificationPreferences.tsx`

Modified:
- `src/hooks/useItsmTickets.ts`
- `src/components/itsm/AssignEngineersDialog.tsx`
- visit hooks + comment hooks
- `src/App.tsx` (new route)
- `src/components/layout/Sidebar.tsx` (admin nav entry)
