-- Create delivery_assignment_rules table for auto-assignment configuration
CREATE TABLE public.delivery_assignment_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID REFERENCES public.services(id) ON DELETE CASCADE NOT NULL,
  delivery_user_id UUID NOT NULL,
  priority INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE(service_id, delivery_user_id)
);

-- Add assigned_delivery_user_id to delivery_sla for tracking assignment
ALTER TABLE public.delivery_sla 
ADD COLUMN assigned_delivery_user_id UUID,
ADD COLUMN assignment_timestamp TIMESTAMP WITH TIME ZONE;

-- Add efficiency_threshold settings table for configurable thresholds
CREATE TABLE public.efficiency_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Insert default efficiency settings
INSERT INTO public.efficiency_settings (setting_key, setting_value) VALUES
('sales_closure_threshold_hours', '{"fast": 24, "medium": 72, "slow": 168}'::jsonb),
('delivery_threshold_hours', '{"fast": 4, "medium": 6, "slow": 12}'::jsonb);

-- Enable RLS on new tables
ALTER TABLE public.delivery_assignment_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.efficiency_settings ENABLE ROW LEVEL SECURITY;

-- RLS policies for delivery_assignment_rules
CREATE POLICY "Admin can manage assignment rules" 
ON public.delivery_assignment_rules 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "All authenticated can view assignment rules" 
ON public.delivery_assignment_rules 
FOR SELECT 
USING (true);

-- RLS policies for efficiency_settings
CREATE POLICY "Admin can manage efficiency settings" 
ON public.efficiency_settings 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "All authenticated can view efficiency settings" 
ON public.efficiency_settings 
FOR SELECT 
USING (true);

-- Create trigger for updated_at on new tables
CREATE TRIGGER update_delivery_assignment_rules_updated_at
  BEFORE UPDATE ON public.delivery_assignment_rules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_efficiency_settings_updated_at
  BEFORE UPDATE ON public.efficiency_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to auto-assign delivery user based on services
CREATE OR REPLACE FUNCTION public.auto_assign_delivery_user(closure_id_input UUID, service_ids UUID[])
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assigned_user_id UUID;
  rule_record RECORD;
  min_load_user_id UUID;
  min_load_count INT := 999999;
  user_load INT;
BEGIN
  -- If no services provided, return null
  IF service_ids IS NULL OR array_length(service_ids, 1) IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Find delivery users who can handle any of the selected services
  FOR rule_record IN (
    SELECT DISTINCT delivery_user_id
    FROM public.delivery_assignment_rules
    WHERE service_id = ANY(service_ids)
    AND is_active = true
  ) LOOP
    -- Count current pending assignments for this user
    SELECT COUNT(*) INTO user_load
    FROM public.delivery_sla
    WHERE assigned_delivery_user_id = rule_record.delivery_user_id
    AND website_live_time IS NULL;
    
    -- Track user with minimum load (least-load logic)
    IF user_load < min_load_count THEN
      min_load_count := user_load;
      min_load_user_id := rule_record.delivery_user_id;
    END IF;
  END LOOP;
  
  -- Return the user with least load
  RETURN min_load_user_id;
END;
$$;