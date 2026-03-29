
-- 1. Enable pgcrypto for encryption functions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Create security_alerts table for suspicious activity detection
CREATE TABLE IF NOT EXISTS public.security_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'medium',
  title TEXT NOT NULL,
  description TEXT,
  source_ip TEXT,
  user_id UUID,
  module_key TEXT,
  metadata JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'new',
  acknowledged_by UUID,
  acknowledged_at TIMESTAMPTZ,
  resolved_by UUID,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "security_alerts_tenant_isolation" ON public.security_alerts
  FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

-- 3. Create entity_activity_logs for generic activity timeline
CREATE TABLE IF NOT EXISTS public.entity_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  action_type TEXT NOT NULL,
  field_name TEXT,
  old_value TEXT,
  new_value TEXT,
  performed_by UUID,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_entity_activity_entity ON public.entity_activity_logs(entity_type, entity_id);
CREATE INDEX idx_entity_activity_tenant ON public.entity_activity_logs(tenant_id);

ALTER TABLE public.entity_activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "entity_activity_tenant_isolation" ON public.entity_activity_logs
  FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

-- 4. Expand field_permissions to support all entity types
-- Add entity_type column if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'custom_field_definitions' AND column_name = 'entity_type'
  ) THEN
    ALTER TABLE public.custom_field_definitions ADD COLUMN entity_type TEXT DEFAULT 'lead';
  END IF;
END $$;

-- 5. Create encrypted_fields table for storing encrypted PII
CREATE TABLE IF NOT EXISTS public.encrypted_fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  field_key TEXT NOT NULL,
  encrypted_value BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(entity_id, field_key)
);

ALTER TABLE public.encrypted_fields ENABLE ROW LEVEL SECURITY;

CREATE POLICY "encrypted_fields_tenant_isolation" ON public.encrypted_fields
  FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

-- 6. Create encrypt/decrypt helper functions
CREATE OR REPLACE FUNCTION public.encrypt_sensitive(plain_text TEXT, encryption_key TEXT)
RETURNS BYTEA
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN pgp_sym_encrypt(plain_text, encryption_key);
END;
$$;

CREATE OR REPLACE FUNCTION public.decrypt_sensitive(cipher_data BYTEA, encryption_key TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN pgp_sym_decrypt(cipher_data, encryption_key);
EXCEPTION WHEN OTHERS THEN
  RETURN '[DECRYPTION_FAILED]';
END;
$$;

-- 7. Security alert detection trigger for access violations
CREATE OR REPLACE FUNCTION public.fn_detect_security_anomaly()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  violation_count INT;
  alert_title TEXT;
BEGIN
  -- Count recent violations by this user (last hour)
  SELECT COUNT(*) INTO violation_count
  FROM public.access_violation_logs
  WHERE user_id = NEW.user_id
    AND created_at > now() - interval '1 hour';

  -- Alert if 5+ violations in an hour
  IF violation_count >= 5 THEN
    alert_title := 'Suspicious Activity: ' || violation_count || ' access violations in 1 hour';
    
    INSERT INTO public.security_alerts (
      tenant_id, alert_type, severity, title, description,
      source_ip, user_id, module_key, metadata
    ) VALUES (
      NEW.tenant_id, 'access_violation_spike', 'high', alert_title,
      'User triggered multiple access violations in a short period',
      NEW.ip_address, NEW.user_id, NEW.module_key,
      jsonb_build_object('violation_count', violation_count, 'latest_action', NEW.attempted_action)
    );
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_detect_security_anomaly ON public.access_violation_logs;
CREATE TRIGGER trg_detect_security_anomaly
  AFTER INSERT ON public.access_violation_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_detect_security_anomaly();

-- 8. Add realtime for security_alerts
ALTER PUBLICATION supabase_realtime ADD TABLE public.security_alerts;
