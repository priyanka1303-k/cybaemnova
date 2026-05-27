
-- 1. visit_links
CREATE TABLE public.visit_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  visit_id uuid NOT NULL REFERENCES public.field_service_visits(id) ON DELETE CASCADE,
  linked_module text NOT NULL,
  linked_record_id uuid NOT NULL,
  link_type text NOT NULL DEFAULT 'related',
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (visit_id, linked_module, linked_record_id)
);
CREATE INDEX idx_visit_links_visit ON public.visit_links(visit_id);
CREATE INDEX idx_visit_links_module ON public.visit_links(linked_module, linked_record_id);
CREATE INDEX idx_visit_links_tenant ON public.visit_links(tenant_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.visit_links TO authenticated;
GRANT ALL ON public.visit_links TO service_role;
ALTER TABLE public.visit_links ENABLE ROW LEVEL SECURITY;

-- 2. visit_participants
CREATE TABLE public.visit_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  visit_id uuid NOT NULL REFERENCES public.field_service_visits(id) ON DELETE CASCADE,
  user_id uuid,
  external_name text,
  external_email text,
  external_phone text,
  external_company text,
  role text NOT NULL DEFAULT 'attendee',
  attendance_status text NOT NULL DEFAULT 'invited',
  is_internal boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_visit_participants_visit ON public.visit_participants(visit_id);
CREATE INDEX idx_visit_participants_user ON public.visit_participants(user_id);
CREATE INDEX idx_visit_participants_tenant ON public.visit_participants(tenant_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.visit_participants TO authenticated;
GRANT ALL ON public.visit_participants TO service_role;
ALTER TABLE public.visit_participants ENABLE ROW LEVEL SECURITY;

-- 3. visit_mom
CREATE TABLE public.visit_mom (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  visit_id uuid NOT NULL UNIQUE REFERENCES public.field_service_visits(id) ON DELETE CASCADE,
  agenda text,
  discussion text,
  decisions text,
  next_steps text,
  client_sentiment text,
  outcome text,
  ai_summary text,
  ai_action_items jsonb DEFAULT '[]'::jsonb,
  ai_keywords jsonb DEFAULT '[]'::jsonb,
  shared_with_client boolean NOT NULL DEFAULT false,
  shared_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_visit_mom_tenant ON public.visit_mom(tenant_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.visit_mom TO authenticated;
GRANT ALL ON public.visit_mom TO service_role;
ALTER TABLE public.visit_mom ENABLE ROW LEVEL SECURITY;

-- 4. visit_followups
CREATE TABLE public.visit_followups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  visit_id uuid NOT NULL REFERENCES public.field_service_visits(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  assigned_to uuid,
  due_date date,
  priority text NOT NULL DEFAULT 'medium',
  status text NOT NULL DEFAULT 'pending',
  linked_module text,
  linked_record_id uuid,
  completed_at timestamptz,
  completed_by uuid,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_visit_followups_visit ON public.visit_followups(visit_id);
CREATE INDEX idx_visit_followups_assigned ON public.visit_followups(assigned_to);
CREATE INDEX idx_visit_followups_status ON public.visit_followups(status);
CREATE INDEX idx_visit_followups_tenant ON public.visit_followups(tenant_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.visit_followups TO authenticated;
GRANT ALL ON public.visit_followups TO service_role;
ALTER TABLE public.visit_followups ENABLE ROW LEVEL SECURITY;

-- Helper after tables exist
CREATE OR REPLACE FUNCTION public.can_access_visit(_visit_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.field_service_visits v
    WHERE v.id = _visit_id
      AND v.tenant_id = public.get_current_tenant_id()
      AND (
        v.created_by = auth.uid()
        OR v.assigned_user_id = auth.uid()
        OR v.assigned_by = auth.uid()
        OR public.is_manager_role(auth.uid())
        OR EXISTS (
          SELECT 1 FROM public.visit_participants vp
          WHERE vp.visit_id = v.id AND vp.user_id = auth.uid()
        )
      )
  );
$$;

-- Policies
CREATE POLICY "visit_links read" ON public.visit_links FOR SELECT TO authenticated
  USING (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));
CREATE POLICY "visit_links insert" ON public.visit_links FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));
CREATE POLICY "visit_links update" ON public.visit_links FOR UPDATE TO authenticated
  USING (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));
CREATE POLICY "visit_links delete" ON public.visit_links FOR DELETE TO authenticated
  USING (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));

CREATE POLICY "visit_participants read" ON public.visit_participants FOR SELECT TO authenticated
  USING (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));
CREATE POLICY "visit_participants insert" ON public.visit_participants FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));
CREATE POLICY "visit_participants update" ON public.visit_participants FOR UPDATE TO authenticated
  USING (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));
CREATE POLICY "visit_participants delete" ON public.visit_participants FOR DELETE TO authenticated
  USING (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));

CREATE POLICY "visit_mom read" ON public.visit_mom FOR SELECT TO authenticated
  USING (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));
CREATE POLICY "visit_mom insert" ON public.visit_mom FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));
CREATE POLICY "visit_mom update" ON public.visit_mom FOR UPDATE TO authenticated
  USING (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));
CREATE POLICY "visit_mom delete" ON public.visit_mom FOR DELETE TO authenticated
  USING (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));

CREATE POLICY "visit_followups read" ON public.visit_followups FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_current_tenant_id()
    AND (assigned_to = auth.uid() OR created_by = auth.uid() OR public.can_access_visit(visit_id))
  );
CREATE POLICY "visit_followups insert" ON public.visit_followups FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));
CREATE POLICY "visit_followups update" ON public.visit_followups FOR UPDATE TO authenticated
  USING (
    tenant_id = public.get_current_tenant_id()
    AND (assigned_to = auth.uid() OR created_by = auth.uid() OR public.can_access_visit(visit_id))
  );
CREATE POLICY "visit_followups delete" ON public.visit_followups FOR DELETE TO authenticated
  USING (tenant_id = public.get_current_tenant_id() AND public.can_access_visit(visit_id));

-- updated_at triggers
CREATE TRIGGER trg_visit_participants_updated_at
  BEFORE UPDATE ON public.visit_participants
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_visit_mom_updated_at
  BEFORE UPDATE ON public.visit_mom
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_visit_followups_updated_at
  BEFORE UPDATE ON public.visit_followups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
