
-- HR Activity Subtasks
CREATE TABLE public.hr_activity_subtasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.hr_activities(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  priority TEXT NOT NULL DEFAULT 'medium',
  assigned_to UUID REFERENCES public.profiles(id),
  due_date TIMESTAMPTZ,
  estimated_hours NUMERIC,
  completed_at TIMESTAMPTZ,
  sort_order INT DEFAULT 0,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- HR Activity Comments
CREATE TABLE public.hr_activity_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.hr_activities(id) ON DELETE CASCADE,
  subtask_id UUID REFERENCES public.hr_activity_subtasks(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  is_edited BOOLEAN DEFAULT false,
  edited_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- HR Activity Attachments
CREATE TABLE public.hr_activity_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.hr_activities(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT,
  file_size BIGINT,
  uploaded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- HR Activity Timeline (audit log)
CREATE TABLE public.hr_activity_timeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.hr_activities(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  action_type TEXT NOT NULL,
  field_name TEXT,
  old_value TEXT,
  new_value TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- HR Activity Assignments (multi-user)
CREATE TABLE public.hr_activity_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.hr_activities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  tenant_id UUID NOT NULL,
  assigned_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(activity_id, user_id)
);

-- RLS
ALTER TABLE public.hr_activity_subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_activity_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_activity_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_activity_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_activity_assignments ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "tenant_isolation" ON public.hr_activity_subtasks FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_isolation" ON public.hr_activity_comments FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_isolation" ON public.hr_activity_attachments FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_isolation" ON public.hr_activity_timeline FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_isolation" ON public.hr_activity_assignments FOR ALL TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Storage bucket for HR task attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('hr-attachments', 'hr-attachments', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "hr_attachments_policy" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'hr-attachments') WITH CHECK (bucket_id = 'hr-attachments');
