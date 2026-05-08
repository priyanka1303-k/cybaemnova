## Finance & Billing — Premium UI/UX Redesign Plan

A focused, shippable redesign that aligns with the existing Indigo / Electric Purple / Deep Navy palette, Plus Jakarta Sans typography, and shadcn-based component system. We'll work in 4 phases so each lands clean and reviewable instead of a single mega-rewrite.

### Scope of this plan
Visual + interaction redesign of the existing Finance module routes only:
`/finance` (Dashboard), `quotations`, `sales-orders`, `invoices`, `payments`, `subscriptions`, `recurring`, `proforma`, `credit-notes`, `expenses`, `tax`, `ledger`, `reports`, `portal`.

No schema changes. No new business logic. No new AI endpoints in this round (UI-only AI insight slots will surface placeholder data from existing tables; wiring to Lovable AI gateway is a separate follow-up if you want it).

---

### Shared foundation (built once, reused everywhere)

**1. New layout shell — `FinanceLayout` v2**
- Glass top bar with module title, breadcrumb, global finance search (⌘K-style), date-range chip, currency chip.
- Sticky icon-rail sub-nav (replaces current horizontal text tabs) — collapses to icons on scroll, expands on hover. Groups: Sales (Quotes/SO/Invoices), Recurring (Subs/Recurring/Proforma/Credit), Money (Payments/Expenses/Ledger), Insights (Reports/Tax), Portal.
- Right-side slide-over `AIInsightDrawer` (floating button, bottom-right). UI shell only this round.

**2. Reusable enterprise components (`src/components/finance/ui/`)**
- `KPIWidget` — animated counter, sparkline, trend pill, drill link.
- `FinanceCard` — glass surface, soft shadow, gradient accent border on hover.
- `SmartTable` — sticky header, column pinning, saved views, inline status chip, row hover quick-actions, bulk-action floating bar, keyboard nav.
- `SmartFilterPanel` — chip-based multi-filter with date/status/owner/amount range, saved view persistence in localStorage per-route.
- `StatusChip` — semantic tokens for draft/sent/viewed/paid/partial/overdue/disputed/cancelled.
- `PaymentTimeline` — vertical timeline of events on an invoice/SO.
- `RevenueChart` — recharts line/area with theme-aware gradients.
- `FloatingActionBar` — sticky bottom bar for editors (Save Draft / Send / Convert).
- `AIInsightCard` — gradient border, lightbulb icon, suggested action button.
- `LivePreviewPane` — right-side A4 preview used by Quote/Invoice editors.

**3. Design tokens (additions in `index.css` only — no hard-coded colors)**
- `--finance-surface`, `--finance-surface-elevated`, `--finance-glass` (HSL with alpha).
- `--gradient-revenue`, `--gradient-collected`, `--gradient-overdue`, `--gradient-ai`.
- `--shadow-finance-card`, `--shadow-finance-float`.
- All values defined in light + dark variants. No new files outside tokens + components.

**4. Motion**
- `framer-motion` for KPI count-up, drawer slide, card hover lift, chart mount fade.
- Respect `prefers-reduced-motion`.

---

### Phase 1 — Foundation + Dashboard
1. Add tokens to `src/index.css`.
2. Build the 10 reusable components above (UI-only, props-driven, no fetching inside).
3. Rebuild `FinanceLayout` with glass top bar + icon rail.
4. Rebuild `FinanceDashboard`:
   - Top row: 4 hero KPIs (Revenue MTD, Pending Collections, Overdue, Active Subscriptions) — animated counters + sparklines.
   - Left column: revenue trend (12-month area chart), cash-flow stacked bars.
   - Center: invoice status donut + aging bucket bars + overdue heatmap (calendar grid).
   - Right column: AI Insights stack, Pending Approvals list, Top Customers, Recent Activity stream.
   - Drag-to-reorder rows persisted in localStorage.

### Phase 2 — Documents (Quotations, Sales Orders, Invoices, Proforma, Credit Notes)
- List pages: switch to `SmartTable` with saved views, status chips, row quick-actions (View / PDF / Duplicate / Convert), bulk bar.
- Editors: 3-pane split — left (Customer + meta), center (line-item editor with inline totals + drag rows), right (`LivePreviewPane` A4). Sticky `FloatingActionBar` at bottom.
- Inline GST/CGST/SGST/IGST recompute on every keystroke; tax breakdown drawer.
- AI insight slot in right pane (UI only).

### Phase 3 — Money (Payments, Expenses, Ledger, Subscriptions, Recurring)
- Payments: timeline-first view with reconciliation cards, payment-method chips, allocation visualization.
- Subscriptions: card grid with MRR/ARR/churn KPIs, lifecycle pill, upcoming renewals strip.
- Recurring: schedule cards with "next run" countdown and Run-Now action.
- Expenses: same `SmartTable` pattern + category donut header.
- Ledger: customer picker → timeline with running balance, expandable transaction cards, statement export button.

### Phase 4 — Reports, Tax, Portal Admin
- Reports hub: card grid of report types, each opens a drill-down view with chart + filters + export center.
- Tax Center: GST summary KPIs, HSN/SAC chip cloud, rate cards.
- Portal Admin: token cards with copy/regenerate, last-viewed badge.

---

### Technical details (non-technical readers can skip)

**Files created**
```
src/components/finance/ui/
  KPIWidget.tsx
  FinanceCard.tsx
  SmartTable.tsx
  SmartFilterPanel.tsx
  StatusChip.tsx
  PaymentTimeline.tsx
  RevenueChart.tsx
  FloatingActionBar.tsx
  AIInsightCard.tsx
  LivePreviewPane.tsx
  AIInsightDrawer.tsx
src/lib/finance/savedViews.ts        // localStorage helpers
src/lib/finance/format.ts            // INR/percent/date formatters
```

**Files modified**
```
src/index.css                                   // new finance tokens (light + dark)
src/components/finance/FinanceLayout.tsx        // new shell
src/pages/finance/*.tsx                          // refactored to use new components
```

**Conventions enforced**
- All colors via HSL semantic tokens; zero `text-white`/`bg-black`/hex.
- Tenant isolation preserved — no changes to `useTenantFilter` or hooks.
- Permissions preserved — no changes to `ProtectedRoute` or role allowlists.
- Charts via existing `recharts` (already in deps); animations via `framer-motion`.
- Dark mode tested for every new surface.

**Out of scope (call out separately if you want them)**
- Backend AI endpoints (overdue prediction, follow-up suggestions, fraud scoring).
- Drag-drop dashboard persistence to DB (we use localStorage in Phase 1).
- New PDF templates (we render existing template inside `LivePreviewPane`).
- Mobile bottom-nav for Finance (current `MobileBottomNav` continues to work).
- Recurring/subscription business logic changes.

---

### Suggested sequence
Approve this plan → I ship **Phase 1 (Foundation + Dashboard)** in one pass so you can see and judge the new visual language before we apply it across all 14 sub-pages. Then Phase 2, 3, 4 in subsequent turns.

Reply **"go phase 1"** to start, or tell me which phases to merge / drop / reorder.