# Customer Organization Onboarding

Transform the Self-Service Portal from individual user signup to full **Customer Organization Onboarding** so every user, ticket, asset, SLA, and contract is linked to a Company.

This is a large multi-phase build. I'll deliver it in 4 phases so you can review/approve as we go. Phase 1 lands the foundation that unblocks everything else.

---

## Phase 1 — Foundation (Company Master + Registration Flow)

**Database (new tables, all tenant-scoped + RLS):**
- `portal_companies` — Company Master (name, code, industry, website, gst, email, phone, address, city, state, country, status: pending_verification / under_review / approved / rejected, health_score, account_manager_id, crm_client_id link)
- `portal_company_locations` — Head Office / Branches (name, type, address, is_primary)
- `portal_company_members` — user ↔ company link (role: company_admin / dept_manager / end_user / approver / billing_contact, location_id, department, employee_id, status: pending / active / rejected)
- `portal_company_join_requests` — pending requests to join existing company
- `portal_company_approvals` — approval log (approver_id, decision, notes, approved_at)
- DB trigger: on company `approved`, auto-create default SLA + support contract template + welcome activity
- DB trigger: on portal ticket insert, auto-inherit company_id / location_id / sla_id / account_manager from requester's active membership

**Portal Registration UI (`/portal/register`):**
- Step 1: account basics (name, email, password)
- Step 2: choose path — **Join Existing Company** (searchable company picker + corp email + employee ID) OR **Register New Company** (full company form)
- Step 3: confirmation + pending-approval screen
- Login blocks ticket creation until membership is `active`

**Ticket auto-association:**
- `support_tickets` + `it_tickets` gain `company_id`, `location_id`, `sla_id`, `account_manager_id`, `customer_category`
- Portal ticket form drops manual company selection — inherited from member context

---

## Phase 2 — Admin Approval + Company Master UI

- New admin route `/itsm/companies` — list, filter by status, approve/reject with notes
- Pending approvals queue with role-based access (ITSM Admin, Customer Success, Service Desk Manager)
- Company detail page with tabs: **Profile · Contacts · Locations · Users · Assets · Contracts · SLAs · Tickets · Projects · Billing**
- Join-request approval inbox for Company Administrators (approve their own employees)

---

## Phase 3 — Integrations (CRM + Assets + Multi-location)

- CRM link: on new company, fuzzy-match against existing `clients` table by name/email/GST — if match, link `crm_client_id` and surface Deals / Opportunities / Support History in a **Customer 360** tab
- Asset hierarchy: extend `it_assets` with `company_id → location_id → department → assigned_user_id`; tickets inherit asset context when an asset is selected
- Multi-location ticket fields (branch + department + requester) shown in ticket detail

---

## Phase 4 — Reporting + Dashboard

- New **Customer Organization Dashboard** (`/itsm/companies/dashboard`):
  - KPI cards: Total Companies, Active, New Registrations (30d), Pending Approvals, Contracts Expiring (30d), SLA breach %, avg Company Health Score
  - Tables: top companies by ticket volume, SLA performance by company, contract expiry timeline
- Company-wise report views: tickets, SLA, assets, users, escalations, CSAT, support cost

---

## Technical notes

- All new tables: `tenant_id uuid not null` + RLS via `get_user_tenant_id()`; GRANTs to `authenticated` + `service_role`
- Permissions wired through existing `useUnifiedAccess` (new permission keys: `companies.view`, `companies.approve`, `companies.manage`)
- Company Health Score = weighted (SLA compliance 40% + ticket volume trend 20% + CSAT 25% + contract status 15%) — computed in DB view
- Reuse existing `FieldGuard`, `useTenantFilter`, `useOptimisticMutation` patterns
- No web scraping; CRM matching uses existing internal `clients` table only

---

## Suggested order

1. **Approve plan** → I build Phase 1 end-to-end (migration + portal registration + ticket inheritance) in one go
2. Test Phase 1 with a real signup
3. Approve Phase 2, then 3, then 4 — each is a focused follow-up

Reply **"go"** to start Phase 1, or tell me which phases to prioritize / drop.
