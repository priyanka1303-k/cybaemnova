# Nova — App-wide UI/UX Redesign + Architecture Plan

Direction: **Vercel / shadcn slate** — neutral zinc surfaces, one blue accent (#3B82F6), Geist typography, sharp 8px-radius corners, subtle borders over shadows.

## Phase 1 — Design system (in progress, ships first)
- Swap color tokens in `src/index.css` (light + dark) to slate/zinc + single blue accent
- Replace Space Grotesk / DM Sans with **Geist Sans + Geist Mono** via `@fontsource`
- Drop Google Fonts CDN imports
- Tighten radii (`--radius` 0.5rem) and shadows (smaller, cooler)
- Re-tune workspace accents to a desaturated zinc palette + one signature hue each
- Update `tailwind.config.ts` fontFamily

Result: every page in the app re-skins automatically. Zero component logic changes.

## Phase 2 — App shell
- `MainLayout` — tighter header, breadcrumbs, command-palette button
- `Sidebar` — flatter, icon-led collapsed state, refined active indicator
- Topbar — workspace switcher, search, notifications, profile (Vercel-style compact)

## Phase 3 — Shared primitives (architecture: dedupe)
- Consolidate ~30+ ad-hoc dialogs → single `DataDialog` primitive
- Consolidate table headers / empty-states / loading skeletons
- One `PageHeader`, one `KpiCard`, one `FilterBar`, one `BulkActionBar`

## Phase 4 — Data layer (architecture: consistency) ✅
- DAL already exists (`src/lib/dal/`) with cache + offline queue
- `useOptimisticMutation` already in place
- **Added** `useTenantQuery` — canonical tenant-scoped read hook (auto enabled-gating, tenantId injection)
- **Added** `useTenantMutation` — canonical write hook with `invalidateModuleCache` + toast
- New modules MUST use `useTenantQuery` / `useTenantMutation` / `useOptimisticMutation`. Legacy hooks migrate opportunistically.

## Phase 5 — RBAC consolidation
- Single `useUnifiedAccess` is already SSOT — remove duplicate `PermissionGate`, `EnhancedFeatureGate`, `PlanFeatureGate` usages
- Centralize sidebar item gating into a `navItems.ts` config with `requiredAccess` per item
- Move `ProtectedRoute` whitelists into the same config

## Phase 6 — Performance
- Route-level `React.lazy` for every page (current `App.tsx` likely eager-imports many)
- Tree-shake `lucide-react` via per-icon imports (or `lucide-react/icons/<name>`)
- Audit large pages (`HRModule`, `ITSM`, `Finance`) for unnecessary re-renders
- Add `React.memo` + `useMemo` on heavy cards/charts
- Defer non-critical i18n/locale data

## Phase 7 — Module redesigns (one per turn)
Order: CRM → ITSM → HR → Finance → Projects → Purchase → Marketing → Settings.
Each module gets: new index page, refreshed list views, refined detail sheets, consistent action surfaces.

---
Phase 1 ships in this turn. Subsequent phases on your "go".
