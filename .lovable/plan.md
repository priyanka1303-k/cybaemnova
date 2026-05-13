# Intelligent Sales Costing & Pricing Engine

Build a costing/pricing workspace that pulls requirements from Leads/Prospects/Deals, computes cost → margin → recommended price, integrates with Quotations & Proposals, and enforces margin-based approvals. Reuses existing `useAIPricing`, `usePricingGuardrails`, `useTaxRules`, and `quotationCalculations.ts`.

## 1. Database (single migration)

New tables (all tenant-scoped, RLS via `useTenantFilter` + `has_role`):

- **`pricing_library`** — reusable cost catalog
  - `category` enum: `manpower | hardware | software | cloud | support | amc | licensing | travel | other`
  - `name`, `unit` (hour/month/license/unit), `default_cost`, `default_markup_percent`, `currency`, `vendor`, `notes`, `is_active`
- **`cost_sheets`** — main workspace record
  - `source_type` (lead/prospect/deal/manual), `source_id`, `client_id`, `service_category_id`, `industry`, `region`, `customer_size`
  - `currency`, `total_cost`, `total_markup`, `margin_percent`, `tax_percent`, `discount_percent`, `recommended_price`, `final_price`
  - `status` (`draft|pending_approval|approved|rejected|converted`), `approval_required`, `approved_by`, `approved_at`, `rejection_reason`
  - `quotation_id` nullable, `proposal_id` nullable
- **`cost_sheet_items`** — line items
  - `cost_sheet_id`, `library_item_id` nullable, `category`, `description`, `quantity`, `unit_cost`, `markup_percent`, `line_cost`, `line_price`, `notes`
- **`margin_rules`** — thresholds
  - `service_category_id` nullable, `industry` nullable, `min_margin_percent`, `recommended_margin_percent`, `requires_approval_below`, `approval_role`, `is_active`
- **`pricing_recommendations`** — AI/historical suggestions cache
  - `cost_sheet_id`, `source` (`historical|ai|market`), `recommended_price`, `confidence_percent`, `reasoning`, `similar_deals_count`, `avg_won_price`, `win_rate`
- **`proposal_cost_mapping`** — link cost-sheet sections to proposal sections
  - `cost_sheet_id`, `proposal_id`, `section_id` nullable, `mapping_type` (`pricing_table|scope_pricing|summary`)

Reuse existing `service_pricing_guardrails` for min/max guards.

## 2. Hooks

- `useCostSheets.ts` — list/get/create/update/delete + status transitions
- `useCostSheetItems.ts` — CRUD line items with auto-recalc
- `usePricingLibrary.ts` — catalog CRUD, search by category
- `useMarginRules.ts` — CRUD + `getApplicableRule(serviceId, industry)`
- `usePricingRecommendations.ts` — fetch historical (won deals same industry/category/region) + AI (reuse `useAIPricing`)
- `useCostSheetCalculations.ts` — pure calc helper (sum costs, apply markup, discount, tax → recommended/final)

## 3. Calculation engine (`src/lib/pricing/costEngine.ts`)

Sequence (mirrors quotation engine):
1. Line cost = qty × unit_cost
2. Line price = line_cost × (1 + markup%)
3. Total cost = Σ line_cost; Total price = Σ line_price
4. Apply overall discount % → after_discount
5. Apply tax % (via `useTaxRules`) → grand_total
6. Margin % = (grand_total − total_cost) / grand_total × 100
7. Flag `approval_required` if margin < `margin_rules.requires_approval_below`

## 4. UI — new module under Sales

Route `/sales/pricing-engine` (sidebar entry under Sales group).

**`CostingPricingEngine.tsx`** — tabs:
- **Cost Sheets** — list with filters (source, status, margin, client), KPI cards (Draft/Pending/Approved/Avg Margin), bulk approve.
- **Pricing Library** — catalog grid grouped by category, inline edit, import from CSV.
- **Margin Rules** — table editor (service × industry × min/recommended/approval role).
- **Recommendations** — historical-won table + AI-suggested prices for current draft sheets.

**`CostSheetEditor.tsx`** (drawer/page):
- Header: source picker (Lead/Prospect/Deal autocomplete) → auto-fills client/industry/region/service.
- Left: 8 category accordions (Manpower, Hardware, Software, Cloud, Support, AMC, Licensing, Travel) with "Add from library" + free-form rows.
- Right: live summary panel — Total Cost, Markup, Discount, Tax, Recommended Price, **Margin gauge** (red < min, amber < recommended, green ≥ recommended), Guardrail badge, AI Suggestion card with Accept button, Historical comparison ("12 similar deals avg ₹X, win rate 68%").
- Footer: Save Draft · Request Approval · Convert to Quotation · Convert to Proposal Section.

**`MarginApprovalDialog.tsx`** — manager-only; approve/reject with notes; writes audit row.

**Integration buttons** in existing `Quotations.tsx` and proposal workspace: "Import from Cost Sheet" → pulls items into quotation line items via `quotationCalculations`.

## 5. Approval workflow

- On submit, if `margin_percent < margin_rules.requires_approval_below` → status `pending_approval`, notify role from `approval_role` via existing `moduleNotifications`.
- Approved sheets unlock "Convert to Quotation/Proposal".
- Rejected sheets return to draft with reason visible.

## 6. AI & Market Rate

- Reuse `ai-pricing-advisor` edge function via `useAIPricing.getRecommendation` — feed service, industry, region, deal_size, currency.
- Historical query: SELECT from `deals` (status='won') joined with `quotations` filtered by same `service_category_id` + industry/region; aggregate avg/min/max/win-rate.
- Both surface as cards in editor + persisted to `pricing_recommendations`.

## 7. Files to create

- `supabase/migrations/<ts>_pricing_engine.sql` (5 tables + RLS + indexes)
- `src/hooks/useCostSheets.ts`, `useCostSheetItems.ts`, `usePricingLibrary.ts`, `useMarginRules.ts`, `usePricingRecommendations.ts`
- `src/lib/pricing/costEngine.ts`
- `src/pages/CostingPricingEngine.tsx`
- `src/components/pricing-engine/CostSheetEditor.tsx`, `CostSheetList.tsx`, `PricingLibraryTab.tsx`, `MarginRulesTab.tsx`, `RecommendationsTab.tsx`, `MarginGauge.tsx`, `MarginApprovalDialog.tsx`, `ImportFromCostSheetDialog.tsx`

## 8. Files to edit

- `src/App.tsx` — add `/sales/pricing-engine` route
- `src/components/layout/Sidebar.tsx` — add nav entry under Sales
- `src/integrations/supabase/types.ts` — auto-regen after migration
- `src/pages/finance/Quotations.tsx` — "Import from Cost Sheet" action
- proposal workspace — same import action

## Technical notes

- All amounts stored as integers (paise/cents) per project finance rule.
- Tenant isolation via `useTenantFilter` on every query.
- Soft-delete via `deleted_at` on cost_sheets.
- Optimistic updates via `useOptimisticMutation`.
- Access: Sales/Founder/Admin can create; manager-role required for approval (via `isManagerRole`); finance masking respected on revenue display.

Confirm to proceed with the migration.
