# Nova HRMS ↔ Zoho People — Unified Workforce Platform

Nova stays the primary HR system. Zoho People is treated only as an external data source/sink. This is a large scope, so I'll ship it in **5 phases** so you can validate each step before the next.

---

## Phase 1 — Foundation: Mapping Engine + Sync Dashboard
Builds on the existing `zoho_people_connections` / `zoho_people_sync_logs` / `hr_employees.zoho_employee_id` already in place.

**DB**
- `zoho_employee_mappings` (tenant_id, nova_employee_id, zoho_employee_id, zoho_record, match_method enum: id/email/mobile/pan/aadhaar/manual/ai, confidence, status: pending/approved/rejected, mapped_by, mapped_at)
- `zoho_sync_conflicts` (entity_type, nova_value, zoho_value, field, resolution)
- Add to `hr_employees`: `pan`, `aadhaar`, `official_email` (if missing), `source` enum (nova/zoho/recruitment/manual/import/api)

**UI** (new tab inside HR Module → "Zoho Integration")
- **Sync Dashboard**: tiles for Total / Synced / Pending Mapping / Failed / Last Sync / API Status (uses sync_logs)
- **Mapping Center**: side-by-side list of unmatched Zoho employees vs Nova employees with AI auto-suggestions (matches on email → mobile → PAN → name fuzzy), "Link", "Create New", "Ignore" actions
- **Conflict Resolver**: per-field choose Nova / Zoho / custom

**Edge**: extend `zoho-people-sync` to write unmatched into `zoho_employee_mappings` instead of blind-creating.

---

## Phase 2 — Attendance, Leave, Shift, Holiday Sync
**DB**
- `hr_leave_types`, `hr_leave_balances`, `hr_leave_requests` (with `zoho_leave_id`, `sync_status`)
- `hr_shifts`, `hr_employee_shifts`, `hr_holidays`
- Extend `hr_attendance` with `shift_id`, `overtime_minutes`, `late_minutes`, `early_exit_minutes`, `exception_flag`

**Edge functions**
- `zoho-people-sync` modes: `leave_pull`, `leave_push`, `shift_pull`, `holiday_pull`, `attendance_correction_push`

**UI**
- Employee leave application form (Nova) → on submit, push to Zoho + store locally
- Attendance correction request → admin approval → push to Zoho
- Holiday calendar page (read-only, region filter)
- Shift roster grid

---

## Phase 3 — Organization Structure & Unified Profile
**DB**
- `hr_divisions`, extend `hr_departments` with `division_id`, `parent_id`
- `hr_designations` (sync from Zoho)
- `hr_reporting_lines` (employee → manager, effective dates)

**UI**
- **Unified Employee Profile** (single page, tabbed): Personal · Employment · Attendance · Leave · Payroll · Documents · Assets · Projects · Training · Performance · Tickets · Visits · Approvals · Recruitment
  - Each tab pulls from its respective module (read-only joins from CRM/ITSM/Projects/Visits/Assets/Recruitment via `employee_id`)
- Org chart viewer (D3 tree from reporting_lines)

---

## Phase 4 — Cross-Module Wiring & Self-Service Portal
- Replace any place we currently use `profiles` for HR-style data with `hr_employees` lookup (CRM team picker, ITSM assignee, Project members, Visit assignee)
- Recruitment → on candidate "Joined": auto-create `hr_employees` row + queue Zoho push
- Asset module already has employee link — add the asset list to the Unified Profile
- **Self-Service Portal** (`/hr/me`): Attendance (mark/correct), Leave (apply/balance), Approvals inbox, Documents, Assets, Payslips, Performance, Training, Visits, Claims, Tickets — all routed through Nova, syncing in background

---

## Phase 5 — Workflows, Reporting & AI Analytics
- Lifecycle workflows: Joining · Probation · Confirmation · Transfer · Promotion · Resignation · Exit (state machine on `hr_employees.lifecycle_stage`, each transition queues Zoho push)
- Admin Sync Settings panel: Manual / Scheduled (cron) / Real-time; Conflict policy: Nova-wins / Zoho-wins / Admin-review
- Reporting page with filters (Dept / Designation / Manager / Location / Date)
- AI Workforce Analytics (Lovable AI Gateway, `google/gemini-2.5-flash`): attendance trends, attrition risk score, productivity score, engagement, performance prediction — surfaced as cards on HR dashboard

---

## Out of scope for v1 of each phase
- Payroll calculation (read/display only — generation stays in Zoho/external)
- Biometric device hardware integration (Zoho remains the device collector)
- Real-time websocket sync (scheduled cron + manual is the v1)

---

## How I'll proceed
I'll build **Phase 1 in this turn** if you approve, then pause for your sign-off before Phase 2. Each phase is roughly 1 large change set (migration + 1 edge function update + 2–4 UI components).

**Reply "go" to start Phase 1**, or tell me which phase to prioritize / change.
