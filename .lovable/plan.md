## ITSM Category & Subcategory Management — Phase 2

Build a complete Category/Subcategory master with SLA, auto-assignment, escalation, and reporting — wired into the existing `support_tickets` flow.

### 1. Database (single migration)

New tables (all tenant-scoped, RLS on, `SET search_path = public` on functions):

- **`ticket_categories`** — name, code (unique per tenant), description, department_id, team_id, default_priority, default_sla_hours, color, icon, display_order, is_active, auto_assign_rules (jsonb), escalation_matrix (jsonb)
- **`ticket_subcategories`** — name, code, category_id, default_assignee_id, default_team_id, sla_hours, severity, workflow_key, requires_approval, is_active, description, dynamic_fields (jsonb)
- **`category_sla_mapping`** — category_id, subcategory_id (nullable), priority, response_sla_minutes, resolution_sla_minutes, business_hours_only
- **`category_assignment_rules`** — category_id, subcategory_id, condition (jsonb), assignee_id/team_id, priority_override, weight (for round-robin), is_active
- **`category_escalation_matrix`** — category_id, subcategory_id, level (1-5), trigger_after_minutes, escalate_to_user_id/role, notify_channels (jsonb), is_active
- **`ticket_templates`** — category_id, subcategory_id, name, default_subject, default_description, default_priority, custom_fields (jsonb)

Extend `support_tickets`:
- Add `category_id uuid`, `subcategory_id uuid`, `response_due_at timestamptz`, `resolution_due_at timestamptz`, `first_response_at timestamptz`, `escalation_level int default 0`

Trigger `apply_category_defaults()` on INSERT/UPDATE of support_tickets:
- If category set and priority/sla null → fill from category/subcategory
- Compute response_due_at / resolution_due_at from SLA mapping
- If assigned_to null → resolve via assignment_rules (simple round-robin / first-active)

RLS: `tenant_id` isolation + `has_role(...)` for write (admin, it_manager, support_engineer); read for all authenticated tenant members.

Seed: ~11 categories with their subcategories from the spec (idempotent `ON CONFLICT DO NOTHING` via insert tool, after migration approved).

### 2. Hooks (`src/hooks/`)

- `useTicketCategories.ts` — list/create/update/delete + tree (categories + nested subs)
- `useTicketSubcategories.ts` — CRUD scoped by category
- `useCategoryAutomation.ts` — sla mappings, assignment rules, escalation matrix CRUD
- `useTicketTemplates.ts` — template CRUD + apply

All use `useTenantFilter` and React Query patterns matching existing hooks.

### 3. UI Pages (`src/pages/itsm/admin/`)

- **`CategoryManagement.tsx`** — Two-pane layout: left = category tree with color/icon/priority badges; right = detail tabs (Overview, Subcategories, SLA, Assignment, Escalation, Templates)
- **`CategoryReports.tsx`** — Recharts: tickets by category (bar), subcategory trends (line), SLA breach % per category (donut), top 10 incidents

Dialogs:
- `CategoryDialog.tsx`, `SubcategoryDialog.tsx`, `SlaMappingDialog.tsx`, `AssignmentRuleDialog.tsx`, `EscalationLevelDialog.tsx`

### 4. Wire into existing ticket flow

Update `CreateTicketDialog.tsx`:
- Add Category selector (searchable) → cascades to Subcategory selector
- On selection: auto-fill priority, SLA hours, assignee (preview from rules), and any template fields
- Render dynamic fields from subcategory `dynamic_fields` jsonb

Update `TicketDetail.tsx`:
- Show category/subcategory badges with color
- Show response SLA + resolution SLA countdowns
- Show current escalation level

### 5. Routes (`src/App.tsx`)

- `/itsm/admin/categories` → CategoryManagement
- `/itsm/reports/categories` → CategoryReports

Sidebar: add "Ticket Categories" under ITSM → Admin (admin/it_manager only via existing role gate).

### 6. Edge function (lightweight)

`itsm-category-escalation` — invoked by existing `check-sla-alerts` cron. Scans tickets where `now() > response_due_at + level*trigger_minutes`, bumps `escalation_level`, inserts notification rows. No new cron — reuse the SLA scanner.

### 7. Out of scope (future-ready, stubs only)

- Chatbot/WhatsApp ticketing → schema supports (channel field exists)
- Email parser → not implemented
- AI classification → button stub calls existing `itsm-ai-assist` with new mode `classify_category`

### Technical notes

- All amounts/durations in integers (minutes)
- Color stored as token name (e.g., `indigo`, `purple`) → mapped to HSL via existing semantic tokens
- No new npm deps
- Realtime on `ticket_categories` for live admin updates
- ~1 migration, 1 data-seed insert, 1 edge function update, ~10 new files, 2 edited files

Confirm "go" to start.
