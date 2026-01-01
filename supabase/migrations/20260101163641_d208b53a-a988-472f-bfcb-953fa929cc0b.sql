-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'sales_executive', 'delivery');

-- Create enum for lead sources
CREATE TYPE public.lead_source AS ENUM ('google_ads', 'meta', 'telecalling', 'whatsapp', 'referral');

-- Create enum for client categories
CREATE TYPE public.client_category AS ENUM ('local_service', 'clinic', 'real_estate', 'restaurant', 'coaching', 'manufacturer');

-- Create enum for call status
CREATE TYPE public.call_status AS ENUM ('not_connected', 'interested', 'call_back', 'closed', 'lost');

-- Create enum for payment status
CREATE TYPE public.payment_status AS ENUM ('pending', 'received');

-- Create enum for payment mode
CREATE TYPE public.payment_mode AS ENUM ('upi', 'bank', 'cash');

-- Create enum for SLA status
CREATE TYPE public.sla_status AS ENUM ('pending', 'on_time', 'delayed');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create user_roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'sales_executive',
  UNIQUE(user_id, role)
);

-- Create leads table
CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_number SERIAL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  sales_executive_id UUID REFERENCES auth.users(id) NOT NULL,
  lead_source lead_source NOT NULL,
  client_category client_category NOT NULL,
  business_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  mobile TEXT NOT NULL,
  city TEXT NOT NULL,
  call_status call_status NOT NULL DEFAULT 'not_connected',
  next_followup_date DATE,
  remarks TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create closures table
CREATE TABLE public.closures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_number SERIAL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  sales_executive_id UUID REFERENCES auth.users(id) NOT NULL,
  lead_id UUID REFERENCES public.leads(id),
  client_category client_category NOT NULL,
  business_name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  amount INTEGER NOT NULL DEFAULT 15000,
  payment_status payment_status NOT NULL DEFAULT 'pending',
  payment_mode payment_mode,
  wrong_commitment BOOLEAN DEFAULT FALSE,
  remarks TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create delivery_sla table
CREATE TABLE public.delivery_sla (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  closure_id UUID REFERENCES public.closures(id) NOT NULL UNIQUE,
  payment_received BOOLEAN DEFAULT FALSE,
  details_received BOOLEAN DEFAULT FALSE,
  start_time TIMESTAMP WITH TIME ZONE,
  deadline TIMESTAMP WITH TIME ZONE,
  website_live_time TIMESTAMP WITH TIME ZONE,
  sla_status sla_status DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create incentives table
CREATE TABLE public.incentives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_executive_id UUID REFERENCES auth.users(id) NOT NULL,
  month DATE NOT NULL,
  deals_closed INTEGER DEFAULT 0,
  incentive_amount INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  UNIQUE(sales_executive_id, month)
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.closures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_sla ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incentives ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create function to get user role
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = _user_id LIMIT 1
$$;

-- Profiles policies
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- User roles policies (only admin can manage roles)
CREATE POLICY "Users can view own role" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "System can insert roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- Leads policies
CREATE POLICY "Sales exec sees own leads, admin sees all" ON public.leads FOR SELECT TO authenticated 
  USING (sales_executive_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Sales exec can create leads" ON public.leads FOR INSERT TO authenticated 
  WITH CHECK (sales_executive_id = auth.uid());
CREATE POLICY "Sales exec can update own leads" ON public.leads FOR UPDATE TO authenticated 
  USING (sales_executive_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin can delete leads" ON public.leads FOR DELETE TO authenticated 
  USING (public.has_role(auth.uid(), 'admin'));

-- Closures policies
CREATE POLICY "Sales exec sees own closures, admin sees all" ON public.closures FOR SELECT TO authenticated 
  USING (sales_executive_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'delivery'));
CREATE POLICY "Sales exec can create closures" ON public.closures FOR INSERT TO authenticated 
  WITH CHECK (sales_executive_id = auth.uid());
CREATE POLICY "Sales exec can update own closures" ON public.closures FOR UPDATE TO authenticated 
  USING (sales_executive_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- Delivery SLA policies
CREATE POLICY "Delivery team and admin can view SLA" ON public.delivery_sla FOR SELECT TO authenticated 
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'delivery'));
CREATE POLICY "System can create SLA entries" ON public.delivery_sla FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Delivery team can update SLA" ON public.delivery_sla FOR UPDATE TO authenticated 
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'delivery'));

-- Incentives policies
CREATE POLICY "Sales exec sees own incentives, admin sees all" ON public.incentives FOR SELECT TO authenticated 
  USING (sales_executive_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin can manage incentives" ON public.incentives FOR ALL TO authenticated 
  USING (public.has_role(auth.uid(), 'admin'));

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'sales_executive'));
  
  RETURN NEW;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_leads_updated_at BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_closures_updated_at BEFORE UPDATE ON public.closures FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_delivery_sla_updated_at BEFORE UPDATE ON public.delivery_sla FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_incentives_updated_at BEFORE UPDATE ON public.incentives FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to auto-create delivery SLA when payment received
CREATE OR REPLACE FUNCTION public.handle_closure_payment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.payment_status = 'received' AND (OLD.payment_status IS NULL OR OLD.payment_status = 'pending') THEN
    INSERT INTO public.delivery_sla (closure_id, payment_received)
    VALUES (NEW.id, TRUE)
    ON CONFLICT (closure_id) DO UPDATE SET payment_received = TRUE;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_closure_payment_received
  AFTER INSERT OR UPDATE ON public.closures
  FOR EACH ROW EXECUTE FUNCTION public.handle_closure_payment();

-- Create function to auto-calculate SLA timing
CREATE OR REPLACE FUNCTION public.calculate_sla_timing()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.payment_received = TRUE AND NEW.details_received = TRUE AND NEW.start_time IS NULL THEN
    NEW.start_time = NOW();
    NEW.deadline = NOW() + INTERVAL '6 hours';
  END IF;
  
  IF NEW.website_live_time IS NOT NULL AND NEW.deadline IS NOT NULL THEN
    IF NEW.website_live_time <= NEW.deadline THEN
      NEW.sla_status = 'on_time';
    ELSE
      NEW.sla_status = 'delayed';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_sla_update
  BEFORE UPDATE ON public.delivery_sla
  FOR EACH ROW EXECUTE FUNCTION public.calculate_sla_timing();