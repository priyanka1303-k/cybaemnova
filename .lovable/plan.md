# Zoho People Sync Integration

Two-way sync of **employees** and **attendance/leave** between Lovable and Zoho People, gated by OAuth (Client ID + Secret).

## What gets built

### 1. Database (migration)
New table `zoho_people_connections` (per tenant):
- `tenant_id`, `client_id`, `client_secret` (encrypted), `data_center` (`com`/`in`/`eu`/`com.au`)
- `access_token`, `refresh_token`, `token_expires_at`
- `is_enabled`, `auto_sync_employees`, `auto_sync_attendance`, `sync_interval_minutes`
- `last_employee_sync_at`, `last_attendance_sync_at`, `last_error`
- RLS: tenant admins/HR only.

New table `zoho_people_sync_logs`:
- `connection_id`, `entity_type` (employee/attendance/leave), `direction` (pull/push), `status`, `records_processed`, `records_created`, `records_updated`, `error_message`, `started_at`, `completed_at`.

Add `zoho_employee_id` column to existing `employees` table (unique per tenant) for mapping.

### 2. Edge functions
- `zoho-people-oauth-callback` — handles redirect from Zoho, exchanges code for tokens, stores refresh_token.
- `zoho-people-sync` — POST `{connectionId, mode: 'employees'|'attendance'|'all', direction: 'pull'|'push'|'both'}`. Refreshes access token via refresh_token, calls Zoho People API (`/api/forms/employee/getRecords`, `/api/attendance/getUserReport`), upserts into `employees` / `attendance_records`, and pushes new local employees back to Zoho. Writes to `zoho_people_sync_logs`.
- `zoho-people-test` — verifies stored credentials with a lightweight Zoho call.

Secrets stored at tenant-level row, not workspace env (multi-tenant safe).

### 3. UI
**Two entry points** sharing the same component `ZohoPeoplePanel.tsx`:
- `src/components/settings/sections/IntegrationsSection.tsx` — new "Zoho People" tab next to Email/Telephony.
- HR module settings (existing HR settings page) — embedded "Zoho People Sync" card.

Panel sections:
1. **Connection** — Client ID, Client Secret, Data Center select, "Connect" button (kicks off OAuth in popup), connection status badge, Test/Disconnect.
2. **Sync settings** — toggles for auto-sync employees/attendance, interval selector.
3. **Manual sync** — buttons "Pull Employees Now", "Push Employees Now", "Pull Attendance (last 7 days)" with progress + toast.
4. **Sync history** — table of last 20 runs from `zoho_people_sync_logs` (entity, direction, status, counts, time).

### 4. Hook
`src/hooks/useZohoPeopleSync.ts` — fetches connection, mutations to save/test/disconnect, invoke sync function, query sync logs.

## Technical notes
- Zoho OAuth scopes: `ZohoPeople.employee.ALL`, `ZohoPeople.attendance.ALL`, `ZohoPeople.leave.READ`.
- Redirect URI: `https://<project>.supabase.co/functions/v1/zoho-people-oauth-callback`.
- Field mapping (employee): `EmployeeID` → `employee_code`, `FirstName`+`LastName` → `name`, `EmailID` → `email`, `Mobile` → `phone`, `Department` → `department`, `Designation` → `designation`, `DateOfJoining` → `joining_date`.
- Attendance pull: stores `check_in`/`check_out` per `employee_id` per date into existing `attendance_records` (deduped on `employee_id + date`).
- Token refresh: each sync call refreshes if `token_expires_at < now() + 5min`.
- No automated cron in v1 — manual + on-demand. (Cron can be added later via pg_cron if requested.)

## Out of scope (v1)
- Performance reviews / goals sync
- Payroll
- Cron-driven background sync (manual only for now)
- Bidirectional attendance push (pull only; push of attendance to Zoho is rarely needed)

Approve to build it.
