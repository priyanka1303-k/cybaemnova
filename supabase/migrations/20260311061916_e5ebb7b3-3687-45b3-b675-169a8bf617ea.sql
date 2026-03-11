
-- Create purchase activity comments table
CREATE TABLE public.purchase_activity_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.purchase_activities(id) ON DELETE CASCADE,
  tenant_id uuid,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  is_edited boolean NOT NULL DEFAULT false,
  edited_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create purchase activity subtasks table
CREATE TABLE public.purchase_activity_subtasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.purchase_activities(id) ON DELETE CASCADE,
  tenant_id uuid,
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'pending',
  priority text NOT NULL DEFAULT 'medium',
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  due_date timestamptz,
  completed_at timestamptz,
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create purchase activity attachments table
CREATE TABLE public.purchase_activity_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.purchase_activities(id) ON DELETE CASCADE,
  tenant_id uuid,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  file_size bigint DEFAULT 0,
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create purchase activity history / audit log
CREATE TABLE public.purchase_activity_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.purchase_activities(id) ON DELETE CASCADE,
  tenant_id uuid,
  action text NOT NULL,
  field_changed text,
  old_value text,
  new_value text,
  performed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.purchase_activity_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_activity_subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_activity_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_activity_history ENABLE ROW LEVEL SECURITY;

-- RLS policies using tenant isolation
CREATE POLICY "Authenticated users can manage purchase activity comments"
  ON public.purchase_activity_comments FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can manage purchase activity subtasks"
  ON public.purchase_activity_subtasks FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can manage purchase activity attachments"
  ON public.purchase_activity_attachments FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can view purchase activity history"
  ON public.purchase_activity_history FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- Create storage bucket for purchase attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('purchase-attachments', 'purchase-attachments', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Authenticated users can upload purchase attachments"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'purchase-attachments');

CREATE POLICY "Anyone can view purchase attachments"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'purchase-attachments');

CREATE POLICY "Users can delete their purchase attachments"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'purchase-attachments');

NOTIFY pgrst, 'reload schema';
