
-- Monitored devices table for device onboarding
CREATE TABLE public.monitored_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) NOT NULL,
  device_name TEXT NOT NULL,
  ip_address TEXT,
  device_type TEXT NOT NULL DEFAULT 'server',
  os_type TEXT,
  client_id UUID,
  asset_id UUID,
  status TEXT NOT NULL DEFAULT 'pending',
  monitoring_method TEXT NOT NULL DEFAULT 'agent',
  api_key TEXT,
  snmp_community TEXT,
  snmp_version TEXT DEFAULT 'v2c',
  threshold_cpu NUMERIC DEFAULT 90,
  threshold_ram NUMERIC DEFAULT 85,
  threshold_disk NUMERIC DEFAULT 85,
  metrics_enabled JSONB DEFAULT '{"cpu": true, "ram": true, "disk": true, "uptime": true}'::jsonb,
  last_metric_at TIMESTAMPTZ,
  last_cpu NUMERIC,
  last_ram NUMERIC,
  last_disk NUMERIC,
  last_uptime_hours NUMERIC,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

ALTER TABLE public.monitored_devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "monitored_devices_select" ON public.monitored_devices FOR SELECT TO authenticated USING (true);
CREATE POLICY "monitored_devices_insert" ON public.monitored_devices FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "monitored_devices_update" ON public.monitored_devices FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- Monitoring metrics log
CREATE TABLE public.monitoring_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id UUID REFERENCES public.monitored_devices(id) ON DELETE CASCADE NOT NULL,
  tenant_id UUID REFERENCES public.tenants(id) NOT NULL,
  cpu_usage NUMERIC,
  ram_usage NUMERIC,
  disk_usage NUMERIC,
  uptime_hours NUMERIC,
  extra_metrics JSONB,
  recorded_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.monitoring_metrics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "monitoring_metrics_select" ON public.monitoring_metrics FOR SELECT TO authenticated USING (true);
CREATE POLICY "monitoring_metrics_insert" ON public.monitoring_metrics FOR INSERT TO authenticated WITH CHECK (true);
