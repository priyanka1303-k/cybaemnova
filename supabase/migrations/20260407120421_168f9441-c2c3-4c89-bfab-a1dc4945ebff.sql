
-- Visit Comments table
CREATE TABLE public.visit_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  visit_id UUID NOT NULL REFERENCES public.field_service_visits(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Visit History / Audit Trail table
CREATE TABLE public.visit_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  visit_id UUID NOT NULL REFERENCES public.field_service_visits(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  action TEXT NOT NULL, -- created, updated, deleted, status_change, engineer_assigned
  field_name TEXT,
  old_value TEXT,
  new_value TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.visit_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visit_history ENABLE ROW LEVEL SECURITY;

-- RLS policies for visit_comments
CREATE POLICY "Tenant users can view visit comments" ON public.visit_comments
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Tenant users can insert visit comments" ON public.visit_comments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

-- RLS policies for visit_history (read-only for users)
CREATE POLICY "Tenant users can view visit history" ON public.visit_history
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Tenant users can insert visit history" ON public.visit_history
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

-- Indexes
CREATE INDEX idx_visit_comments_visit_id ON public.visit_comments(visit_id);
CREATE INDEX idx_visit_comments_tenant_id ON public.visit_comments(tenant_id);
CREATE INDEX idx_visit_history_visit_id ON public.visit_history(visit_id);
CREATE INDEX idx_visit_history_tenant_id ON public.visit_history(tenant_id);
