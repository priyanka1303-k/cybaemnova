
-- Add new fields to field_service_visits
ALTER TABLE public.field_service_visits 
ADD COLUMN IF NOT EXISTS customer_signature_url text,
ADD COLUMN IF NOT EXISTS visit_images jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS issues_found text,
ADD COLUMN IF NOT EXISTS resolution text;

-- Create storage bucket for visit attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('visit-attachments', 'visit-attachments', true) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Anyone can view visit attachments"
  ON storage.objects FOR SELECT USING (bucket_id = 'visit-attachments');

CREATE POLICY "Authenticated users can upload visit attachments"
  ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'visit-attachments');

CREATE POLICY "Authenticated users can update visit attachments"
  ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'visit-attachments');

CREATE POLICY "Authenticated users can delete visit attachments"
  ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'visit-attachments');
