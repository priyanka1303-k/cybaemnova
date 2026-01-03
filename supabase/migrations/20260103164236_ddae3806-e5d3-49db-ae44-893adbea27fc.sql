-- Create call type enum
CREATE TYPE public.call_type AS ENUM ('cold_call', 'follow_up', 'reference');

-- Create call outcome enum  
CREATE TYPE public.call_outcome AS ENUM ('not_reachable', 'busy', 'call_back', 'interested', 'not_interested', 'already_client');

-- Create call conversion status enum
CREATE TYPE public.call_conversion_status AS ENUM ('pending', 'converted_to_lead', 'converted_to_deal', 'no_conversion');

-- Create daily_call_logs table
CREATE TABLE public.daily_call_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  call_number SERIAL,
  call_date DATE NOT NULL DEFAULT CURRENT_DATE,
  sales_executive_id UUID NOT NULL REFERENCES auth.users(id),
  business_name TEXT NOT NULL,
  contact_person TEXT,
  mobile TEXT NOT NULL,
  city TEXT,
  call_type public.call_type NOT NULL DEFAULT 'cold_call',
  call_outcome public.call_outcome NOT NULL,
  call_duration_minutes INTEGER DEFAULT 0,
  notes TEXT,
  conversion_status public.call_conversion_status NOT NULL DEFAULT 'pending',
  converted_lead_id UUID REFERENCES public.leads(id),
  converted_closure_id UUID REFERENCES public.closures(id),
  converted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.daily_call_logs ENABLE ROW LEVEL SECURITY;

-- Sales exec can view own call logs, admin sees all
CREATE POLICY "Sales exec sees own calls, admin sees all"
ON public.daily_call_logs
FOR SELECT
USING (
  sales_executive_id = auth.uid() 
  OR has_role(auth.uid(), 'admin')
);

-- Sales exec can create own call logs
CREATE POLICY "Sales exec can create call logs"
ON public.daily_call_logs
FOR INSERT
WITH CHECK (sales_executive_id = auth.uid());

-- Sales exec can update own call logs (same day only), admin can update any
CREATE POLICY "Sales exec can update own same-day calls, admin can update any"
ON public.daily_call_logs
FOR UPDATE
USING (
  (sales_executive_id = auth.uid() AND call_date = CURRENT_DATE)
  OR has_role(auth.uid(), 'admin')
);

-- Only admin can delete
CREATE POLICY "Admin can delete call logs"
ON public.daily_call_logs
FOR DELETE
USING (has_role(auth.uid(), 'admin'));

-- Create trigger for updated_at
CREATE TRIGGER update_daily_call_logs_updated_at
BEFORE UPDATE ON public.daily_call_logs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for performance
CREATE INDEX idx_daily_call_logs_sales_exec ON public.daily_call_logs(sales_executive_id);
CREATE INDEX idx_daily_call_logs_date ON public.daily_call_logs(call_date);
CREATE INDEX idx_daily_call_logs_mobile ON public.daily_call_logs(mobile);
CREATE INDEX idx_daily_call_logs_outcome ON public.daily_call_logs(call_outcome);

-- Add 'calling' to lead_source enum if not exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'calling' AND enumtypid = 'public.lead_source'::regtype) THEN
    ALTER TYPE public.lead_source ADD VALUE 'calling';
  END IF;
END$$;