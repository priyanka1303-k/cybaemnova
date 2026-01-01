-- ======================================================
-- GOVERNANCE LAYER: State Machine, Soft Deletes, AI Governance
-- ======================================================

-- 1. Create entity_status enum for lifecycle state machine
CREATE TYPE public.entity_status AS ENUM (
  'active',
  'archived',
  'locked',
  'sync_failed'
);

-- 2. Add governance columns to leads table
ALTER TABLE public.leads 
ADD COLUMN IF NOT EXISTS is_archived boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS archived_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS archived_by uuid,
ADD COLUMN IF NOT EXISTS is_converted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS converted_at timestamp with time zone;

-- 3. Add governance columns to closures table
ALTER TABLE public.closures
ADD COLUMN IF NOT EXISTS is_archived boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS archived_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS archived_by uuid,
ADD COLUMN IF NOT EXISTS is_locked boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS locked_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS locked_reason text,
ADD COLUMN IF NOT EXISTS has_partial_payment boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS sync_status text DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS last_sync_error text;

-- 4. Add governance columns to invoices table
ALTER TABLE public.invoices
ADD COLUMN IF NOT EXISTS is_locked boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS locked_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS locked_reason text,
ADD COLUMN IF NOT EXISTS amount_change_approved_by uuid,
ADD COLUMN IF NOT EXISTS amount_change_approved_at timestamp with time zone;

-- 5. Create AI override logging table
CREATE TABLE IF NOT EXISTS public.ai_override_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  ai_recommendation jsonb NOT NULL,
  user_action text NOT NULL,
  override_reason text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Enable RLS on ai_override_logs
ALTER TABLE public.ai_override_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies for ai_override_logs
CREATE POLICY "Admin can view all override logs"
ON public.ai_override_logs
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can create their own override logs"
ON public.ai_override_logs
FOR INSERT
WITH CHECK (user_id = auth.uid());

-- 6. Create rate limiting table
CREATE TABLE IF NOT EXISTS public.rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  action_type text NOT NULL,
  action_count integer DEFAULT 1,
  window_start timestamp with time zone DEFAULT now() NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  UNIQUE(user_id, action_type, window_start)
);

-- Enable RLS on rate_limits
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- RLS policies for rate_limits
CREATE POLICY "System can manage rate limits"
ON public.rate_limits
FOR ALL
USING (true);

-- 7. Create job queue table for async processing
CREATE TABLE IF NOT EXISTS public.background_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_type text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}',
  status text DEFAULT 'pending' NOT NULL,
  priority integer DEFAULT 0,
  attempts integer DEFAULT 0,
  max_attempts integer DEFAULT 3,
  error_message text,
  scheduled_at timestamp with time zone DEFAULT now(),
  started_at timestamp with time zone,
  completed_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Enable RLS on background_jobs
ALTER TABLE public.background_jobs ENABLE ROW LEVEL SECURITY;

-- RLS policies for background_jobs
CREATE POLICY "Admin can view all jobs"
ON public.background_jobs
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "System can manage jobs"
ON public.background_jobs
FOR ALL
USING (true);

-- 8. Create exchange rate cache table
CREATE TABLE IF NOT EXISTS public.exchange_rate_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  base_currency text NOT NULL,
  target_currency text NOT NULL,
  rate numeric NOT NULL,
  fetched_at timestamp with time zone DEFAULT now() NOT NULL,
  is_fallback boolean DEFAULT false,
  source text,
  UNIQUE(base_currency, target_currency)
);

-- Enable RLS
ALTER TABLE public.exchange_rate_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view exchange rates"
ON public.exchange_rate_cache
FOR SELECT
USING (true);

CREATE POLICY "System can manage exchange rates"
ON public.exchange_rate_cache
FOR ALL
USING (true);

-- 9. Create data export logs table
CREATE TABLE IF NOT EXISTS public.data_export_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  export_type text NOT NULL,
  entity_type text NOT NULL,
  filters jsonb,
  record_count integer,
  file_url text,
  status text DEFAULT 'processing' NOT NULL,
  started_at timestamp with time zone DEFAULT now(),
  completed_at timestamp with time zone,
  expires_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE public.data_export_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can view all exports"
ON public.data_export_logs
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own exports"
ON public.data_export_logs
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can create exports"
ON public.data_export_logs
FOR INSERT
WITH CHECK (user_id = auth.uid());

