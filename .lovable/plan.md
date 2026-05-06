## ITSM Enterprise Redesign — Staged Build Plan

This is a large redesign. I'll execute in **5 stages**, completing one per turn. After each stage you can review and we proceed to the next.

---

### Stage 1 — Navigation Restructure + ITSM Roles (this turn)

**Sidebar redesign** — Replace flat IT Operations entries with grouped ITSM module:
```text
ITSM
├── Support Desk        (Dashboard, Tickets, SLA & Escalations, Field Visits, Knowledge Base, Announcements)
├── Asset Management    (Assets, Allocation, Warranty & AMC, Inventory, Procurement Requests)
├── Monitoring & Ops    (Infra Monitoring, Alerts, Incident Logs, Server Health)
├── Service Management  (Service Catalog, Change Requests, Problem Mgmt, Maintenance Schedule)
└── Analytics           (Ticket Reports, SLA Performance, Engineer Productivity, Asset Reports)
```

**RBAC** — Add 3 ITSM roles to `app_role` enum + `user_roles`:
- `it_manager` — full ITSM access, SLA reports, escalations
- `support_engineer` — assigned tickets/visits only
- `field_engineer` — visits + assigned tickets
- (Reuse existing `admin` for Super Admin and `client` for Client User)

Add `useItsmRole()` hook + visibility helpers (My Tickets, Team Queue, Own Company).

Routes registered as placeholder pages (reusing existing Tickets, Assets, AMC, Visits, Monitoring pages where they exist; stubs for new ones with "Coming soon" + a structured tab shell).

---

### Stage 2 — Ticket Core (next turn)

- Schema additions: `subcategory`, `contact_person_id`, `escalation_level`, `first_response_at`, `response_breached`, `category_id` to `support_tickets`; new `ticket_attachments`, `ticket_categories` tables.
- Tickets list (table + filters + search + bulk).
- Kanban board by status.
- Ticket detail page with tabs: Overview, Timeline, Comments, Attachments, Linked Assets, Visit History, SLA Logs.
- Create/Edit ticket dialog with asset linkage and AMC contract picker.

---

### Stage 3 — SLA & Escalation Engine

- New tables: `sla_policies` (priority → response/resolution hours, business hours), `escalation_rules` (level → notify role/user → after X% breach), `sla_events` (audit).
- DB trigger to compute `sla_deadline`, `response_breached`, `sla_breached` from policy.
- Edge function `escalate-ticket` (cron every 15min) sends notifications + bumps `escalation_level`.
- SLA & Escalations management page (CRUD policies + matrix builder).

---

### Stage 4 — Visit + Asset + AMC Linkage

- Add `ticket_id`, `amc_contract_id` to `visits`; show Visit History tab on Ticket detail.
- Asset detail: linked tickets + visit history + AMC contract.
- AMC: visit-limit counter, expiry alert widget, renewal reminder cron.
- Unified ITSM Dashboard with cards (Open Tickets, SLA Breaches, Pending Visits, Critical Incidents, AMC Expiring) + charts.

---

### Stage 5 — Knowledge Base, Service Mgmt, Analytics

- `knowledge_articles` (title, body, category, tags, published, view_count) with public/internal visibility.
- `change_requests`, `problem_records`, `maintenance_schedules` tables + simple CRUD pages.
- `announcements` table + banner.
- Analytics pages: Ticket Reports (status/category/aging), SLA Performance (compliance %), Engineer Productivity (workload, MTTR), Asset Reports.
- Auto-assignment rules (round-robin by category → engineer pool).

---

### Technical notes

- All tables: `tenant_id` UUID, RLS via `useTenantFilter`, `is_archived` soft-delete.
- New roles wired into `useUnifiedAccess`; FieldGuard for sensitive fields (resolution notes, internal comments).
- Reuse existing `support_tickets`, `assets`, `amc_contracts`, `visits`, `monitoring_alerts`, `network_assets` tables — don't duplicate.
- Kanban uses `@hello-pangea/dnd` (already installed via project deps if available; otherwise simple status-column UI without drag).
- Email/in-app notifications via existing `notifications` infrastructure.
- Sidebar follows the single-sidebar policy from prior work — no second sub-sidebar.

---

**Starting now with Stage 1 (Navigation + Roles).** Reply "next" after each stage to proceed, or give feedback to adjust.