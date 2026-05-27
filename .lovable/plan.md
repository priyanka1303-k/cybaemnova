# Centralized Field Operations & Visit Management

## Goal
Transform the existing `/visit-management` page into a unified enterprise **Field Operations** workspace that powers visits across CRM, ITSM, AMC, Projects, HR, Vendor, and Audit — with a mandatory approval workflow, GPS check-in, calendar, dashboard, and reports.

## Approach
- Keep `field_service_visits` as the single source of truth (extend, don't replace).
- Add a generic `module_type` + `reference_id` linkage so any module can drop in.
- Add a mandatory approval pipeline: every new visit lands in `pending_approval`, manager/admin promotes to `approved` → `scheduled`.
- Rename UI to **Field Operations** and rebuild the page as a 5-tab workspace.

## Database (single migration)

### 1. Extend `field_service_visits`
Add columns:
- `module_type` text — `crm | itsm | amc | project | hr | vendor | audit | general`
- `reference_id` uuid — generic FK (no constraint; resolved at app layer)
- `reference_label` text — display string captured at create time
- `project_id` uuid, `ticket_id` uuid, `candidate_id` uuid, `vendor_id` uuid (typed shortcuts)
- `approval_status` text — `pending | approved | rejected | escalated` (default `pending`)
- `approved_by` uuid, `approved_at` timestamptz, `approval_notes` text
- `requires_approval` boolean default true

Update status CHECK constraint to include `pending_approval`.

### 2. New table: `visit_approvals` (audit trail)
Columns: id, visit_id, tenant_id, action (`submitted|approved|rejected|escalated|reassigned`), actor_id, actor_role, notes, created_at. RLS by tenant.

### 3. New table: `visit_attachments`
Columns: id, visit_id, tenant_id, file_url, file_name, mime_type, size_bytes, uploaded_by, created_at. RLS by tenant. (visit_reports use the existing report fields on field_service_visits + customer_signature_url + visit_images jsonb.)

### 4. DB trigger: `trg_visit_default_pending`
On INSERT, if `requires_approval = true` and no `approval_status` provided → set `approval_status='pending'`, `status='scheduled'` stays but UI filters surface it as pending until approved. (Simpler than dual-status.)

### 5. RPC: `approve_visit(visit_id, approve boolean, notes text)`
SECURITY DEFINER — checks caller is admin/manager in same tenant, updates approval columns, inserts visit_approvals row, returns the visit row.

## Frontend

### Rename
- Sidebar label `Field Visits` → **Field Operations**
- Page title in `VisitManagement.tsx` → **Field Operations** (subtitle: "Centralized visits across CRM, ITSM, Projects, HR & Vendors")
- Keep route `/visit-management` (no breakage).

### Page rebuild: `src/pages/VisitManagement.tsx`
Replace the single-tab layout with 5 tabs:
1. **Dashboard** — top cards: Today's Visits / Pending Approvals / Active Field Staff / Completed (week) / Overdue.
2. **Visits** — the current `ITVisitsTab` list/calendar/engineer views (kept; just receives a `moduleFilter` prop).
3. **Approvals** — `VisitApprovalsTab` (new): table of `approval_status='pending'` visits with Approve / Reject / Reassign actions (manager+ only).
4. **Calendar** — full-month/week/day pulling from same data.
5. **Analytics** — completion rate, team productivity, travel km, top clients.

Add a top **Module filter** (All / CRM / ITSM / AMC / Projects / HR / Vendor / Audit) that drives every tab.

### New components
- `src/components/field-ops/FieldOpsDashboard.tsx` — KPI cards + mini charts.
- `src/components/field-ops/VisitApprovalsTab.tsx` — pending queue + approve/reject dialog.
- `src/components/field-ops/VisitAnalyticsTab.tsx` — recharts panels.
- `src/components/field-ops/ModuleFilterBar.tsx` — segmented control.
- `src/components/field-ops/VisitApprovalBadge.tsx` — colored badge reused in list rows.

### Hook updates
- `src/hooks/useFieldService.ts` — return `approval_status`, `module_type`, `reference_id`, plus pending-count selector.
- New `src/hooks/useVisitApprovals.ts` — list pending, approve/reject mutations calling `approve_visit` RPC.

### ITVisitsTab updates
- Add `module_type` + `reference_id` selectors to the create form (when module is selected, swap reference picker between Lead/Deal/Ticket/Project/Candidate/Vendor).
- Show approval badge in the visit row; block "Start Visit" / check-in actions when `approval_status !== 'approved'`.
- Default new visits insert with `requires_approval=true`, `approval_status='pending'`.

### Embeddable trigger
- `src/components/field-ops/CreateVisitButton.tsx` — drop-in `<CreateVisitButton moduleType="crm" referenceId={lead.id} referenceLabel={lead.business_name} />` so any module (Leads, Closures, Tickets, Projects, HR, Vendor pages) can schedule a visit without leaving the page. Wire it into Lead detail, Closure detail, and Ticket detail as the first integrations.

## Out of scope (this pass)
- Department-head escalation hierarchy beyond a single Manager approval (one tier).
- Replacing module-local mini visit panels (kept as views into the same table; no duplicate writers).
- Cross-tenant analytics.

## Files touched
- 1 new migration
- `src/pages/VisitManagement.tsx` (rewrite shell)
- `src/components/it-operations/ITVisitsTab.tsx` (module fields, approval gates)
- `src/components/layout/Sidebar.tsx` (rename label)
- `src/hooks/useFieldService.ts` (new fields)
- 6 new files under `src/components/field-ops/` and `src/hooks/useVisitApprovals.ts`