-- 10. Function to check if entity can be edited
CREATE OR REPLACE FUNCTION public.can_edit_entity(
  p_entity_type text,
  p_entity_id uuid,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin boolean;
  v_is_locked boolean := false;
  v_is_archived boolean := false;
  v_payment_received boolean := false;
  v_has_invoice boolean := false;
BEGIN
  -- Check if user is admin (admins can always edit)
  SELECT public.has_role(p_user_id, 'admin') INTO v_is_admin;
  IF v_is_admin THEN
    RETURN true;
  END IF;
  
  IF p_entity_type = 'lead' THEN
    SELECT is_archived, is_converted INTO v_is_archived, v_payment_received
    FROM public.leads WHERE id = p_entity_id;
    
    -- Converted leads are read-only for non-admins
    IF v_payment_received THEN
      RETURN false;
    END IF;
    
  ELSIF p_entity_type = 'closure' THEN
    SELECT is_locked, is_archived, 
           (payment_status = 'received'), 
           (SELECT COUNT(*) > 0 FROM public.invoices WHERE closure_id = p_entity_id)
    INTO v_is_locked, v_is_archived, v_payment_received, v_has_invoice
    FROM public.closures WHERE id = p_entity_id;
    
    -- Closure is locked after payment or invoice
    IF v_is_locked OR v_payment_received OR v_has_invoice THEN
      RETURN false;
    END IF;
    
  ELSIF p_entity_type = 'invoice' THEN
    SELECT is_locked, (zoho_sync_status = 'synced')
    INTO v_is_locked, v_payment_received
    FROM public.invoices WHERE id = p_entity_id;
    
    IF v_is_locked OR v_payment_received THEN
      RETURN false;
    END IF;
  END IF;
  
  -- Archived entities are always read-only
  IF v_is_archived THEN
    RETURN false;
  END IF;
  
  RETURN true;
END;
$$;

-- 11. Function to archive entity (soft delete)
CREATE OR REPLACE FUNCTION public.archive_entity(
  p_entity_type text,
  p_entity_id uuid,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only admin can archive
  IF NOT public.has_role(p_user_id, 'admin') THEN
    RAISE EXCEPTION 'Only administrators can archive entities';
  END IF;
  
  IF p_entity_type = 'lead' THEN
    UPDATE public.leads 
    SET is_archived = true, archived_at = now(), archived_by = p_user_id
    WHERE id = p_entity_id;
  ELSIF p_entity_type = 'closure' THEN
    UPDATE public.closures 
    SET is_archived = true, archived_at = now(), archived_by = p_user_id
    WHERE id = p_entity_id;
  ELSE
    RAISE EXCEPTION 'Unknown entity type: %', p_entity_type;
  END IF;
  
  RETURN true;
END;
$$;

-- 12. Function to check rate limit
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_user_id uuid,
  p_action_type text,
  p_max_requests integer,
  p_window_seconds integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_count integer;
  v_window_start timestamp with time zone;
BEGIN
  v_window_start := date_trunc('minute', now());
  
  -- Get current count for this window
  SELECT COALESCE(SUM(action_count), 0) INTO v_current_count
  FROM public.rate_limits
  WHERE user_id = p_user_id 
    AND action_type = p_action_type
    AND window_start > (now() - (p_window_seconds || ' seconds')::interval);
  
  IF v_current_count >= p_max_requests THEN
    RETURN false;
  END IF;
  
  -- Increment counter
  INSERT INTO public.rate_limits (user_id, action_type, window_start)
  VALUES (p_user_id, p_action_type, v_window_start)
  ON CONFLICT (user_id, action_type, window_start)
  DO UPDATE SET action_count = rate_limits.action_count + 1;
  
  RETURN true;
END;
$$;

-- 13. Function to lock closure after payment
CREATE OR REPLACE FUNCTION public.lock_closure_on_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.payment_status = 'received' AND (OLD.payment_status IS NULL OR OLD.payment_status = 'pending') THEN
    NEW.is_locked := true;
    NEW.locked_at := now();
    NEW.locked_reason := 'Payment received';
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger for auto-locking closure
DROP TRIGGER IF EXISTS lock_closure_on_payment_trigger ON public.closures;
CREATE TRIGGER lock_closure_on_payment_trigger
BEFORE UPDATE ON public.closures
FOR EACH ROW
EXECUTE FUNCTION public.lock_closure_on_payment();

-- 14. Function to lock invoice on Zoho sync
CREATE OR REPLACE FUNCTION public.lock_invoice_on_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.zoho_sync_status = 'synced' AND (OLD.zoho_sync_status IS NULL OR OLD.zoho_sync_status != 'synced') THEN
    NEW.is_locked := true;
    NEW.locked_at := now();
    NEW.locked_reason := 'Synced to Zoho Books';
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger for auto-locking invoice
DROP TRIGGER IF EXISTS lock_invoice_on_sync_trigger ON public.invoices;
CREATE TRIGGER lock_invoice_on_sync_trigger
BEFORE UPDATE ON public.invoices
FOR EACH ROW
EXECUTE FUNCTION public.lock_invoice_on_sync();

-- 15. Add tenant_id column for future multi-tenancy (future ready)
-- This is a preparatory column that doesn't enforce anything yet
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS tenant_id uuid;
ALTER TABLE public.closures ADD COLUMN IF NOT EXISTS tenant_id uuid;
ALTER TABLE public.delivery_sla ADD COLUMN IF NOT EXISTS tenant_id uuid;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS tenant_id uuid;

-- 16. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_leads_archived ON public.leads(is_archived) WHERE is_archived = false;
CREATE INDEX IF NOT EXISTS idx_closures_archived ON public.closures(is_archived) WHERE is_archived = false;
CREATE INDEX IF NOT EXISTS idx_closures_locked ON public.closures(is_locked) WHERE is_locked = true;
CREATE INDEX IF NOT EXISTS idx_background_jobs_status ON public.background_jobs(status, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_rate_limits_user_action ON public.rate_limits(user_id, action_type, window_start);
CREATE INDEX IF NOT EXISTS idx_ai_override_logs_user ON public.ai_override_logs(user_id, created_at DESC);

-- 17. Update triggers for updated_at on new tables
CREATE TRIGGER update_background_jobs_updated_at
BEFORE UPDATE ON public.background_jobs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();