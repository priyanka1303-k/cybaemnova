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
| `tenant_id` column **but** policies do NOT reference it (LEAK RISK) | **77** ❌ |
| `anon` write grants | 0 ✅ |

## Critical leak class

77 tables expose data across tenants because their policies use only `has_role(...)`, `user_id = auth.uid()`, or `true` — without an `AND tenant_id = <caller tenant>` clause. An admin in Tenant A can therefore read/modify data belonging to Tenant B for those tables.

Highest-impact tables in this set:
- **Finance:** `invoices`, `invoice_audit_log`, `commission_records`, `recurring_commissions`, `incentives`, `incentive_audit_logs`, `incentive_analytics_snapshots`, `revenue_leakage_alerts`, `tenant_pricing_overrides`, `quotation_audit_log`
- **Sales activity:** `daily_call_logs`, `call_logs`, `prospect_call_history`
- **Email infra (cross-tenant data leak):** `email_messages`, `email_queue`, `email_signatures`, `email_oauth_accounts`, `email_sync_accounts`, `user_email_configs`, `domain_email_identities`, `domain_email_identity_usage_logs`, `ai_email_suggestions`
- **Roles & access:** `custom_roles`, `user_roles`, `user_secondary_roles`, `temporary_role_assignments`, `ai_user_access`
- **Audit/log trails:** `access_control_audit`, `ai_access_audit`, `ai_action_log`, `ai_override_logs`, `data_export_logs`, `data_integrity_logs`, `deletion_audit_logs`, `document_access_logs`, `dpdp_audit_logs`, `field_change_log`, `oauth_login_audit`, `ownership_change_logs`, `profile_audit_logs`, `target_audit_log`, `webhook_logs`, `chat_audit_log`
- **AI / coaching:** `ai_coaching_suggestions`, `ai_performance_predictions`, `ai_smart_filters`, `ai_usage_limits`, `ai_incentive_suggestions`
- **Other:** `chat_*` (8 tables), `note*` (7 tables), `folder_shares`, `currency_exchange_rates`, `referral_conversions`, `search_analytics`, `task_automation_rules`, `feature_usage_stats`, `checkout_sessions`, `captcha_settings`, `client_merge_history`, `user_invite_tokens`, `user_milestone_progress`, `user_notification_preferences`, `user_shortcut_preferences`, `portal_sessions`, `project_categories`

(Full list in migration `phase2_1_tenant_restrictive_policies`.)

## Remediation plan

1. **Phase 2.1 (this migration):** add one **RESTRICTIVE** RLS policy per affected table:
   ```sql
   tenant_id = public.get_user_tenant_id(auth.uid())
   OR public.has_role(auth.uid(), 'super_admin'::app_role)
   ```
   RESTRICTIVE policies AND-combine with every existing permissive policy, so all current "admin can manage" / "user can see own" rules still work — they're just clamped to the caller's tenant. Super-admins keep cross-tenant visibility.

2. **Phase 2.2:** seal `password_reset_tokens` (zero policies + RLS on = currently blocks everything; service-role edge functions remain unaffected — verify and document).

3. **Phase 2.3 (later):** add `enforce_tenant_id()` BEFORE INSERT/UPDATE trigger that auto-fills missing `tenant_id` from the caller's profile and rejects mismatches.

4. **Phase 3:** sweep edge functions using `SERVICE_ROLE_KEY` to re-apply tenant scoping in code (RLS doesn't protect service-role queries).

5. **Phase 4:** frontend hook audit + lint rule.

## Tables intentionally NOT clamped
- 51 tables without `tenant_id` (global masters like `countries_master`, `industries_master`, `plans_master`, `signal_types_master`, etc.) — these are reference data shared across tenants by design.
- `user_roles`, `user_secondary_roles` — per-user globally (a user belongs to exactly one tenant), but we still clamp because their `tenant_id` column exists and should match.

## Observations on GRANTs
The `information_schema.role_table_grants` view returned no entries for `anon/authenticated/service_role` on any table — this is because grants are inherited via `GRANT ... ON ALL TABLES IN SCHEMA public TO ...` default privileges configured at the Supabase level, not per-table. The Data API works (the app loads), so grants are effectively in place. No action needed here.
