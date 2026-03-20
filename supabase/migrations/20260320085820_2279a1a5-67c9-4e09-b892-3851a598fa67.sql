
-- Monitoring logs table for storing agent-submitted metrics
CREATE TABLE public.monitoring_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  server_id UUID REFERENCES public.it_server_monitors(id) ON DELETE SET NULL,
  cpu_usage NUMERIC DEFAULT 0,
  ram_usage NUMERIC DEFAULT 0,
  disk_usage NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'healthy',
  payload JSONB DEFAULT '{}',
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.monitoring_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for monitoring_logs" ON public.monitoring_logs
  FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE INDEX idx_monitoring_logs_tenant ON public.monitoring_logs(tenant_id);
CREATE INDEX idx_monitoring_logs_asset ON public.monitoring_logs(asset_id);
CREATE INDEX idx_monitoring_logs_recorded ON public.monitoring_logs(recorded_at DESC);
