
-- Documentation table for Sales & Marketing shared docs
CREATE TABLE public.documentation (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  document_name TEXT NOT NULL,
  document_link TEXT,
  file_path TEXT,
  file_type TEXT,
  file_size BIGINT,
  category TEXT DEFAULT 'general',
  department TEXT DEFAULT 'shared',
  uploaded_by UUID REFERENCES public.profiles(id),
  replaced_by UUID,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Audit log table for documentation
CREATE TABLE public.documentation_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  document_id UUID REFERENCES public.documentation(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  user_id UUID REFERENCES public.profiles(id),
  ip_address TEXT,
  user_agent TEXT,
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.documentation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documentation_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies for documentation
CREATE POLICY "Users can view documentation in their tenant"
  ON public.documentation FOR SELECT TO authenticated
  USING (tenant_id = (SELECT (auth.jwt()->'user_metadata'->>'tenant_id')::uuid));

CREATE POLICY "Admins and managers can insert documentation"
  ON public.documentation FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT (auth.jwt()->'user_metadata'->>'tenant_id')::uuid));

CREATE POLICY "Admins and managers can update documentation"
  ON public.documentation FOR UPDATE TO authenticated
  USING (tenant_id = (SELECT (auth.jwt()->'user_metadata'->>'tenant_id')::uuid));

CREATE POLICY "Admins can delete documentation"
  ON public.documentation FOR DELETE TO authenticated
  USING (tenant_id = (SELECT (auth.jwt()->'user_metadata'->>'tenant_id')::uuid));

-- RLS policies for documentation_logs
CREATE POLICY "Users can view documentation logs in their tenant"
  ON public.documentation_logs FOR SELECT TO authenticated
  USING (tenant_id = (SELECT (auth.jwt()->'user_metadata'->>'tenant_id')::uuid));

CREATE POLICY "Users can insert documentation logs"
  ON public.documentation_logs FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT (auth.jwt()->'user_metadata'->>'tenant_id')::uuid));

-- Create storage bucket for documentation files
INSERT INTO storage.buckets (id, name, public) VALUES ('documentation', 'documentation', true);

-- Storage policies
CREATE POLICY "Authenticated users can view documentation files"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'documentation');

CREATE POLICY "Authenticated users can upload documentation files"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documentation');

CREATE POLICY "Authenticated users can update documentation files"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'documentation');

CREATE POLICY "Authenticated users can delete documentation files"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'documentation');
