# Nova – Role-Based Workspace Redesign

## Goal
Every user lands in a workspace tailored to their **role + department + permissions**: dedicated dashboard, navigation, widgets, reports, and data scope. Engineers never see Sales/Finance; Sales never see Engineer queues; etc.

## Architecture

```text
Login
  └── useUnifiedAccess (existing SSOT)
        ├── primaryWorkspace(role, department, permissions)
        └── WorkspaceRouter
              ├── /workspace/engineer    → EngineerWorkspace
              ├── /workspace/service-mgr → ServiceManagerWorkspace
              ├── /workspace/sales       → SalesWorkspace
              ├── /workspace/hr          → HRWorkspace
              ├── /workspace/finance     → FinanceWorkspace
              ├── /workspace/management  → ManagementWorkspace
              └── /workspace/admin       → AdminWorkspace
        └── WorkspaceSwitcher (if user has multiple roles)
```

Each workspace = **Sidebar config + Dashboard layout + Allowed routes + Allowed widgets**, all driven by one declarative registry: `src/workspaces/registry.ts`.

## Phased Delivery

### Phase 1 — Foundation (this iteration)
1. **Workspace registry** (`src/workspaces/registry.ts`)
   - One object per role: `{ id, label, defaultRoute, navItems[], widgets[], reports[] }`.
2. **`useWorkspace()` hook** — resolves the active workspace from the user's roles/department using existing `useUnifiedAccess` + `useAuth`. Persists last-active workspace for multi-role users.
3. **`<WorkspaceGuard>`** route wrapper — blocks direct URL access to routes outside the workspace's allowed list; shows a friendly "Not available for your role" screen instead of leaking pages.
4. **`<WorkspaceSwitcher>`** in the top bar — only renders when the user has 2+ eligible workspaces.
5. **Sidebar rewrite** to consume `useWorkspace().navItems` instead of the giant per-role whitelist; legacy `defaultNavByRole` becomes the seed for the registry.

### Phase 2 — Engineer Workspace (the highest-priority pain point)
1. New page `src/pages/workspaces/EngineerDashboard.tsx` with widgets:
   - **My Assigned Tickets** (primary, full-width) — ticket #, client, priority, status, SLA remaining, due date, row actions: Update / Resolve / Escalate / Schedule Visit.
   - **My Tickets stats** — Open, Pending, Escalated, SLA Risk, Today's.
   - **Visit Management** — Today's, Upcoming, Check-In Required.
   - **Performance** — Tickets closed, Avg resolution, SLA compliance, Customer ratings.
   - **Quick Actions** — Update Ticket, Start Visit, Check-In, Submit MOM, Escalate.
2. Engineer nav (only): Dashboard, My Tickets, Visits, Assets, Knowledge Base, Timesheet, Profile.
3. Data scope: queries filter `assigned_to = auth.uid()` OR `support_ticket_assignees.user_id = auth.uid()` via existing RLS — verified with a small `useEngineerTickets` hook.

### Phase 3 — Service Manager, Sales, HR, Finance, Management, Admin workspaces
Same pattern, one workspace at a time, each with the widgets listed in the brief.

### Phase 4 — Reports & Global Search scoping
- Reports menu filtered by `workspace.reports[]`.
- Global search backend filter scoped by workspace data rules (engineer → own tickets/visits/assets only).

### Phase 5 — Admin configurator
- Settings page to edit per-role workspace layout (which widgets appear, order, default route). Stored in `tenant_workspace_layouts` table.

## Files / Areas Touched

- **New:** `src/workspaces/registry.ts`, `src/workspaces/useWorkspace.ts`, `src/components/workspace/WorkspaceGuard.tsx`, `src/components/workspace/WorkspaceSwitcher.tsx`, `src/pages/workspaces/EngineerDashboard.tsx` (Phase 2), one dashboard per role (Phase 3).
- **Modified:** `src/components/layout/Sidebar.tsx` (consume registry), `src/App.tsx` (root redirect to workspace default route + guard), `src/pages/Dashboard.tsx` (delegate to workspace dashboard).
- **DB (Phase 5 only):** new `tenant_workspace_layouts` table with RLS.

## What "Done" Looks Like
- Pushkar (Technical Engineer) logs in → lands on Engineer Dashboard, sees **My Assigned Tickets** prominently, sidebar shows only engineer modules; CRM/Finance/Recruitment are hidden AND blocked if URL-typed.
- A Sales Executive logs in → Sales dashboard, sales nav, no ITSM modules.
- A Manager with Engineer+Manager roles sees a workspace switcher in the top bar.

## Decision Needed Before I Start

This touches ~15-25 files and adds a new architectural primitive (workspaces). Two questions:

1. **Scope of this iteration** — should I deliver Phases 1+2 now (foundation + Engineer workspace, which directly fixes Pushkar's empty Tickets screen), and defer Phases 3-5 to follow-up requests? Or do you want all 7 workspaces in one go (much larger change)?
2. **Workspace switcher placement** — top header dropdown (recommended, like Linear/Notion) or sidebar footer?
