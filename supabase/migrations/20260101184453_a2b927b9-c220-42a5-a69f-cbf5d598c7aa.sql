-- Create integration_sync_logs table for tracking all sync operations
CREATE TABLE IF NOT EXISTS public.integration_sync_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  integration_name TEXT NOT NULL,
  action TEXT NOT NULL, -- 'connect', 'disconnect', 'sync', 'test', 'retry'
  record_type TEXT, -- 'deal', 'invoice', 'payment', 'customer', 'email'
  record_id UUID,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'success', 'failed', 'retrying'
  error_message TEXT,
  request_payload JSONB,
  response_payload JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID
);

-- Add more columns to integration_settings for full configuration
ALTER TABLE public.integration_settings 
  ADD COLUMN IF NOT EXISTS provider_type TEXT, -- 'payment', 'email', 'accounting'
  ADD COLUMN IF NOT EXISTS environment TEXT DEFAULT 'test', -- 'test', 'live'
  ADD COLUMN IF NOT EXISTS api_key_encrypted TEXT,
  ADD COLUMN IF NOT EXISTS api_secret_encrypted TEXT,
  ADD COLUMN IF NOT EXISTS oauth_access_token TEXT,
  ADD COLUMN IF NOT EXISTS oauth_refresh_token TEXT,
  ADD COLUMN IF NOT EXISTS oauth_expires_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS default_currency TEXT DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS sync_customers BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS sync_invoices BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS sync_payments BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS auto_log_emails BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS allow_sales_email BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS sla_emails_enabled BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS last_sync_status TEXT,
  ADD COLUMN IF NOT EXISTS connection_status TEXT DEFAULT 'not_connected', -- 'not_connected', 'connected', 'error'
  ADD COLUMN IF NOT EXISTS error_message TEXT,
  ADD COLUMN IF NOT EXISTS organization_id TEXT,
  ADD COLUMN IF NOT EXISTS from_email TEXT;

-- Enable RLS on sync_logs
ALTER TABLE public.integration_sync_logs ENABLE ROW LEVEL SECURITY;

-- Policies for sync_logs
CREATE POLICY "Admin can view all sync logs" 
  ON public.integration_sync_logs 
  FOR SELECT 
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "System can manage sync logs" 
  ON public.integration_sync_logs 
  FOR ALL 
  USING (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sync_logs_integration ON public.integration_sync_logs(integration_name);
CREATE INDEX IF NOT EXISTS idx_sync_logs_status ON public.integration_sync_logs(status);
CREATE INDEX IF NOT EXISTS idx_sync_logs_created_at ON public.integration_sync_logs(created_at DESC);

-- Insert default integrations if they don't exist
INSERT INTO public.integration_settings (integration_name, provider_type, is_enabled, connection_status)
VALUES 
  ('razorpay', 'payment', false, 'not_connected'),
  ('paypal', 'payment', false, 'not_connected'),
  ('upi', 'payment', false, 'not_connected'),
  ('gmail', 'email', false, 'not_connected'),
  ('outlook', 'email', false, 'not_connected'),
  ('zoho_books', 'accounting', false, 'not_connected')
ON CONFLICT (integration_name) DO NOTHING;