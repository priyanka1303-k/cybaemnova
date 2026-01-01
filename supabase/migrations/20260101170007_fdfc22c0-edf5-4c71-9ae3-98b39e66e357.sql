-- Add duplicate tracking to leads
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS is_duplicate BOOLEAN DEFAULT false;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS duplicate_of UUID REFERENCES public.leads(id);

-- Create integration settings table
CREATE TABLE public.integration_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  integration_name TEXT NOT NULL UNIQUE,
  is_enabled BOOLEAN DEFAULT false,
  webhook_secret TEXT,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create assignment tracker for round-robin
CREATE TABLE public.lead_assignment_tracker (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  last_assigned_index INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_assignment_tracker ENABLE ROW LEVEL SECURITY;

-- Integration settings policies (admin only)
CREATE POLICY "Admin can manage integration settings"
ON public.integration_settings FOR ALL
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "System can read integration settings"
ON public.integration_settings FOR SELECT
USING (true);

-- Assignment tracker policies
CREATE POLICY "System can manage assignment tracker"
ON public.lead_assignment_tracker FOR ALL
USING (true);

-- Insert default integration settings
INSERT INTO public.integration_settings (integration_name, is_enabled, webhook_secret)
VALUES 
  ('google_ads', false, encode(gen_random_bytes(32), 'hex')),
  ('meta', false, encode(gen_random_bytes(32), 'hex'));

-- Insert initial assignment tracker
INSERT INTO public.lead_assignment_tracker (last_assigned_index) VALUES (0);

-- Add trigger for updated_at
CREATE TRIGGER update_integration_settings_updated_at
BEFORE UPDATE ON public.integration_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function for round-robin assignment
CREATE OR REPLACE FUNCTION public.get_next_sales_executive()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sales_execs UUID[];
  current_index INTEGER;
  next_index INTEGER;
  selected_id UUID;
BEGIN
  -- Get all sales executives
  SELECT ARRAY_AGG(user_id ORDER BY user_id) INTO sales_execs
  FROM public.user_roles
  WHERE role = 'sales_executive';
  
  IF sales_execs IS NULL OR array_length(sales_execs, 1) = 0 THEN
    RETURN NULL;
  END IF;
  
  -- Get current index
  SELECT last_assigned_index INTO current_index
  FROM public.lead_assignment_tracker
  LIMIT 1;
  
  -- Calculate next index (round-robin)
  next_index := (COALESCE(current_index, 0) + 1) % array_length(sales_execs, 1);
  
  -- Update tracker
  UPDATE public.lead_assignment_tracker
  SET last_assigned_index = next_index, updated_at = NOW();
  
  -- Return the selected sales executive
  RETURN sales_execs[next_index + 1]; -- PostgreSQL arrays are 1-indexed
END;
$$;

-- Create function for duplicate detection
CREATE OR REPLACE FUNCTION public.check_duplicate_lead(mobile_number TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  existing_id UUID;
BEGIN
  SELECT id INTO existing_id
  FROM public.leads
  WHERE mobile = mobile_number
  AND is_duplicate = false
  LIMIT 1;
  
  RETURN existing_id;
END;
$$;