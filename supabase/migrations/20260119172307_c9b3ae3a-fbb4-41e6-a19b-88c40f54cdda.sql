
-- =====================================================
-- GLOBAL SYSTEM FIELDS - Add to all core entities
-- =====================================================

-- LEADS TABLE - Add global + lead-specific fields
ALTER TABLE public.leads 
ADD COLUMN IF NOT EXISTS status_reason text,
ADD COLUMN IF NOT EXISTS last_updated_by uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS source_channel_detail text,
ADD COLUMN IF NOT EXISTS lead_priority text CHECK (lead_priority IN ('hot', 'warm', 'cold')),
ADD COLUMN IF NOT EXISTS expected_close_date date,
ADD COLUMN IF NOT EXISTS lead_score integer,
ADD COLUMN IF NOT EXISTS consent_status boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS disqualification_reason text;

-- CLOSURES (DEALS) TABLE - Add global + deal-specific fields
ALTER TABLE public.closures 
ADD COLUMN IF NOT EXISTS status_reason text,
ADD COLUMN IF NOT EXISTS last_updated_by uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS source_channel_detail text,
ADD COLUMN IF NOT EXISTS deal_probability integer CHECK (deal_probability >= 0 AND deal_probability <= 100),
ADD COLUMN IF NOT EXISTS deal_lost_reason text,
ADD COLUMN IF NOT EXISTS negotiation_notes text,
ADD COLUMN IF NOT EXISTS approval_required boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS deal_margin numeric(5,2);

-- DAILY CALL LOGS TABLE - Add global + call-specific fields
ALTER TABLE public.daily_call_logs 
ADD COLUMN IF NOT EXISTS status_reason text,
ADD COLUMN IF NOT EXISTS last_updated_by uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS source_channel_detail text,
ADD COLUMN IF NOT EXISTS call_attempt_number integer DEFAULT 1,
ADD COLUMN IF NOT EXISTS callback_datetime timestamp with time zone,
ADD COLUMN IF NOT EXISTS call_disposition_code text,
ADD COLUMN IF NOT EXISTS recording_consent_given boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS call_cost numeric(10,2);

-- INCENTIVES TABLE - Add global + incentive-specific fields
ALTER TABLE public.incentives 
ADD COLUMN IF NOT EXISTS status_reason text,
ADD COLUMN IF NOT EXISTS last_updated_by uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS last_updated_at timestamp with time zone DEFAULT now(),
ADD COLUMN IF NOT EXISTS is_archived boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS source_channel_detail text,
ADD COLUMN IF NOT EXISTS incentive_eligibility_reason text,
ADD COLUMN IF NOT EXISTS incentive_adjustment_reason text,
ADD COLUMN IF NOT EXISTS payout_mode text CHECK (payout_mode IN ('bank', 'cash', 'other')),
ADD COLUMN IF NOT EXISTS incentive_hold_flag boolean DEFAULT false;

-- TARGETS TABLE - Add global fields (if targets table exists)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'targets') THEN
    ALTER TABLE public.targets 
    ADD COLUMN IF NOT EXISTS status_reason text,
    ADD COLUMN IF NOT EXISTS last_updated_by uuid,
    ADD COLUMN IF NOT EXISTS last_updated_at timestamp with time zone DEFAULT now(),
    ADD COLUMN IF NOT EXISTS is_archived boolean DEFAULT false,
    ADD COLUMN IF NOT EXISTS source_channel_detail text;
  END IF;
END $$;

-- COMMISSION RECORDS TABLE - Add global fields for incentive tracking
ALTER TABLE public.commission_records 
ADD COLUMN IF NOT EXISTS status_reason text,
ADD COLUMN IF NOT EXISTS last_updated_by uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS is_archived boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS payout_mode text CHECK (payout_mode IN ('bank', 'cash', 'other')),
ADD COLUMN IF NOT EXISTS hold_flag boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS eligibility_reason text,
ADD COLUMN IF NOT EXISTS adjustment_reason text;

-- =====================================================
-- AUTO-UPDATE TRIGGERS for last_updated_by and last_updated_at
-- =====================================================

-- Function to auto-set last_updated_by and last_updated_at
CREATE OR REPLACE FUNCTION public.set_last_updated_info()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_updated_by = auth.uid();
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for leads
DROP TRIGGER IF EXISTS set_leads_last_updated ON public.leads;
CREATE TRIGGER set_leads_last_updated
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.set_last_updated_info();

-- Trigger for closures
DROP TRIGGER IF EXISTS set_closures_last_updated ON public.closures;
CREATE TRIGGER set_closures_last_updated
  BEFORE UPDATE ON public.closures
  FOR EACH ROW
  EXECUTE FUNCTION public.set_last_updated_info();

-- Trigger for daily_call_logs
DROP TRIGGER IF EXISTS set_daily_call_logs_last_updated ON public.daily_call_logs;
CREATE TRIGGER set_daily_call_logs_last_updated
  BEFORE UPDATE ON public.daily_call_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_last_updated_info();

-- Trigger for incentives
DROP TRIGGER IF EXISTS set_incentives_last_updated ON public.incentives;
CREATE TRIGGER set_incentives_last_updated
  BEFORE UPDATE ON public.incentives
  FOR EACH ROW
  EXECUTE FUNCTION public.set_last_updated_info();

-- Trigger for commission_records
DROP TRIGGER IF EXISTS set_commission_records_last_updated ON public.commission_records;
CREATE TRIGGER set_commission_records_last_updated
  BEFORE UPDATE ON public.commission_records
  FOR EACH ROW
  EXECUTE FUNCTION public.set_last_updated_info();

-- =====================================================
-- CALL ATTEMPT NUMBER AUTO-INCREMENT FUNCTION
-- =====================================================

CREATE OR REPLACE FUNCTION public.set_call_attempt_number()
RETURNS TRIGGER AS $$
BEGIN
  -- Count existing calls for the same mobile number by the same user
  SELECT COALESCE(MAX(call_attempt_number), 0) + 1
  INTO NEW.call_attempt_number
  FROM public.daily_call_logs
  WHERE mobile = NEW.mobile
  AND sales_executive_id = NEW.sales_executive_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for auto-incrementing call attempt number
DROP TRIGGER IF EXISTS set_call_attempt_number_trigger ON public.daily_call_logs;
CREATE TRIGGER set_call_attempt_number_trigger
  BEFORE INSERT ON public.daily_call_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_call_attempt_number();
