
CREATE TABLE public.meetings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  meeting_type TEXT NOT NULL DEFAULT 'call',
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  location TEXT,
  participants JSONB DEFAULT '[]',
  entity_type TEXT,
  entity_id UUID,
  created_by UUID NOT NULL,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant meetings SELECT" ON public.meetings
  FOR SELECT USING (tenant_id = (SELECT get_user_tenant_id(auth.uid())));

CREATE POLICY "Tenant meetings INSERT" ON public.meetings
  FOR INSERT WITH CHECK (
    tenant_id = (SELECT get_user_tenant_id(auth.uid()))
    AND created_by = auth.uid()
  );

CREATE POLICY "Tenant meetings UPDATE" ON public.meetings
  FOR UPDATE USING (tenant_id = (SELECT get_user_tenant_id(auth.uid())));

CREATE POLICY "Tenant meetings DELETE" ON public.meetings
  FOR DELETE USING (
    tenant_id = (SELECT get_user_tenant_id(auth.uid()))
    AND (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  );

CREATE INDEX idx_meetings_tenant_start ON public.meetings(tenant_id, start_time);
