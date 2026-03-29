
DO $$
DECLARE
  tenant_ids uuid[] := ARRAY[
    '7890b6af-5629-4d4a-ad13-b941bf7ee6d5'::uuid,
    '935f3e12-ce99-4a18-ba23-5165dfb4d4a0'::uuid,
    '65c4d43f-896d-4a4f-8fad-ab8c9539f509'::uuid,
    'eefd4084-314a-4521-a500-d65836b892aa'::uuid,
    'e4674724-8e74-4c31-acc2-6b51e3e781bd'::uuid
  ];
  tbl record;
BEGIN
  -- Delete from ALL tables that reference tenants
  FOR tbl IN
    SELECT conrelid::regclass::text AS t, a.attname AS col
    FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
    WHERE c.confrelid = 'public.tenants'::regclass AND c.contype = 'f'
  LOOP
    EXECUTE format('DELETE FROM %s WHERE %I = ANY($1)', tbl.t, tbl.col) USING tenant_ids;
  END LOOP;

  -- Delete from tables with tenant_id but no FK (safe cleanup)
  DELETE FROM public.profiles WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.chat_messages WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.chat_attachments WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.ai_prospect_outreach WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.ai_prospect_intent_signals WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.ai_prospect_events WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.ai_prospect_decision_makers WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.ai_prospect_enrichment_logs WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.ai_prospects WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.closures WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.leads WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.clients WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.tasks WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.prospects WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.incentives WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.automations WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.projects WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.quotations WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.audit_logs WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.activity_logs WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.ai_insights WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.ai_configuration WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.ai_global_settings WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.ai_action_log WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.ai_override_logs WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.access_control_audit WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.access_violation_logs WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.access_lockdown_config WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.account_health WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.deletion_audit_logs WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.organization_change_logs WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.tenant_organization_settings WHERE tenant_id = ANY(tenant_ids);
  DELETE FROM public.tenant_organization_profile WHERE tenant_id = ANY(tenant_ids);

  -- Finally delete tenants
  DELETE FROM public.tenants WHERE id = ANY(tenant_ids);
END $$;
