
-- Country pricing table: per-country base + addon pricing
CREATE TABLE public.country_pricing (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  country_code TEXT NOT NULL,
  country_name TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  currency_symbol TEXT NOT NULL DEFAULT '$',
  base_price_per_user NUMERIC NOT NULL DEFAULT 0,
  addon_prices JSONB DEFAULT '{}',
  yearly_discount_percent NUMERIC NOT NULL DEFAULT 5,
  payment_gateway TEXT NOT NULL DEFAULT 'stripe',
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(country_code)
);

-- Checkout sessions table: tracks cart → payment → tenant creation
CREATE TABLE public.checkout_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE,
  country_code TEXT NOT NULL,
  currency TEXT NOT NULL,
  plan_type TEXT NOT NULL DEFAULT 'monthly',
  user_count INTEGER NOT NULL DEFAULT 1,
  base_price NUMERIC NOT NULL,
  selected_addons JSONB NOT NULL DEFAULT '[]',
  addon_total NUMERIC NOT NULL DEFAULT 0,
  grand_total NUMERIC NOT NULL,
  company_name TEXT NOT NULL,
  company_domain TEXT NOT NULL,
  admin_name TEXT NOT NULL,
  admin_email TEXT NOT NULL,
  payment_gateway TEXT NOT NULL,
  payment_intent_id TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending',
  tenant_id UUID,
  metadata JSONB DEFAULT '{}',
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '2 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.country_pricing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkout_sessions ENABLE ROW LEVEL SECURITY;

-- Country pricing: public read for pricing page, admin write via edge functions
CREATE POLICY "Anyone can view active country pricing" ON public.country_pricing
  FOR SELECT USING (is_active = true);

-- Checkout sessions: only accessible via edge functions (service role)
CREATE POLICY "Checkout sessions service role only" ON public.checkout_sessions
  FOR ALL USING (false);

-- Seed default pricing for key markets
INSERT INTO public.country_pricing (country_code, country_name, currency, currency_symbol, base_price_per_user, addon_prices, payment_gateway, display_order) VALUES
('IN', 'India', 'INR', '₹', 1999, '{"sales":699,"marketing":599,"delivery":599,"purchase":399,"it_assets":499,"hr_people":499,"time_tracker":199,"intelligence":999,"automation_workflows":699,"communication_suite":399,"support_itil":799,"security_enterprise":499,"integrations_pack":399}', 'razorpay', 1),
('US', 'United States', 'USD', '$', 29, '{"sales":9,"marketing":8,"delivery":8,"purchase":5,"it_assets":6,"hr_people":6,"time_tracker":3,"intelligence":12,"automation_workflows":9,"communication_suite":5,"support_itil":10,"security_enterprise":6,"integrations_pack":5}', 'stripe', 2),
('GB', 'United Kingdom', 'GBP', '£', 24, '{"sales":8,"marketing":7,"delivery":7,"purchase":4,"it_assets":5,"hr_people":5,"time_tracker":2,"intelligence":10,"automation_workflows":8,"communication_suite":4,"support_itil":9,"security_enterprise":5,"integrations_pack":4}', 'stripe', 3),
('AE', 'United Arab Emirates', 'AED', 'AED ', 109, '{"sales":35,"marketing":30,"delivery":30,"purchase":19,"it_assets":24,"hr_people":24,"time_tracker":9,"intelligence":45,"automation_workflows":35,"communication_suite":19,"support_itil":39,"security_enterprise":24,"integrations_pack":19}', 'stripe', 4),
('EU', 'Europe', 'EUR', '€', 27, '{"sales":8,"marketing":7,"delivery":7,"purchase":5,"it_assets":6,"hr_people":6,"time_tracker":2,"intelligence":11,"automation_workflows":8,"communication_suite":5,"support_itil":9,"security_enterprise":6,"integrations_pack":5}', 'stripe', 5),
('AU', 'Australia', 'AUD', 'A$', 45, '{"sales":14,"marketing":12,"delivery":12,"purchase":8,"it_assets":9,"hr_people":9,"time_tracker":4,"intelligence":18,"automation_workflows":14,"communication_suite":8,"support_itil":15,"security_enterprise":9,"integrations_pack":8}', 'stripe', 6),
('SG', 'Singapore', 'SGD', 'S$', 39, '{"sales":12,"marketing":10,"delivery":10,"purchase":7,"it_assets":8,"hr_people":8,"time_tracker":3,"intelligence":16,"automation_workflows":12,"communication_suite":7,"support_itil":13,"security_enterprise":8,"integrations_pack":7}', 'stripe', 7),
('CA', 'Canada', 'CAD', 'C$', 39, '{"sales":12,"marketing":10,"delivery":10,"purchase":7,"it_assets":8,"hr_people":8,"time_tracker":3,"intelligence":16,"automation_workflows":12,"communication_suite":7,"support_itil":13,"security_enterprise":8,"integrations_pack":7}', 'stripe', 8);
