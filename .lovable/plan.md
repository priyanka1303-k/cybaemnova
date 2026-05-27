# Cybaem Nova — Enterprise UI/UX Redesign Plan

**Direction:** Dual theme — Notion Warm (light) + Indigo/Purple Enterprise (dark). Workspace-accent color system layered on top. Space Grotesk + DM Sans typography (kept).

**Approach:** Phased, one phase per turn. Each phase ships polished, regression-safe work. Frontend/presentation only unless noted.

---

## Phase 1 — Foundation tokens (next turn)
Build the design-token backbone everything else depends on.
- Expand `index.css`:
  - Light: keep Notion Warm canvas, refine surfaces, add `--surface-1/2/3`, `--ring-glow`, gradient tokens (`--gradient-primary`, `--gradient-mesh`, `--gradient-kpi-*`).
  - Dark: new Indigo/Purple palette — bg `#0B0B1A`, surface `#12122A`, primary `#6366F1` (Indigo 500), accent `#A855F7` (Purple 500), ink `#E6E6F2`. Rich shadows with indigo glow.
  - Workspace accent tokens: `--ws-crm` (blue), `--ws-sales` (indigo), `--ws-itsm` (orange), `--ws-hrms` (green), `--ws-recruit` (purple), `--ws-finance` (emerald), `--ws-projects` (cyan), `--ws-intelligence` (violet).
  - Shadow scale (sm→2xl) + colored glow shadows.
  - Radius scale, motion timing tokens.
- `tailwind.config.ts`: expose new tokens (workspace colors, gradients via `backgroundImage`, glow shadows).
- Add `<ThemeProvider>` + theme toggle (already partially present — wire to header).
- No component changes yet beyond theme toggle.

## Phase 2 — Global shell polish
- Header: floating glass header, workspace breadcrumb chip (color-coded), refined ⌘K search, notification bell with unread dot, theme toggle, user menu.
- Sidebar: per-workspace accent stripe + icon tint, collapsed mini variant polish, hover/active glow, favorites & recent sections, notification badges on items.
- Workspace switcher launcher (⌘.): redesign as Raycast-style grid with accent color tiles.

## Phase 3 — KPI cards + Dashboard hierarchy
- New `<KpiCard>` variant: gradient bg by tone, trend chip, mini sparkline (recharts), icon tile, hover lift.
- Refactor `KPICard.tsx` + `incentives/v2/KPI.tsx` to share the new component.
- `UnifiedDashboard` hierarchy: hero KPI row (4 cards) → primary charts (revenue, pipeline) → secondary widgets grid → activity/AI rail.
- Add `<SectionHeader>` with title, subtitle, action slot.

## Phase 4 — Charts & visual analytics pass
- Standard recharts theme (axis, grid, tooltip) using tokens.
- Reusable: `<LineTrend>`, `<BarCompare>`, `<DonutBreakdown>`, `<FunnelChart>`, `<Heatmap>`.
- Apply to CRM/ITSM/HR/Finance dashboards.

## Phase 5 — Tables & list UX
- Sticky headers, density toggle, saved views chip bar, row hover quick-actions, inline status chips, empty states.
- View switcher: Table / Kanban / Calendar / Timeline where applicable.

## Phase 6 — Command bar + AI surface
- ⌘K palette: groups (Navigate / Create / AI / Recent), keyboard hints, AI suggestion section.
- Floating AI assistant dock (collapsible) with contextual cards.

## Phase 7 — Workspace dashboards (CRM → ITSM → HR → Finance → Projects)
- One workspace per turn. Each gets dedicated hero, pipeline visual, KPIs, activity feed, AI insights, color identity.

## Phase 8 — Mobile responsive pass
- Bottom nav polish, card views, touch targets, mobile dashboard variants.

## Phase 9 — Micro-interactions & polish
- Skeleton loaders, page transitions, hover/focus states audit, motion timing consistency, empty-state illustrations.

---

## Guardrails
- Never hardcode colors in components — semantic tokens only.
- No business logic changes; presentation only unless user explicitly requests.
- Each phase is independently shippable, no broken intermediate states.
- Preserve existing memory rules (tenant isolation, RLS, A4 document constraints, etc.).
