-- Add timer columns to daily_call_logs for Start/Stop functionality
ALTER TABLE public.daily_call_logs 
ADD COLUMN IF NOT EXISTS call_start_time TIMESTAMPTZ NULL,
ADD COLUMN IF NOT EXISTS call_end_time TIMESTAMPTZ NULL,
ADD COLUMN IF NOT EXISTS call_status TEXT DEFAULT 'idle' CHECK (call_status IN ('idle', 'in_progress', 'completed'));

-- Change call_duration_minutes to call_duration_seconds for more precision
ALTER TABLE public.daily_call_logs
ADD COLUMN IF NOT EXISTS call_duration_seconds INTEGER NULL;

-- Create function to validate same-day edit permission for sales executives
CREATE OR REPLACE FUNCTION public.check_call_log_edit_permission(
  p_call_log_id UUID,
  p_user_id UUID,
  p_is_admin BOOLEAN
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_call_log RECORD;
  v_today DATE := CURRENT_DATE;
BEGIN
  -- Get call log details
  SELECT call_date, sales_executive_id 
  INTO v_call_log
  FROM daily_call_logs 
  WHERE id = p_call_log_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Call log not found');
  END IF;

  -- Admins can edit any call log
  IF p_is_admin THEN
    RETURN jsonb_build_object('allowed', true, 'reason', 'Admin access');
  END IF;

  -- Sales executive must own the call log
  IF v_call_log.sales_executive_id != p_user_id THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'You can only edit your own call logs');
  END IF;

  -- Sales executive can only edit same-day calls
  IF v_call_log.call_date != v_today THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Call logs can only be edited on the same day');
  END IF;

  RETURN jsonb_build_object('allowed', true, 'reason', 'Same day edit allowed');
END;
$$;