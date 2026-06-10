
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'access_control_audit','ai_access_audit','ai_action_log','ai_coaching_suggestions',
    'ai_email_suggestions','ai_incentive_suggestions','ai_override_logs',
    'ai_performance_predictions','ai_prospect_search_history','ai_smart_filters',
    'ai_usage_limits','ai_user_access','call_logs','captcha_settings',
    'chat_actions','chat_ai_summaries','chat_attachments','chat_audit_log',
    'chat_mentions','chat_notification_prefs','chat_participants','checkout_sessions',
    'client_merge_history','commission_records','currency_exchange_rates','custom_roles',
    'daily_call_logs','data_export_logs','data_integrity_logs','deletion_audit_logs',
    'document_access_logs','domain_email_identities','domain_email_identity_usage_logs',
    'dpdp_audit_logs','email_messages','email_oauth_accounts','email_queue',
    'email_signatures','email_sync_accounts','feature_usage_stats','field_change_log',
    'folder_shares','incentive_analytics_snapshots','incentive_audit_logs','incentives',
    'invoice_audit_log','invoices','note_blocks','note_comments','note_mentions',
    'note_shares','note_versions','notes','notes_folders','oauth_login_audit',
    'ownership_change_logs','portal_sessions','profile_audit_logs','project_categories',
    'prospect_call_history','quotation_audit_log','recurring_commissions',
    'referral_conversions','revenue_leakage_alerts','search_analytics','target_audit_log',
    'task_automation_rules','temporary_role_assignments','tenant_pricing_overrides',
    'user_email_configs','user_invite_tokens','user_milestone_progress',
    'user_notification_preferences','user_roles','user_secondary_roles',
    'user_shortcut_preferences','webhook_logs'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',
                   'tenant_isolation_clamp', t);

    EXECUTE format($f$
      CREATE POLICY %I ON public.%I
      AS RESTRICTIVE
      FOR ALL
      TO authenticated
      USING (
        tenant_id::text = public.get_user_tenant_id(auth.uid())::text
        OR public.is_super_admin(auth.uid())
      )
      WITH CHECK (
        tenant_id::text = public.get_user_tenant_id(auth.uid())::text
        OR public.is_super_admin(auth.uid())
      )
    $f$, 'tenant_isolation_clamp', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS "deny_all_password_reset_tokens" ON public.password_reset_tokens;
CREATE POLICY "deny_all_password_reset_tokens"
  ON public.password_reset_tokens
  AS RESTRICTIVE
  FOR ALL
  TO authenticated, anon
  USING (false)
  WITH CHECK (false);
