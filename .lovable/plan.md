# Nova Smart Proposal Builder 2.0

Replaces the current Proposal Builder with a fully dynamic, AI-assisted, branded proposal engine that auto-pulls from CRM/CPQ/Deal/Catalog.

This is a large rebuild. Shipping in **3 phases** so each phase is reviewable and your team can start using value early. You approve this plan once — then each phase is built sequentially.

---

## Phase 1 — Wizard + Auto-pull + AI sections (this phase)

**Route:** `/proposals/v2` becomes the new builder. Old `/proposals` route stays read-only for 1 release for existing drafts, then removed.

**7-step Wizard**
1. Client Information — auto-filled from chosen Lead / Deal / Prospect / Client (account manager, GST, industry, address, contact, mobile, email, website).
2. Scope & Requirements — Business Requirement, Solution Overview, Objectives, Challenges, Benefits, In/Out of Scope, Assumptions, Dependencies, Responsibilities.
3. Products & Services — pulled from CPQ analyze output, Deal sub-deals, Product/Service catalog. Editable line items.
4. Project Phases — Phase name, description, deliverables, duration, dependencies, milestones. Timeline + Gantt + Milestone views.
5. Pricing — License / Implementation / Support / Recurring / Tax / Discount / Total. Multi-currency (INR, USD, SGD, AED, EUR, GBP) using existing `currency_exchange_rates`. Optional Pricing (Option A/B/C/Enterprise/Custom).
6. Terms — Payment Terms, Milestones, AMC, Renewal, License, T&C (dynamic templates by service type / country / industry from `quotation_tc_templates`).
7. Generate — preview + create PDF + portal link + email.

**Auto Data Collection**
- "Create from Lead / Deal / Prospect / Client / CPQ Analysis" entry points.
- Single resolver service reads existing tables: `leads`, `closures` (deals), `sub_deals`, `clients`, `client_contacts`, `prospects`, `cost_sheets`, `cost_sheet_items`, `services`, `tenant_organization_profile`.

**AI Generation (Lovable AI — google/gemini-3-flash-preview)**
- Generate: Executive Summary, Business Objective, Expected Outcomes, Key Benefits, Project Scope, Feature Descriptions, Commercial Notes, Implementation Plan.
- One "Improve this section" button per block. All editable.
- Tracked in `ai_usage_logs`.

**Phase 1 deliverables**
- DB migration: new `proposals_v2`, `proposal_sections`, `proposal_line_items`, `proposal_phases`, `proposal_pricing_options`, `proposal_versions`. RLS + GRANTs per project rules.
- Wizard UI under `src/pages/proposals/v2/` and `src/components/proposals/v2/`.
- Edge function `proposal-ai-generate` for section generation.
- Replace launcher entry for "Proposals" to point at v2.

---

## Phase 2 — New Branded PDF + Templates + Portal

**PDF Engine** — new `proposalPdfEngine.ts` (jsPDF + html2canvas, follows existing engine standards: 2.5x scale, 8-row chunk, 60% page threshold).

Cover, Executive Summary, Client Details, Project Overview, Features (grouped by module: CRM/ITSM/HRMS/ERP/Projects/Marketing/Assets/Recruitment), Scope of Work, Tech Stack, Phases (timeline graphic), Implementation Plan, Pricing tables, Optional Pricing comparison, Commercial Terms, T&C, Risk & Assumptions, Team Structure, Signature page.

Cover & section design: modern cover with brand colors, section banners, icons, color-coded sections, page numbering, watermark when Draft, QR code → portal link, digital signature area.

**11 Templates** as section-presets + cover variants:
Software Development · CRM · ERP · ITSM · Cloud Services · Cyber Security · Managed Services · Consulting · Training · AMC · Recruitment.

Each template = default sections + tech-stack defaults + T&C defaults + cover style.

**Customer Portal View**
- Public route `/p/:token` (already have patterns in `portal_*` tables).
- Shareable signed link with view tracking.
- Accept / Reject / Request Changes buttons.

**DOCX export** — `docx` npm package, one-shot render from same section model.

---

## Phase 3 — Approval Workflow + E-signature

**Workflow states:** Draft → Internal Review → Management Approval → Customer Shared → Customer Accepted / Rejected → Won / Lost. Reuses `proposal_approvals` + new `proposal_workflow_events`.

**E-signature**
- Reuse `proposal_esign` + `document_signatures` tables.
- OTP approval via existing `client-otp` edge function.
- Email approval link.
- Customer + Company signature blocks on PDF.

**Notifications** — email + in-app on each state change using existing branded email engine.

---

## Technical Notes (for engineers)

- **Tenant isolation:** every new table has `tenant_id`, uses `useTenantFilter` hook + RLS via `has_role` / `is_same_tenant`.
- **Permissions:** gated via `useUnifiedAccess`. Field-level via `FieldGuard`.
- **State:** `useOptimisticMutation` for line-item edits; `react-query` cache invalidation by ID.
- **Math:** reuses existing quotation calc sequence (Line Total → Line Discount → Net → Subtotal → Overall Discount → Tax → Grand Total), integer rounding.
- **Old builder migration:** read-only adapter that loads existing `proposals` into v2 viewer; new edits force convert.
- **Memory updates:** I'll update `mem://features/finance/enterprise-proposal-and-quotation-system` after Phase 1 ships.

---

## What I'll do right after you approve

Start Phase 1 only:
1. DB migration for `proposals_v2` and child tables.
2. Wizard skeleton + Step 1 (Client) + Step 5 (Pricing) wired to live data.
3. `proposal-ai-generate` edge function.
4. Replace launcher entry → v2.

Phases 2 and 3 begin only after you've reviewed Phase 1 in the preview.
