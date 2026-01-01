-- Create services master table with SLA configuration
CREATE TABLE public.services (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  default_sla_hours INTEGER DEFAULT 24,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create industries master table
CREATE TABLE public.industries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.industries ENABLE ROW LEVEL SECURITY;

-- RLS Policies for services
CREATE POLICY "Anyone can view active services" ON public.services
  FOR SELECT USING (is_active = true OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin can manage services" ON public.services
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for industries
CREATE POLICY "Anyone can view active industries" ON public.industries
  FOR SELECT USING (is_active = true OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin can manage industries" ON public.industries
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Add triggers for updated_at
CREATE TRIGGER update_services_updated_at
  BEFORE UPDATE ON public.services
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_industries_updated_at
  BEFORE UPDATE ON public.industries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default Cybaem Tech services
INSERT INTO public.services (name, description, default_sla_hours, display_order) VALUES
  ('Website Design & Development', 'Custom website design and development', 48, 1),
  ('Web Application Development', 'Full-stack web application development', 120, 2),
  ('Mobile App Development', 'iOS and Android app development', 240, 3),
  ('Managed IT Services', 'Ongoing IT management and support', 72, 4),
  ('IT Infrastructure Setup', 'Network, server, and infrastructure setup', 96, 5),
  ('Cloud Services', 'Cloud migration and management', 72, 6),
  ('Cybersecurity Services', 'Security audits and implementation', 48, 7),
  ('Email & Microsoft 365', 'Email setup and M365 configuration', 24, 8),
  ('IT Staff Augmentation', 'Dedicated IT resources', 48, 9),
  ('Digital Marketing & SEO', 'SEO, SEM, and digital marketing', 72, 10),
  ('AMC & Support Contracts', 'Annual maintenance contracts', 24, 11),
  ('Custom IT Solutions', 'Bespoke IT solutions', 120, 12);

-- Insert default industries
INSERT INTO public.industries (name, display_order) VALUES
  ('Local Services', 1),
  ('Healthcare / Clinics', 2),
  ('Real Estate', 3),
  ('Restaurants & Hospitality', 4),
  ('Education & Coaching', 5),
  ('Manufacturing', 6),
  ('Retail', 7),
  ('E-commerce', 8),
  ('Logistics', 9),
  ('Finance & Consulting', 10),
  ('IT & SaaS', 11),
  ('NGOs', 12),
  ('Government', 13),
  ('Startups', 14),
  ('Others', 15);

-- Add industry_id to leads (keeping existing client_category for backward compatibility)
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS industry_id UUID REFERENCES public.industries(id);
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS interested_services UUID[] DEFAULT '{}';
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS email TEXT;

-- Add industry_id and services to closures
ALTER TABLE public.closures ADD COLUMN IF NOT EXISTS industry_id UUID REFERENCES public.industries(id);
ALTER TABLE public.closures ADD COLUMN IF NOT EXISTS selected_services UUID[] DEFAULT '{}';
ALTER TABLE public.closures ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'INR';

-- Update delivery_sla to support service-based SLA
ALTER TABLE public.delivery_sla ADD COLUMN IF NOT EXISTS sla_hours INTEGER DEFAULT 48;
ALTER TABLE public.delivery_sla ADD COLUMN IF NOT EXISTS requirements_received BOOLEAN DEFAULT false;