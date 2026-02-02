-- Add profile fields for user self-service
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS display_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'UTC';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'en';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS linkedin_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMP WITH TIME ZONE;

-- Create storage bucket for avatars
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars', 
  'avatars', 
  true,
  2097152, -- 2MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
) ON CONFLICT (id) DO NOTHING;

-- Storage policies for avatars
CREATE POLICY "Avatar images are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own avatar" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own avatar" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Profile update audit log table
CREATE TABLE IF NOT EXISTS public.profile_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  action TEXT NOT NULL,
  field_changed TEXT,
  old_value TEXT,
  new_value TEXT,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  tenant_id UUID
);

ALTER TABLE public.profile_audit_logs ENABLE ROW LEVEL SECURITY;

-- Users can view their own profile audit logs
CREATE POLICY "Users can view their own profile audit logs"
ON public.profile_audit_logs
FOR SELECT
USING (auth.uid() = user_id);

-- Admin can view all profile audit logs
CREATE POLICY "Admin can view all profile audit logs"
ON public.profile_audit_logs
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- System can insert audit logs
CREATE POLICY "System can insert audit logs"
ON public.profile_audit_logs
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Function to log profile changes
CREATE OR REPLACE FUNCTION public.log_profile_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Log display name change
  IF OLD.display_name IS DISTINCT FROM NEW.display_name THEN
    INSERT INTO public.profile_audit_logs (user_id, action, field_changed, old_value, new_value, tenant_id)
    VALUES (NEW.id, 'profile_updated', 'display_name', OLD.display_name, NEW.display_name, NEW.tenant_id);
  END IF;
  
  -- Log avatar change
  IF OLD.avatar_url IS DISTINCT FROM NEW.avatar_url THEN
    INSERT INTO public.profile_audit_logs (user_id, action, field_changed, old_value, new_value, tenant_id)
    VALUES (NEW.id, 'avatar_changed', 'avatar_url', OLD.avatar_url, NEW.avatar_url, NEW.tenant_id);
  END IF;
  
  -- Log mobile change
  IF OLD.mobile IS DISTINCT FROM NEW.mobile THEN
    INSERT INTO public.profile_audit_logs (user_id, action, field_changed, old_value, new_value, tenant_id)
    VALUES (NEW.id, 'profile_updated', 'mobile', OLD.mobile, NEW.mobile, NEW.tenant_id);
  END IF;
  
  -- Log timezone change
  IF OLD.timezone IS DISTINCT FROM NEW.timezone THEN
    INSERT INTO public.profile_audit_logs (user_id, action, field_changed, old_value, new_value, tenant_id)
    VALUES (NEW.id, 'profile_updated', 'timezone', OLD.timezone, NEW.timezone, NEW.tenant_id);
  END IF;
  
  -- Log language change
  IF OLD.preferred_language IS DISTINCT FROM NEW.preferred_language THEN
    INSERT INTO public.profile_audit_logs (user_id, action, field_changed, old_value, new_value, tenant_id)
    VALUES (NEW.id, 'profile_updated', 'preferred_language', OLD.preferred_language, NEW.preferred_language, NEW.tenant_id);
  END IF;
  
  -- Log LinkedIn change
  IF OLD.linkedin_url IS DISTINCT FROM NEW.linkedin_url THEN
    INSERT INTO public.profile_audit_logs (user_id, action, field_changed, old_value, new_value, tenant_id)
    VALUES (NEW.id, 'profile_updated', 'linkedin_url', OLD.linkedin_url, NEW.linkedin_url, NEW.tenant_id);
  END IF;
  
  -- Log bio change
  IF OLD.bio IS DISTINCT FROM NEW.bio THEN
    INSERT INTO public.profile_audit_logs (user_id, action, field_changed, old_value, new_value, tenant_id)
    VALUES (NEW.id, 'profile_updated', 'bio', OLD.bio, NEW.bio, NEW.tenant_id);
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger for profile audit logging
DROP TRIGGER IF EXISTS trg_profile_change_audit ON public.profiles;
CREATE TRIGGER trg_profile_change_audit
  AFTER UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.log_profile_change();

-- Update last_login_at function (called after successful auth)
CREATE OR REPLACE FUNCTION public.update_last_login()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET last_login_at = now()
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$;