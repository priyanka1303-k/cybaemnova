
-- 1. Extend meetings
ALTER TABLE public.meetings
  ADD COLUMN IF NOT EXISTS objective text,
  ADD COLUMN IF NOT EXISTS agenda text,
  ADD COLUMN IF NOT EXISTS conclusion text,
  ADD COLUMN IF NOT EXISTS follow_up_needed boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'scheduled';

-- 2. customer_classifications
CREATE TABLE IF NOT EXISTS public.customer_classifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  entity_type text NOT NULL CHECK (entity_type IN ('prospect','lead','deal','client')),
  entity_id uuid NOT NULL,
  customer_size text CHECK (customer_size IN ('smb','mid_market','enterprise','government')),
  revenue_potential text CHECK (revenue_potential IN ('high','medium','low')),
  relationship_status text CHECK (relationship_status IN ('prospect','warm','strategic','key_account','existing_customer','lost')),
  industry_type text,
  support_priority text CHECK (support_priority IN ('platinum','gold','silver','standard')),
  engagement_score integer DEFAULT 0,
  notes text,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, entity_type, entity_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_classifications TO authenticated;
GRANT ALL ON public.customer_classifications TO service_role;

ALTER TABLE public.customer_classifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cc_select" ON public.customer_classifications FOR SELECT TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id(auth.uid())));
CREATE POLICY "cc_insert" ON public.customer_classifications FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT get_user_tenant_id(auth.uid())));
CREATE POLICY "cc_update" ON public.customer_classifications FOR UPDATE TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id(auth.uid())));
CREATE POLICY "cc_delete" ON public.customer_classifications FOR DELETE TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id(auth.uid())) AND (created_by = auth.uid() OR has_role(auth.uid(),'admin'::app_role)));

CREATE INDEX IF NOT EXISTS idx_cc_entity ON public.customer_classifications(tenant_id, entity_type, entity_id);

-- 3. meeting_participants
CREATE TABLE IF NOT EXISTS public.meeting_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  participant_type text NOT NULL DEFAULT 'internal' CHECK (participant_type IN ('internal','client','vendor','external')),
  user_id uuid,
  name text NOT NULL,
  role text,
  company text,
  email text,
  phone text,
  attended boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meeting_participants TO authenticated;
GRANT ALL ON public.meeting_participants TO service_role;
ALTER TABLE public.meeting_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mp_all" ON public.meeting_participants FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id(auth.uid())))
  WITH CHECK (tenant_id = (SELECT get_user_tenant_id(auth.uid())));
CREATE INDEX IF NOT EXISTS idx_mp_meeting ON public.meeting_participants(meeting_id);

-- 4. meeting_notes
CREATE TABLE IF NOT EXISTS public.meeting_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  author_id uuid NOT NULL DEFAULT auth.uid(),
  content text NOT NULL,
  raw_transcript text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meeting_notes TO authenticated;
GRANT ALL ON public.meeting_notes TO service_role;
ALTER TABLE public.meeting_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mn_all" ON public.meeting_notes FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id(auth.uid())))
  WITH CHECK (tenant_id = (SELECT get_user_tenant_id(auth.uid())));
CREATE INDEX IF NOT EXISTS idx_mn_meeting ON public.meeting_notes(meeting_id);

-- 5. meeting_mom
CREATE TABLE IF NOT EXISTS public.meeting_mom (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  point_type text NOT NULL CHECK (point_type IN ('discussion','decision','risk','concern','commitment')),
  content text NOT NULL,
  owner_id uuid,
  ai_generated boolean DEFAULT false,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meeting_mom TO authenticated;
GRANT ALL ON public.meeting_mom TO service_role;
ALTER TABLE public.meeting_mom ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mm_all" ON public.meeting_mom FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id(auth.uid())))
  WITH CHECK (tenant_id = (SELECT get_user_tenant_id(auth.uid())));
CREATE INDEX IF NOT EXISTS idx_mm_meeting ON public.meeting_mom(meeting_id);

-- 6. meeting_actions
CREATE TABLE IF NOT EXISTS public.meeting_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  assigned_user_id uuid,
  due_date date,
  priority text DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
  status text DEFAULT 'open' CHECK (status IN ('open','in_progress','completed','cancelled')),
  completed_at timestamptz,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meeting_actions TO authenticated;
GRANT ALL ON public.meeting_actions TO service_role;
ALTER TABLE public.meeting_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ma_all" ON public.meeting_actions FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id(auth.uid())))
  WITH CHECK (tenant_id = (SELECT get_user_tenant_id(auth.uid())));
CREATE INDEX IF NOT EXISTS idx_ma_meeting ON public.meeting_actions(meeting_id);
CREATE INDEX IF NOT EXISTS idx_ma_assignee ON public.meeting_actions(tenant_id, assigned_user_id, status);

-- 7. meeting_attachments
CREATE TABLE IF NOT EXISTS public.meeting_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_size bigint,
  mime_type text,
  uploaded_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meeting_attachments TO authenticated;
GRANT ALL ON public.meeting_attachments TO service_role;
ALTER TABLE public.meeting_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "matt_all" ON public.meeting_attachments FOR ALL TO authenticated
  USING (tenant_id = (SELECT get_user_tenant_id(auth.uid())))
  WITH CHECK (tenant_id = (SELECT get_user_tenant_id(auth.uid())));
CREATE INDEX IF NOT EXISTS idx_matt_meeting ON public.meeting_attachments(meeting_id);

-- 8. updated_at triggers
CREATE TRIGGER trg_cc_updated BEFORE UPDATE ON public.customer_classifications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_ma_updated BEFORE UPDATE ON public.meeting_actions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 9. Engagement view
CREATE OR REPLACE VIEW public.v_customer_engagement AS
SELECT
  m.tenant_id,
  m.entity_type,
  m.entity_id,
  COUNT(DISTINCT m.id) FILTER (WHERE m.start_time > now() - interval '90 days') AS meetings_90d,
  COUNT(DISTINCT m.id) AS meetings_total,
  MAX(m.start_time) AS last_meeting_at,
  COUNT(DISTINCT ma.id) FILTER (WHERE ma.status = 'completed') AS actions_completed,
  COUNT(DISTINCT ma.id) AS actions_total,
  CASE WHEN COUNT(DISTINCT ma.id) > 0
    THEN ROUND(100.0 * COUNT(DISTINCT ma.id) FILTER (WHERE ma.status='completed') / COUNT(DISTINCT ma.id))
    ELSE 0 END AS follow_up_completion_rate
FROM public.meetings m
LEFT JOIN public.meeting_actions ma ON ma.meeting_id = m.id
WHERE m.entity_type IS NOT NULL AND m.entity_id IS NOT NULL
GROUP BY m.tenant_id, m.entity_type, m.entity_id;

GRANT SELECT ON public.v_customer_engagement TO authenticated;
