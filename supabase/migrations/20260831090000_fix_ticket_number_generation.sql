-- Migration: Fix ticket_number generation trigger to prevent duplicate key violations
-- Date: 2026-08-31

CREATE OR REPLACE FUNCTION public.generate_ticket_number()
RETURNS TRIGGER AS $$
DECLARE
  v_next BIGINT;
  v_candidate TEXT;
  v_exists BOOLEAN;
BEGIN
  -- Safely set sla_deadline if not explicitly set
  IF NEW.sla_deadline IS NULL THEN
    NEW.sla_deadline := COALESCE(NEW.created_at, now()) + (COALESCE(NEW.sla_hours, 24) || ' hours')::INTERVAL;
  END IF;

  -- If client provided a valid non-empty ticket_number in standard TKT-XXXXXX format that does not already exist, keep it
  IF NEW.ticket_number IS NOT NULL AND TRIM(NEW.ticket_number) != '' AND NEW.ticket_number ~ '^TKT-\d{1,6}$' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.support_tickets 
      WHERE ticket_number = NEW.ticket_number 
        AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) INTO v_exists;

    IF NOT v_exists THEN
      RETURN NEW;
    END IF;
  END IF;

  -- Generate sequential ticket_number using MAX integer suffix for standard 6-digit TKT-XXXXXX format
  SELECT COALESCE(MAX(
    CASE 
      WHEN ticket_number ~ '^TKT-\d{1,6}$' THEN (regexp_replace(ticket_number, '\D', '', 'g'))::BIGINT
      ELSE NULL 
    END
  ), 0) + 1
  INTO v_next
  FROM public.support_tickets;

  -- Collision-proof loop: find next available unique TKT-XXXXXX number
  LOOP
    v_candidate := 'TKT-' || LPAD(v_next::TEXT, 6, '0');
    SELECT EXISTS (
      SELECT 1 FROM public.support_tickets WHERE ticket_number = v_candidate
    ) INTO v_exists;

    IF NOT v_exists THEN
      NEW.ticket_number := v_candidate;
      EXIT;
    END IF;

    v_next := v_next + 1;
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Ensure trigger is properly bound to public.support_tickets
DROP TRIGGER IF EXISTS trigger_generate_ticket_number ON public.support_tickets;
CREATE TRIGGER trigger_generate_ticket_number
  BEFORE INSERT ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.generate_ticket_number();
