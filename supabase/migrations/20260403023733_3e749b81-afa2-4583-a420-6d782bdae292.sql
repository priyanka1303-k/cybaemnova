
-- Create storage bucket for candidate resumes
INSERT INTO storage.buckets (id, name, public)
VALUES ('hr-resumes', 'hr-resumes', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for hr-resumes bucket
CREATE POLICY "Authenticated users can upload resumes"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'hr-resumes');

CREATE POLICY "Authenticated users can view resumes"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'hr-resumes');

CREATE POLICY "Authenticated users can delete resumes"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'hr-resumes');

-- Add new columns to hr_candidates for enhanced profile
ALTER TABLE public.hr_candidates
ADD COLUMN IF NOT EXISTS skills text,
ADD COLUMN IF NOT EXISTS education text,
ADD COLUMN IF NOT EXISTS location text,
ADD COLUMN IF NOT EXISTS linkedin_url text,
ADD COLUMN IF NOT EXISTS notice_period text,
ADD COLUMN IF NOT EXISTS parsed_resume_data jsonb;
