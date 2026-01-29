-- Add client_id to leads table to link leads with clients
ALTER TABLE public.leads 
ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_leads_client_id ON public.leads(client_id);

-- Add trigger to auto-create client when lead is converted to closure
CREATE OR REPLACE FUNCTION public.auto_link_or_create_client()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_client_id UUID;
BEGIN
  -- If client_id is already set, use it
  IF NEW.client_id IS NOT NULL THEN
    RETURN NEW;
  END IF;
  
  -- Try to find existing client by mobile
  SELECT id INTO v_client_id
  FROM public.clients
  WHERE mobile = NEW.mobile
    AND status = 'active'
  LIMIT 1;
  
  -- If found, link to existing client
  IF v_client_id IS NOT NULL THEN
    NEW.client_id := v_client_id;
  ELSE
    -- Create new client record
    INSERT INTO public.clients (
      business_name,
      contact_person,
      mobile,
      email,
      city,
      industry_id,
      status,
      tenant_id,
      total_revenue_collected,
      total_deals_count,
      average_deal_size,
      client_age_months,
      clv_actual,
      clv_trend,
      purchase_frequency_per_year,
      payment_reliability_score,
      avg_payment_delay_days
    ) VALUES (
      NEW.business_name,
      NULL, -- contact_person will be set from lead's contact_person via closure
      NEW.mobile,
      NEW.client_email,
      NULL, -- city
      NEW.industry_id,
      'active',
      NEW.tenant_id,
      0, 0, 0, 0, 0, 'stable', 0, 100, 0
    )
    RETURNING id INTO v_client_id;
    
    NEW.client_id := v_client_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for closures to auto-link/create client
DROP TRIGGER IF EXISTS trigger_auto_link_client ON public.closures;
CREATE TRIGGER trigger_auto_link_client
  BEFORE INSERT ON public.closures
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_link_or_create_client();

-- Update trigger to recalculate CLV when closure is created or updated
CREATE OR REPLACE FUNCTION public.update_client_clv_on_closure()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Recalculate CLV for the client if payment is received
  IF NEW.client_id IS NOT NULL AND NEW.payment_status = 'received' THEN
    PERFORM public.calculate_client_clv(NEW.client_id);
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_update_client_clv ON public.closures;
CREATE TRIGGER trigger_update_client_clv
  AFTER INSERT OR UPDATE OF payment_status ON public.closures
  FOR EACH ROW
  EXECUTE FUNCTION public.update_client_clv_on_closure();