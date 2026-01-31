-- Chrome Extension Settings table
CREATE TABLE IF NOT EXISTS public.chrome_extension_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  is_enabled BOOLEAN DEFAULT true,
  allowed_roles TEXT[] DEFAULT ARRAY['admin', 'sales_executive', 'branch_manager'],
  daily_capture_limit INTEGER DEFAULT 50,
  ai_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(tenant_id)
);

-- Chrome Extension Logs table
CREATE TABLE IF NOT EXISTS public.chrome_extension_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  tenant_id UUID,
  action TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chrome_extension_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chrome_extension_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chrome_extension_settings
CREATE POLICY "Admins can manage extension settings"
ON public.chrome_extension_settings
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid() 
    AND ur.role = 'admin'
    AND p.tenant_id = chrome_extension_settings.tenant_id
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid() 
    AND ur.role = 'admin'
    AND p.tenant_id = chrome_extension_settings.tenant_id
  )
);

CREATE POLICY "Users can view own tenant settings"
ON public.chrome_extension_settings
FOR SELECT
TO authenticated
USING (
  tenant_id IN (
    SELECT p.tenant_id FROM public.profiles p WHERE p.id = auth.uid()
  )
);

-- RLS Policies for chrome_extension_logs
CREATE POLICY "Users can view own logs"
ON public.chrome_extension_logs
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can insert own logs"
ON public.chrome_extension_logs
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view tenant logs"
ON public.chrome_extension_logs
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid() 
    AND ur.role = 'admin'
    AND p.tenant_id = chrome_extension_logs.tenant_id
  )
);

-- Create index for faster log queries
CREATE INDEX IF NOT EXISTS idx_extension_logs_user_date 
ON public.chrome_extension_logs(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_extension_logs_tenant_action 
ON public.chrome_extension_logs(tenant_id, action, created_at DESC);