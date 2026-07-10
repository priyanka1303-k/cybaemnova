
CREATE TABLE public.inventory_alert_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL UNIQUE,
  threshold integer NOT NULL DEFAULT 5,
  email_enabled boolean NOT NULL DEFAULT false,
  recipient_emails text[] NOT NULL DEFAULT '{}',
  last_notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory_alert_settings TO authenticated;
GRANT ALL ON public.inventory_alert_settings TO service_role;

ALTER TABLE public.inventory_alert_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members view inventory alert settings"
  ON public.inventory_alert_settings FOR SELECT TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Managers manage inventory alert settings"
  ON public.inventory_alert_settings FOR ALL TO authenticated
  USING (
    tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.is_manager_role(auth.uid())
  )
  WITH CHECK (
    tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.is_manager_role(auth.uid())
  );

CREATE TRIGGER trg_inventory_alert_settings_updated_at
  BEFORE UPDATE ON public.inventory_alert_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.inventory_export_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  user_email text NOT NULL,
  filters jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending',
  row_count integer,
  file_path text,
  download_url text,
  error text,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX idx_inventory_export_jobs_tenant ON public.inventory_export_jobs(tenant_id, created_at DESC);
CREATE INDEX idx_inventory_export_jobs_user ON public.inventory_export_jobs(user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory_export_jobs TO authenticated;
GRANT ALL ON public.inventory_export_jobs TO service_role;

ALTER TABLE public.inventory_export_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own inventory export jobs"
  ON public.inventory_export_jobs FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR (
      tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
      AND public.is_manager_role(auth.uid())
    )
  );

CREATE POLICY "Users create own inventory export jobs"
  ON public.inventory_export_jobs FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE TRIGGER trg_inventory_export_jobs_updated_at
  BEFORE UPDATE ON public.inventory_export_jobs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
