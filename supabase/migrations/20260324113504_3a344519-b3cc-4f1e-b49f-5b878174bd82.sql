
-- Agent versions table for auto-update system
CREATE TABLE public.agent_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL,
  platform text NOT NULL DEFAULT 'all',
  download_url_linux text,
  download_url_windows text,
  changelog text,
  is_latest boolean DEFAULT false,
  min_required_version text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Agent installations tracking
CREATE TABLE public.agent_installations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  device_id uuid REFERENCES public.monitored_devices(id) ON DELETE CASCADE NOT NULL,
  agent_version text,
  hostname text,
  mac_address text,
  os_name text,
  os_version text,
  install_method text DEFAULT 'manual',
  last_heartbeat_at timestamptz,
  last_update_check_at timestamptz,
  auto_update_enabled boolean DEFAULT true,
  config_path text,
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(device_id)
);

-- Add agent_version column to monitored_devices
ALTER TABLE public.monitored_devices
  ADD COLUMN IF NOT EXISTS agent_version text,
  ADD COLUMN IF NOT EXISTS hostname text,
  ADD COLUMN IF NOT EXISTS mac_address text,
  ADD COLUMN IF NOT EXISTS os_version text,
  ADD COLUMN IF NOT EXISTS auto_registered boolean DEFAULT false;

-- RLS
ALTER TABLE public.agent_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_installations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read agent versions" ON public.agent_versions FOR SELECT USING (true);
CREATE POLICY "Admins manage agent versions" ON public.agent_versions FOR ALL USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'tenant_admin'))
);

CREATE POLICY "Tenant users can view agent installations" ON public.agent_installations FOR SELECT USING (
  tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
);
CREATE POLICY "Tenant users can manage agent installations" ON public.agent_installations FOR ALL USING (
  tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
);
