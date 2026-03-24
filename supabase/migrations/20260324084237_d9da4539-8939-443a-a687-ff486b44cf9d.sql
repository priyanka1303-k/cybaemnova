
-- Network discovery scans
CREATE TABLE public.network_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) NOT NULL,
  ip_range TEXT NOT NULL,
  scan_type TEXT NOT NULL DEFAULT 'ping',
  status TEXT NOT NULL DEFAULT 'pending',
  devices_found INTEGER DEFAULT 0,
  devices_added INTEGER DEFAULT 0,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  results JSONB DEFAULT '[]'::jsonb,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.network_scans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "network_scans_select" ON public.network_scans FOR SELECT TO authenticated USING (true);
CREATE POLICY "network_scans_insert" ON public.network_scans FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "network_scans_update" ON public.network_scans FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- IT tickets with SLA tracking
CREATE TABLE public.it_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) NOT NULL,
  ticket_number TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'open',
  source TEXT NOT NULL DEFAULT 'manual',
  alert_id UUID REFERENCES public.it_alerts(id),
  asset_id UUID,
  device_id UUID REFERENCES public.monitored_devices(id),
  client_id UUID,
  contract_id UUID,
  assigned_to UUID,
  assigned_team TEXT,
  sla_hours NUMERIC NOT NULL DEFAULT 8,
  sla_response_hours NUMERIC NOT NULL DEFAULT 2,
  sla_started_at TIMESTAMPTZ,
  first_response_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  sla_status TEXT DEFAULT 'on_track',
  sla_response_status TEXT DEFAULT 'pending',
  escalated BOOLEAN DEFAULT false,
  escalated_at TIMESTAMPTZ,
  escalation_level INTEGER DEFAULT 0,
  resolution_notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.it_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "it_tickets_select" ON public.it_tickets FOR SELECT TO authenticated USING (true);
CREATE POLICY "it_tickets_insert" ON public.it_tickets FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "it_tickets_update" ON public.it_tickets FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- Index for performance
CREATE INDEX idx_it_tickets_status ON public.it_tickets(status);
CREATE INDEX idx_it_tickets_priority ON public.it_tickets(priority);
CREATE INDEX idx_it_tickets_alert_id ON public.it_tickets(alert_id);
