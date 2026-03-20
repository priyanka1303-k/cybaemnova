
-- Create all enums safely
DO $$ BEGIN CREATE TYPE public.asset_category AS ENUM ('desktop','laptop','server','network_device','software','peripheral','mobile','other'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.asset_status AS ENUM ('available','allocated','under_maintenance','retired','disposed','lost'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.allocation_type AS ENUM ('client','employee'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.asset_condition AS ENUM ('new','good','fair','poor','damaged'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.amc_status AS ENUM ('active','expired','pending_renewal','cancelled'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.service_visit_status AS ENUM ('scheduled','in_progress','completed','cancelled','missed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.maintenance_type AS ENUM ('preventive','corrective','emergency','upgrade'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.alert_severity AS ENUM ('critical','high','medium','low','info'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.alert_status_it AS ENUM ('active','acknowledged','resolved','auto_resolved'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.monitor_status AS ENUM ('healthy','warning','critical','offline','unknown'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. Assets
CREATE TABLE IF NOT EXISTS public.assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  asset_tag TEXT NOT NULL, name TEXT NOT NULL,
  category public.asset_category NOT NULL DEFAULT 'other',
  status public.asset_status NOT NULL DEFAULT 'available',
  serial_number TEXT, vendor TEXT, model TEXT, manufacturer TEXT,
  purchase_date DATE, purchase_cost NUMERIC(12,2), warranty_expiry DATE,
  location TEXT, department TEXT, description TEXT,
  specifications JSONB DEFAULT '{}', notes TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ, UNIQUE(tenant_id, asset_tag)
);
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN CREATE POLICY "assets_sel" ON public.assets FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "assets_ins" ON public.assets FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "assets_upd" ON public.assets FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "assets_del" ON public.assets FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Allocations
CREATE TABLE IF NOT EXISTS public.asset_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
  allocation_type public.allocation_type NOT NULL,
  allocated_to_client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  allocated_to_employee_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  allocated_by UUID REFERENCES public.profiles(id),
  allocation_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_return_date DATE, actual_return_date DATE,
  condition_at_allocation public.asset_condition DEFAULT 'good',
  condition_at_return public.asset_condition, notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.asset_allocations ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN CREATE POLICY "alloc_sel" ON public.asset_allocations FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "alloc_ins" ON public.asset_allocations FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "alloc_upd" ON public.asset_allocations FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. AMC Contracts
CREATE TABLE IF NOT EXISTS public.amc_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  contract_number TEXT NOT NULL, client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  title TEXT NOT NULL, description TEXT,
  status public.amc_status NOT NULL DEFAULT 'active',
  start_date DATE NOT NULL, end_date DATE NOT NULL,
  contract_value NUMERIC(12,2) NOT NULL DEFAULT 0,
  billing_frequency TEXT DEFAULT 'monthly',
  sla_response_hours INTEGER DEFAULT 4, sla_resolution_hours INTEGER DEFAULT 24,
  covered_assets UUID[] DEFAULT '{}', terms TEXT,
  auto_renew BOOLEAN DEFAULT false, renewal_reminder_days INTEGER DEFAULT 30,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ, UNIQUE(tenant_id, contract_number)
);
ALTER TABLE public.amc_contracts ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN CREATE POLICY "amc_sel" ON public.amc_contracts FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "amc_ins" ON public.amc_contracts FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "amc_upd" ON public.amc_contracts FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 4. Service Visits
CREATE TABLE IF NOT EXISTS public.amc_service_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  contract_id UUID NOT NULL REFERENCES public.amc_contracts(id) ON DELETE CASCADE,
  visit_date DATE NOT NULL, status public.service_visit_status NOT NULL DEFAULT 'scheduled',
  engineer_id UUID REFERENCES public.profiles(id), visit_type TEXT DEFAULT 'scheduled',
  summary TEXT, issues_found TEXT, actions_taken TEXT, parts_replaced TEXT,
  cost NUMERIC(10,2) DEFAULT 0, client_feedback TEXT, next_visit_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.amc_service_visits ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN CREATE POLICY "visit_sel" ON public.amc_service_visits FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "visit_ins" ON public.amc_service_visits FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "visit_upd" ON public.amc_service_visits FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 5. Maintenance Logs
CREATE TABLE IF NOT EXISTS public.maintenance_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
  maintenance_type public.maintenance_type NOT NULL DEFAULT 'corrective',
  title TEXT NOT NULL, description TEXT,
  performed_by UUID REFERENCES public.profiles(id), vendor_name TEXT,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE, end_date DATE,
  cost NUMERIC(10,2) DEFAULT 0, parts_used TEXT, resolution TEXT,
  is_warranty_claim BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.maintenance_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN CREATE POLICY "maint_sel" ON public.maintenance_logs FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "maint_ins" ON public.maintenance_logs FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "maint_upd" ON public.maintenance_logs FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 6. Server Monitors
CREATE TABLE IF NOT EXISTS public.it_server_monitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  hostname TEXT NOT NULL, ip_address TEXT, os TEXT,
  status public.monitor_status NOT NULL DEFAULT 'unknown',
  cpu_usage NUMERIC(5,2) DEFAULT 0, ram_usage NUMERIC(5,2) DEFAULT 0,
  disk_usage NUMERIC(5,2) DEFAULT 0, uptime_hours NUMERIC(10,2) DEFAULT 0,
  last_checked_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.it_server_monitors ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN CREATE POLICY "srvmon_sel" ON public.it_server_monitors FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "srvmon_ins" ON public.it_server_monitors FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "srvmon_upd" ON public.it_server_monitors FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 7. Backup Monitors
CREATE TABLE IF NOT EXISTS public.it_backup_monitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  server_id UUID REFERENCES public.it_server_monitors(id) ON DELETE SET NULL,
  backup_name TEXT NOT NULL, backup_type TEXT DEFAULT 'full',
  status TEXT NOT NULL DEFAULT 'success', size_gb NUMERIC(10,2),
  last_backup_at TIMESTAMPTZ, next_backup_at TIMESTAMPTZ,
  retention_days INTEGER DEFAULT 30, destination TEXT, error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.it_backup_monitors ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN CREATE POLICY "bkpmon_sel" ON public.it_backup_monitors FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "bkpmon_ins" ON public.it_backup_monitors FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "bkpmon_upd" ON public.it_backup_monitors FOR UPDATE TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 8. Security Monitors
CREATE TABLE IF NOT EXISTS public.it_security_monitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  server_id UUID REFERENCES public.it_server_monitors(id) ON DELETE SET NULL,
  firewall_status public.monitor_status DEFAULT 'unknown',
  antivirus_status public.monitor_status DEFAULT 'unknown',
  antivirus_last_scan TIMESTAMPTZ, last_login_alert TEXT, last_login_alert_at TIMESTAMPTZ,
  open_vulnerabilities INTEGER DEFAULT 0, patches_pending INTEGER DEFAULT 0,
  ssl_expiry DATE, notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.it_security_monitors ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN CREATE POLICY "secmon_sel" ON public.it_security_monitors FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "secmon_ins" ON public.it_security_monitors FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "secmon_upd" ON public.it_security_monitors FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 9. Network Monitors
CREATE TABLE IF NOT EXISTS public.it_network_monitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  device_name TEXT NOT NULL, device_type TEXT DEFAULT 'router', ip_address TEXT,
  status public.monitor_status NOT NULL DEFAULT 'unknown',
  uptime_percent NUMERIC(5,2) DEFAULT 100, bandwidth_mbps NUMERIC(10,2) DEFAULT 0,
  latency_ms NUMERIC(8,2) DEFAULT 0, packet_loss_percent NUMERIC(5,2) DEFAULT 0,
  last_checked_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.it_network_monitors ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN CREATE POLICY "netmon_sel" ON public.it_network_monitors FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "netmon_ins" ON public.it_network_monitors FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "netmon_upd" ON public.it_network_monitors FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 10. IT Alerts
CREATE TABLE IF NOT EXISTS public.it_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL, severity public.alert_severity NOT NULL DEFAULT 'medium',
  status public.alert_status_it NOT NULL DEFAULT 'active',
  title TEXT NOT NULL, description TEXT, source_type TEXT, source_id UUID,
  asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  acknowledged_by UUID REFERENCES public.profiles(id), acknowledged_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES public.profiles(id), resolved_at TIMESTAMPTZ,
  auto_task_created BOOLEAN DEFAULT false, task_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.it_alerts ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN CREATE POLICY "alert_sel" ON public.it_alerts FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "alert_ins" ON public.it_alerts FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE POLICY "alert_upd" ON public.it_alerts FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid())); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
