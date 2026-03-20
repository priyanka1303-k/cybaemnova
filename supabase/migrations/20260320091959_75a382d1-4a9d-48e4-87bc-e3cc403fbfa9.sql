
-- Delivery Teams
CREATE TABLE public.delivery_teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  team_name TEXT NOT NULL,
  team_type TEXT NOT NULL DEFAULT 'it_support' CHECK (team_type IN ('it_support', 'cloud_operations', 'software_development', 'field_service', 'other')),
  description TEXT,
  lead_user_id UUID REFERENCES public.profiles(id),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.delivery_teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "delivery_teams_tenant" ON public.delivery_teams FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id()));

-- Team Members
CREATE TABLE public.delivery_team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  team_id UUID NOT NULL REFERENCES public.delivery_teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  role TEXT NOT NULL DEFAULT 'engineer' CHECK (role IN ('engineer', 'lead', 'manager')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE(team_id, user_id)
);
ALTER TABLE public.delivery_team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "delivery_team_members_tenant" ON public.delivery_team_members FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id()));

-- Work Orders
CREATE TABLE public.work_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  order_number SERIAL,
  title TEXT NOT NULL,
  description TEXT,
  work_type TEXT NOT NULL DEFAULT 'support' CHECK (work_type IN ('support', 'installation', 'maintenance', 'deployment', 'consultation', 'other')),
  client_id UUID REFERENCES public.clients(id),
  assigned_team_id UUID REFERENCES public.delivery_teams(id),
  assigned_user_id UUID REFERENCES public.profiles(id),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'on_hold', 'completed', 'cancelled')),
  sla_hours INT,
  sla_deadline TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  linked_project_id UUID REFERENCES public.projects(id),
  linked_asset_id UUID REFERENCES public.assets(id),
  linked_amc_id UUID REFERENCES public.amc_contracts(id),
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "work_orders_tenant" ON public.work_orders FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id()));

-- Service Requests
CREATE TABLE public.service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  request_number SERIAL,
  title TEXT NOT NULL,
  description TEXT,
  request_source TEXT NOT NULL DEFAULT 'client' CHECK (request_source IN ('client', 'internal', 'ticket', 'amc')),
  client_id UUID REFERENCES public.clients(id),
  requested_by UUID REFERENCES public.profiles(id),
  assigned_team_id UUID REFERENCES public.delivery_teams(id),
  assigned_user_id UUID REFERENCES public.profiles(id),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'assigned', 'in_progress', 'resolved', 'closed', 'cancelled')),
  work_order_id UUID REFERENCES public.work_orders(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "service_requests_tenant" ON public.service_requests FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id()));

-- Deployments
CREATE TABLE public.deployments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  project_id UUID REFERENCES public.projects(id),
  version TEXT NOT NULL,
  environment TEXT NOT NULL DEFAULT 'production' CHECK (environment IN ('development', 'staging', 'production')),
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed', 'rolled_back', 'failed')),
  deployed_by UUID REFERENCES public.profiles(id),
  deploy_notes TEXT,
  changelog TEXT,
  deployed_at TIMESTAMPTZ,
  rollback_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.deployments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "deployments_tenant" ON public.deployments FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id()));

-- Field Service Visits
CREATE TABLE public.field_service_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  work_order_id UUID REFERENCES public.work_orders(id),
  client_id UUID REFERENCES public.clients(id),
  assigned_user_id UUID REFERENCES public.profiles(id),
  visit_date DATE NOT NULL,
  scheduled_time TIMESTAMPTZ,
  check_in_time TIMESTAMPTZ,
  check_out_time TIMESTAMPTZ,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_transit', 'on_site', 'completed', 'cancelled')),
  report_notes TEXT,
  customer_signature BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.field_service_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "field_service_visits_tenant" ON public.field_service_visits FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id()));

-- SLA Definitions
CREATE TABLE public.sla_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  service_type TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  response_hours INT NOT NULL DEFAULT 4,
  resolution_hours INT NOT NULL DEFAULT 24,
  escalation_after_hours INT DEFAULT 8,
  escalate_to UUID REFERENCES public.profiles(id),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, service_type, priority)
);
ALTER TABLE public.sla_definitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sla_definitions_tenant" ON public.sla_definitions FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id()));
