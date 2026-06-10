# Multi-Tenant Security & Data Isolation Framework

This is a large, security-critical initiative. I'll execute it in phased, verifiable steps so we never break legitimate access while closing every leak.

## Phase 1 — Discovery & Baseline Audit (read-only)

1. Inventory every `public.*` table and classify:
   - Has `tenant_id` column? (Y/N)
   - RLS enabled? (Y/N)
   - Policies reference `tenant_id` / `get_user_tenant_id(auth.uid())`? (Y/N)
   - GRANTs correct (anon vs authenticated vs service_role)?
2. Inventory edge functions for: missing tenant scoping, use of service-role without re-scoping, missing `Origin`/JWT validation.
3. Inventory frontend hooks/queries: any `.from('x').select()` without `useTenantFilter` / `.eq('tenant_id', …)`.
4. Produce a **Leak Report** (tables, functions, queries) — committed as `docs/tenant-isolation-audit.md`.

## Phase 2 — Database Hardening (migrations)

For every tenant-owned table missing isolation:
1. Backfill `tenant_id` where derivable; soft-archive orphan rows.
2. Add `tenant_id uuid NOT NULL` + FK to `tenants(id)` + index.
3. Enable RLS + tenant-scoped policies using existing security-definer `get_user_tenant_id(auth.uid())` (already hardened to return NULL for unprovisioned users).
4. Add **RESTRICTIVE** policy `tenant_id = get_user_tenant_id(auth.uid())` as a belt-and-braces guard on top of any permissive policy.
5. Fix GRANTs per the public-schema rules.
6. Add a DB trigger `enforce_tenant_id()` that auto-fills `tenant_id` on INSERT from the caller's profile if missing, and rejects mismatches on UPDATE.

Modules covered (each as its own migration for safe review):
- CRM: leads, prospects, ai_prospects, closures, sub_deals, clients, contacts, activities, meetings, visits, tasks, quotations, invoices, proposals
- ITSM: support_tickets, assets, portal_companies, portal_users, amc_contracts, knowledge_articles, field_service_visits, escalation_rules, sla_*
- HRMS: hr_employees, hr_attendance, hr_leave_*, hr_offer_letters, hr_employee_*
- Recruitment: hr_candidates, hr_applications, hr_interviews, job_openings
- Projects: projects, sprints, stories, tasks, time_entries
- Finance: gst_invoices, payment_*, expenses, purchase_orders, vendors, credit_notes, proforma_invoices
- Visits: field_service_visits, visit_*, meetings
- Files/Docs: documents, document_*, attachments

## Phase 3 — Backend (Edge Functions)

1. Create shared helper `_shared/tenant.ts` (resolveTenantFromJWT, assertTenantMatches).
2. Refactor every function that uses `SERVICE_ROLE_KEY` to:
   - Validate caller JWT
   - Resolve caller's tenant
   - Apply `.eq('tenant_id', tenantId)` to every query
   - Reject any payload `tenant_id` that doesn't match caller's tenant
3. Priority targets: `support-portal`, `itsm-notify`, `check-access`, `lead-form-submit`, `notify-new-lead`, `customer-portal-fetch`, AI prospect functions, marketing webhooks (meta/linkedin/google-ads).

## Phase 4 — Frontend Hardening

1. Audit all hooks under `src/hooks/**` and direct `supabase.from(...)` calls in `src/pages/**` & `src/components/**`.
2. Standardize on `useTenantFilter()` — replace ad-hoc queries.
3. Add an ESLint rule (custom) forbidding `supabase.from(...)` without `.eq('tenant_id', ...)` (warning level).
4. Global search, dashboards, KPIs, exports — wrap every query through `useTenantFilter`.
5. Notifications: ensure recipient resolution scoped by tenant.

## Phase 5 — Audit Logging & Observability

1. New table `tenant_access_violations` capturing any RLS denial caught at edge-function layer.
2. Log every cross-tenant attempt with: user_id, attempted_tenant_id, caller_tenant_id, resource, timestamp.
3. Surface in Super Admin → Security.

## Phase 6 — Validation Suite

1. SQL test script seeding 3 tenants (A/B/C) + 1 user each.
2. Automated checks (run via `psql`): for every tenant-owned table, assert `count` visible to user-A = count of A-only rows; same for B, C.
3. Manual checklist for UI: Leads, Tickets, Employees, Assets, Reports, Dashboards, Search, Files, Notifications, Portal.

## Technical notes

- We will **not** alter `auth.*`, `storage.*`, `realtime.*` schemas.
- We will reuse the already-hardened `public.get_user_tenant_id(uuid)` (NULL on missing profile).
- Super-admin bypass remains via `has_role(auth.uid(), 'super_admin')` in each policy.
- All migrations idempotent (`IF NOT EXISTS`, `DROP POLICY IF EXISTS ... CREATE POLICY`).
- Each phase delivered as a separate PR-style migration batch so you can verify between steps.

## Suggested execution order (what I'll do next on approval)

1. Run Phase 1 audit and post the Leak Report in chat (no code changes yet).
2. You confirm priority modules → I ship Phase 2 migrations module-by-module.
3. Phase 3 + 4 in parallel per module.
4. Phase 5 + 6 to close.

Approve to start with Phase 1 (audit only, zero risk), or tell me to jump straight into Phase 2 for a specific module (e.g. ITSM first).
