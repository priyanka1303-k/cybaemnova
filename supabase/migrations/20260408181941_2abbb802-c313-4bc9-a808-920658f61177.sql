
-- Connector type enum
DO $$ BEGIN
  CREATE TYPE public.connector_type AS ENUM (
    'indiamart', 'justdial', 'sulekha', 'linkedin', 'job_portals'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Connector run status enum
DO $$ BEGIN
  CREATE TYPE public.connector_run_status AS ENUM ('running', 'success', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Prospect connectors table
CREATE TABLE public.prospect_connectors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  connector_type public.connector_type NOT NULL,
  display_name TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  fetch_interval_minutes INTEGER NOT NULL DEFAULT 30,
  keyword_filters JSONB DEFAULT '[]'::jsonb,
  service_mapping JSONB DEFAULT '{}'::jsonb,
  last_fetched_at TIMESTAMPTZ,
  last_error TEXT,
  total_fetched INTEGER NOT NULL DEFAULT 0,
  credentials_configured BOOLEAN NOT NULL DEFAULT false,
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, connector_type)
);

-- Connector run logs
CREATE TABLE public.prospect_connector_runs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  connector_id UUID NOT NULL REFERENCES public.prospect_connectors(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  status public.connector_run_status NOT NULL DEFAULT 'running',
  records_fetched INTEGER NOT NULL DEFAULT 0,
  records_created INTEGER NOT NULL DEFAULT 0,
  records_skipped INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Add source_connector_id to prospects
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS source_connector_id UUID REFERENCES public.prospect_connectors(id);

-- Indexes
CREATE INDEX idx_prospect_connectors_tenant ON public.prospect_connectors(tenant_id);
CREATE INDEX idx_prospect_connector_runs_connector ON public.prospect_connector_runs(connector_id);
CREATE INDEX idx_prospect_connector_runs_tenant ON public.prospect_connector_runs(tenant_id);
CREATE INDEX idx_prospects_source_connector ON public.prospects(source_connector_id) WHERE source_connector_id IS NOT NULL;

-- Enable RLS
ALTER TABLE public.prospect_connectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospect_connector_runs ENABLE ROW LEVEL SECURITY;

-- RLS: prospect_connectors - users in same tenant can view
CREATE POLICY "Users can view own tenant connectors"
  ON public.prospect_connectors FOR SELECT
  TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- RLS: prospect_connectors - only admins can manage
CREATE POLICY "Admins can manage connectors"
  ON public.prospect_connectors FOR ALL
  TO authenticated
  USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.has_role(auth.uid(), 'tenant_admin')
  )
  WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND public.has_role(auth.uid(), 'tenant_admin')
  );

-- Allow admin/founder roles too
CREATE POLICY "Admins and founders can manage connectors"
  ON public.prospect_connectors FOR ALL
  TO authenticated
  USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'founder'))
  )
  WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'founder'))
  );

-- RLS: connector runs - same tenant can view
CREATE POLICY "Users can view own tenant connector runs"
  ON public.prospect_connector_runs FOR SELECT
  TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- RLS: connector runs - service role / edge functions insert
CREATE POLICY "Service can insert connector runs"
  ON public.prospect_connector_runs FOR INSERT
  TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Timestamp trigger for connectors
CREATE TRIGGER update_prospect_connectors_updated_at
  BEFORE UPDATE ON public.prospect_connectors
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
