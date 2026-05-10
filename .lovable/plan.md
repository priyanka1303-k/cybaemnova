## ITSM Activation — Phase 1 (Foundations)

You picked "Activate what already exists first" + the existing stack. This plan turns the current stub-heavy ITSM into a fully wired Phase-1 module. Phases 2–4 (Change/Problem/Release deepening, Customer Portal, AI Ops, Monitoring connectors) come next, each as its own focused build.

### Audit summary (what you actually have today)

Real, working pages: `SupportDeskDashboard`, `Tickets`, `TicketDetail`, `SlaEscalations`, `KnowledgeBase`, `ChangeRequests`, `ProblemManagement`, `EngineerProductivity`, `MyVisits`.
Real hooks/tables: `support_tickets`, `ticket_comments`, `sla_policies`, `escalation_rules`, `service_requests`, `clients`, `delivery_teams`, plus `scan_ticket_sla_breaches` RPC.
Stub-only (renders "Coming in next stage"): Announcements, Asset Allocation, Inventory, Procurement Requests, Alerts, Incident Logs, Server Health, Service Catalog, Maintenance Schedule, Ticket Reports, SLA Performance, Asset Reports.

Most of the "missing" modules either exist elsewhere in the app (Assets, Procurement, Reports) or have backing tables but no UI.

### Phase 1 scope (this round)

1. **ITSM Operations Dashboard upgrade** — replace stub with real KPIs from `support_tickets` + `service_requests` + SLA RPC: open / critical / breached / MTTR / engineer workload / today's queue. Realtime via Supabase channel on `support_tickets`.
2. **Service Catalog + Service Requests UI** — new `ServiceCatalog` page (browseable categories, request templates) backed by existing `service_requests` table; "Raise Request" dialog with dynamic fields; approval status column.
3. **CMDB foundation** — new tables `cmdb_configuration_items`, `cmdb_relationships`, `cmdb_ci_health` with RLS and tenant isolation. Page at `/itsm/cmdb` with list + detail + dependency graph (simple force layout, no new deps — use existing `recharts`/SVG). Link CIs from ticket detail.
4. **Maintenance Schedule** — table `maintenance_windows` (linked to CIs/assets) + calendar/list page replacing the stub.
5. **Monitoring Alerts shell** — `monitoring_alerts` table + ingest edge function `monitor-alert-ingest` (already have `monitor-ingest`, will reuse) + Alerts page replacing the stub. Auto-create incident on critical alert.
6. **AI hooks (Lovable AI)** — single edge function `itsm-ai-assist` (Gemini 3 Flash) used for: ticket categorization, suggested KB article, draft RCA. Surfaced as a side panel button on `TicketDetail` and `ProblemManagement`.
7. **Reports stubs → real** — wire `TicketReports`, `SlaPerformance`, `AssetReports` to live aggregates over existing tables (charts only, no new tables).
8. **Cleanup** — remove duplicate Asset/Procurement stubs and link those sidebar entries to the existing Asset Management & Procurement modules instead of dead stubs.

### Out of scope this round (queued for Phase 2+)

Change/Problem/Release deep workflows (CAB voting, RCA templates, release calendar), full Customer Portal rebuild, external monitoring integrations (Zabbix/Grafana/etc.), MSP per-customer SLA billing, security ops module. The current ChangeRequests / ProblemManagement pages stay as-is until Phase 2.

### Technical notes

- DB: one migration adds `cmdb_configuration_items`, `cmdb_relationships`, `cmdb_ci_health`, `maintenance_windows`, `monitoring_alerts`, `service_catalog_items`. All carry `tenant_id` UUID + RLS using existing `useTenantFilter`/`has_role` patterns. Triggers: `set_updated_at`, alert→incident on `severity='critical'`.
- Hooks: `useCmdbItems`, `useMaintenanceWindows`, `useMonitoringAlerts`, `useServiceCatalog`, `useItsmDashboardKpis`. Pattern matches existing `useSupportTickets`/`useSlaEngine`.
- Realtime: enable on `support_tickets` and `monitoring_alerts` via `ALTER PUBLICATION supabase_realtime`.
- AI: edge function uses `LOVABLE_API_KEY` + `google/gemini-3-flash-preview`. No external keys.
- RBAC: reuse `useItsmRole` (already segments super admin / IT manager / engineer / client). Restrict CMDB writes to `isItManager`, alerts read to all ITSM, AI assist to `isItManager + isSupportEngineer`.
- UI: follow project tokens (Indigo / Electric Purple / Deep Navy, Plus Jakarta Sans). Use `MainLayout` + `ItsmPageShell`. No new color classes.

### Files (high level)

Migration: 1 file (`supabase/migrations/<ts>_itsm_phase1.sql`).
Edge functions: `supabase/functions/itsm-ai-assist/index.ts`, extend existing `monitor-ingest`.
New pages: `Cmdb.tsx`, `CmdbDetail.tsx`, `ServiceCatalog.tsx`, `MaintenanceSchedule.tsx`, `MonitoringAlerts.tsx`, `TicketReports.tsx`, `SlaPerformance.tsx`, `AssetReports.tsx`, `ItsmDashboard.tsx` (replaces stub).
New hooks: `useCmdbItems.ts`, `useMaintenanceWindows.ts`, `useMonitoringAlerts.ts`, `useServiceCatalog.ts`, `useItsmDashboardKpis.ts`, `useItsmAiAssist.ts`.
New components: `cmdb/CiDependencyGraph.tsx`, `cmdb/CiForm.tsx`, `service-catalog/RaiseRequestDialog.tsx`, `monitoring/AlertCard.tsx`, `ai/ItsmAiPanel.tsx`.
Edits: `src/App.tsx` (route bindings), `src/pages/itsm/ItsmStubs.tsx` (remove activated stubs).

### Estimated size

~12 new files + 1 migration + 1 edge function. After approval I'll ship it as one connected change, then we move to Phase 2.

### Confirmation needed

Reply "go" to start Phase 1, or tell me to drop/swap items (e.g. "skip CMDB this round" or "do Customer Portal first").