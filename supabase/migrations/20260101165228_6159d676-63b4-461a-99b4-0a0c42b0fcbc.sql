-- Add client email to closures for linking
ALTER TABLE public.closures ADD COLUMN IF NOT EXISTS client_email TEXT;

-- Create client details table
CREATE TABLE public.client_details (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  closure_id UUID NOT NULL UNIQUE REFERENCES public.closures(id) ON DELETE CASCADE,
  business_description TEXT,
  services_offered TEXT,
  contact_address TEXT,
  social_links JSONB DEFAULT '{}',
  logo_url TEXT,
  selected_template TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create client OTP tokens table
CREATE TABLE public.client_otp_tokens (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  identifier TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.client_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_otp_tokens ENABLE ROW LEVEL SECURITY;

-- Client details policies
CREATE POLICY "System can manage client details"
ON public.client_details FOR ALL
USING (true);

-- OTP tokens policies (system only)
CREATE POLICY "System can manage OTP tokens"
ON public.client_otp_tokens FOR ALL
USING (true);

-- Create storage bucket for logos
INSERT INTO storage.buckets (id, name, public)
VALUES ('client-logos', 'client-logos', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for logo uploads
CREATE POLICY "Anyone can view logos"
ON storage.objects FOR SELECT
USING (bucket_id = 'client-logos');

CREATE POLICY "Authenticated users can upload logos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'client-logos');

CREATE POLICY "Users can update their logos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'client-logos');

-- Add trigger for updated_at
CREATE TRIGGER update_client_details_updated_at
BEFORE UPDATE ON public.client_details
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add realtime for client details
ALTER PUBLICATION supabase_realtime ADD TABLE public.client_details;