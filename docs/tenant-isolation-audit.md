# Multi-Tenant Isolation Audit (Phase 1 baseline)

_Generated: 2026-06-10_

## Scope
Audited every `public.*` table (674 total) for tenant-isolation posture.

## Headline numbers

| Check | Count |
|---|---|
| Total public tables | 674 |
| Have a `tenant_id` column | 623 |
| RLS disabled | **0** ✅ |
| Zero policies on table | 1 (`password_reset_tokens`) |
| `tenant_id` column **but** policies do NOT reference it (LEAK RISK) | **77** ❌ → fixed Phase 2.1 |
| Edge functions using `SERVICE_ROLE_KEY` (bypass RLS) | 90 — sweep in Phase 3 |

## Phase 2.1 — RESTRICTIVE clamp (APPLIED ✅)

One `tenant_isolation_clamp` policy added to each of the 77 leaking tables:
```sql
tenant_id::text = public.get_user_tenant_id(auth.uid())::text
OR public.is_super_admin(auth.uid())
```
- RESTRICTIVE => AND-combines with every existing permissive policy.
- Existing admin/user-owned rules still apply, but are now clamped to the caller's tenant.
- Super-admin keeps cross-tenant visibility.

Verification: `SELECT COUNT(*) FROM pg_policies WHERE policyname='tenant_isolation_clamp'` → **77**. Tables with `tenant_id` and no tenant-scoped policy: **0**.

`password_reset_tokens` also sealed with explicit `USING (false)` for anon/authenticated.

## Phase 2.2 — `enforce_tenant_id()` trigger (APPLIED ✅)

`BEFORE INSERT OR UPDATE` trigger installed on 15 highest-risk business tables:
`leads, closures, sub_deals, clients, support_tickets, invoices, gst_invoices, quotations, proposals, hr_employees, projects, ai_prospects, assets, portal_companies, portal_users`

Behavior:
- INSERT: auto-fills `tenant_id` from the caller's profile when missing (only if `auth.uid()` is present — service-role inserts must continue to set `tenant_id` explicitly).
- UPDATE: **rejects any change to `tenant_id`** (records cannot be silently moved between tenants). Super-admin override allowed.

## Phase 3 — Edge function sweep (IN PROGRESS)

90 edge functions touch the DB with the service role key, which **bypasses RLS entirely**. RLS does not protect these paths — each function must scope its own queries.

A shared helper `supabase/functions/_shared/tenant.ts` is now available exporting:
- `resolveCallerTenant(req, supabaseAdmin)` — JWT-validate caller, return `{ user, tenantId, isSuperAdmin }`.
- `assertTenantMatch(callerTenant, payloadTenant)` — reject cross-tenant payloads with 403.
- `logTenantViolation(...)` — best-effort audit trail.
- `adminClient()` — convenience.

### Phase 3 batch 1 — Lead intake (APPLIED ✅)

**DB hardening (migration `…-tenant-scoped-lead-intake`):**
- Removed global `UNIQUE(integration_name)` on `lead_integration_settings`; added composite `UNIQUE(tenant_id, integration_name)`.
- Removed hard-coded default tenant value.
- Added lookup indexes on `api_key` and `webhook_secret`.
- New tenant-scoped helpers:
  - `check_duplicate_lead_tenant(mobile, tenant)` — only checks within caller's tenant.
  - `get_next_sales_executive_for_tenant(tenant)` — round-robin restricted to that tenant's users.

**Edge functions rewritten:**
- `website-lead` — resolves tenant from inbound `x-api-key` against per-tenant settings row; all inserts (`leads`, `lead_sync_logs`, `notifications`) now carry `tenant_id`.
- `custom-lead-api` — same pattern for `x-api-key` or `Bearer` token; `assign_to` lookup now restricted to caller tenant's profiles.
- `lead-form-submit` — already used `form.tenant_id` correctly; no change needed.

### Priority sweep targets (next batches)
| Function | Why prioritized | Status |
|---|---|---|
| `meta-webhook` / `google-ads-webhook` / `linkedin-webhook` | Marketing lead ingestion — `integration_settings` now tenant-scoped, secret resolves the tenant | ✅ done (batch 2) |
| `support-portal` | Tightened: `ticket_categories` + `assets` lookups now scope by `tenant_id` | ✅ done (batch 4) |
| `client-portal` | `client_details` writes now stamp `tenant_id` from closure; `delivery_sla` update tenant-filtered | ✅ done (batch 4) |
| `customer-portal-fetch` | Already token→tenant scoped; reviewed, no change | ✅ done (batch 4) |
| `notify-new-lead` | Scope `user_roles` + `profiles` to creator tenant | ✅ done (batch 3) |
| `create-user` / `user-invite` | Provisioning into wrong tenant | ✅ done (batch 3) |
| `process-payment` / `payment-webhook` / `generate-invoice` | Finance: payment initiation now JWT-validated + closure tenant-scoped; `payment_transactions` stamped with `tenant_id`. Invoice generation enforces `assertTenantMatch` (defaults `tenant_id` to caller's). `payment-webhook` already resolves tenant from gateway metadata. | ✅ done (batch 5) |
| `data-anonymize` / `data-restore` / `backup-export` | High blast radius: anonymize now admin-only and scoped to caller's tenant; restore + export verify `backup_jobs.tenant_id` matches caller (super-admin can target any); audit-log inserts now stamped with tenant. | ✅ done (batch 6) |
| `manage-super-admin` | Privilege-escalation surface: validates target exists, enforces primary-SA self-edit lock (`nova@cybaemtech.com` cannot be edited by other admins), records every action to `super_admin_audit_log`. | ✅ done (batch 7) |
| `automation-engine` | Calls global `get_next_sales_executive` | ✅ done (batch 3) |

Lower-priority (still in scope): all `ai-*`, `zoho-*`, `recording-*`, `hr-*`, scheduled jobs.

## Phase 4 — Frontend hardening (TODO)

- Audit hooks under `src/hooks/**` and direct `supabase.from(...)` calls in pages/components.
- Standardize on `useTenantFilter()`.
- Add ESLint rule (custom) forbidding raw `supabase.from(...)` without `.eq('tenant_id', ...)`.

## Phase 5 — Audit logging (TODO)

`security_audit_logs` already exists. Wire `logTenantViolation` into priority edge functions to capture cross-tenant attempts. Surface in Super Admin → Security.

## Phase 6 — Validation suite (TODO)

3-tenant (A/B/C) test seed + automated `count` assertions per tenant-owned table.

## Observations on GRANTs
`information_schema.role_table_grants` returned no per-table entries for `anon/authenticated/service_role` — grants are inherited from schema defaults at the Supabase level. The Data API works, so grants are effectively in place. No action needed.
