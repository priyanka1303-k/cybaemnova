-- Founder Business Control Module Schema

-- Enum for pod assignment
CREATE TYPE public.business_pod AS ENUM ('india', 'global');

-- Enum for employee status
CREATE TYPE public.employee_status AS ENUM ('active', 'pip', 'exit', 'inactive');

-- Enum for target type
CREATE TYPE public.target_type AS ENUM ('revenue', 'leads', 'closures', 'pipeline_value', 'mrr', 'renewals');

-- Enum for target level
CREATE TYPE public.target_level AS ENUM ('person', 'service', 'pod');

-- Enum for performance status
CREATE TYPE public.performance_status AS ENUM ('green', 'amber', 'red');

-- Enum for service status tag
CREATE TYPE public.service_status_tag AS ENUM ('kill', 'scale', 'maintain');

-- Enum for PIP status
CREATE TYPE public.pip_status AS ENUM ('active', 'completed', 'extended', 'exit_approved');

-- Extend profiles table with founder-control fields
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS salary NUMERIC(12, 2),
ADD COLUMN IF NOT EXISTS pod public.business_pod,
ADD COLUMN IF NOT EXISTS services_owned TEXT[],
ADD COLUMN IF NOT EXISTS reports_to UUID REFERENCES public.profiles(id),
ADD COLUMN IF NOT EXISTS employee_status public.employee_status DEFAULT 'active',
ADD COLUMN IF NOT EXISTS start_date DATE,
ADD COLUMN IF NOT EXISTS employee_title TEXT;

-- Performance Targets table
CREATE TABLE public.performance_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_level public.target_level NOT NULL,
  target_type public.target_type NOT NULL,
  user_id UUID REFERENCES public.profiles(id), -- for person-level
  service_id UUID REFERENCES public.services(id), -- for service-level
  pod public.business_pod, -- for pod-level
  target_month DATE NOT NULL, -- First day of month
  target_value NUMERIC(14, 2) NOT NULL,
  is_locked BOOLEAN DEFAULT false,
  locked_at TIMESTAMPTZ,
  locked_by UUID,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  created_by UUID,
  notes TEXT
);

-- Target change audit log
CREATE TABLE public.target_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_id UUID REFERENCES public.performance_targets(id) ON DELETE CASCADE,
  changed_by UUID NOT NULL,
  old_value NUMERIC(14, 2),
  new_value NUMERIC(14, 2),
  change_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Weekly performance records
CREATE TABLE public.weekly_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id),
  service_id UUID REFERENCES public.services(id),
  pod public.business_pod,
  week_start DATE NOT NULL,
  target_value NUMERIC(14, 2),
  actual_value NUMERIC(14, 2),
  achievement_percentage NUMERIC(5, 2),
  status public.performance_status,
  consecutive_red_weeks INTEGER DEFAULT 0,
  consecutive_amber_weeks INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Performance Improvement Plan (PIP) records
CREATE TABLE public.pip_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  duration_days INTEGER NOT NULL, -- 30, 60, or 90
  status public.pip_status DEFAULT 'active',
  trigger_reason TEXT,
  improvement_goals TEXT,
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  exit_approved_at TIMESTAMPTZ,
  exit_approved_by UUID,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Performance warnings
CREATE TABLE public.performance_warnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) NOT NULL,
  warning_type TEXT NOT NULL, -- 'verbal', 'written', 'final'
  issued_date DATE NOT NULL,
  issued_by UUID NOT NULL,
  reason TEXT NOT NULL,
  acknowledged_at TIMESTAMPTZ,
  pip_id UUID REFERENCES public.pip_records(id),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Weekly review records
CREATE TABLE public.weekly_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start DATE NOT NULL,
  review_date DATE NOT NULL,
  total_revenue NUMERIC(14, 2),
  india_revenue NUMERIC(14, 2),
  global_revenue NUMERIC(14, 2),
  founder_notes TEXT,
  decisions TEXT,
  status TEXT DEFAULT 'pending', -- pending, completed
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Weekly action items
CREATE TABLE public.weekly_action_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID REFERENCES public.weekly_reviews(id) ON DELETE CASCADE,
  action_text TEXT NOT NULL,
  owner_id UUID REFERENCES public.profiles(id),
  due_date DATE,
  status TEXT DEFAULT 'pending', -- pending, in_progress, completed
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Service performance tracking
CREATE TABLE public.service_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID REFERENCES public.services(id) NOT NULL,
  pod public.business_pod NOT NULL,
  owner_id UUID REFERENCES public.profiles(id),
  month DATE NOT NULL,
  target_revenue NUMERIC(14, 2),
  actual_revenue NUMERIC(14, 2),
  status_tag public.service_status_tag,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Simple pipeline for forecasting
CREATE TABLE public.founder_pipeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_source TEXT,
  deal_value NUMERIC(14, 2),
  stage TEXT NOT NULL, -- prospect, qualified, proposal, negotiation, closed
  expected_close_date DATE,
  owner_id UUID REFERENCES public.profiles(id),
  probability INTEGER, -- 0-100
  pod public.business_pod,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE public.performance_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.target_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pip_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_warnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_action_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.founder_pipeline ENABLE ROW LEVEL SECURITY;

-- RLS Policies for performance_targets (Admin full access, users can view their own)
CREATE POLICY "Admin full access to targets" ON public.performance_targets
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view own targets" ON public.performance_targets
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- RLS for target_audit_log (Admin only)
CREATE POLICY "Admin only audit log" ON public.target_audit_log
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS for weekly_performance (Admin full, users own data)
CREATE POLICY "Admin full weekly performance" ON public.weekly_performance
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view own weekly performance" ON public.weekly_performance
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- RLS for pip_records (Admin full, users own PIP)
CREATE POLICY "Admin full pip access" ON public.pip_records
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view own pip" ON public.pip_records
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- RLS for performance_warnings (Admin full, users own)
CREATE POLICY "Admin full warnings" ON public.performance_warnings
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view own warnings" ON public.performance_warnings
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- RLS for weekly_reviews (Admin only)
CREATE POLICY "Admin only weekly reviews" ON public.weekly_reviews
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS for weekly_action_items (Admin full, owners can view)
CREATE POLICY "Admin full action items" ON public.weekly_action_items
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Owners view action items" ON public.weekly_action_items
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid());

-- RLS for service_performance (Admin full, owners view)
CREATE POLICY "Admin full service perf" ON public.service_performance
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Owners view service perf" ON public.service_performance
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid());

-- RLS for founder_pipeline (Admin full, owners view)
CREATE POLICY "Admin full pipeline" ON public.founder_pipeline
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Owners view pipeline" ON public.founder_pipeline
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid());

-- Update triggers
CREATE TRIGGER update_performance_targets_updated_at
  BEFORE UPDATE ON public.performance_targets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_weekly_performance_updated_at
  BEFORE UPDATE ON public.weekly_performance
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_pip_records_updated_at
  BEFORE UPDATE ON public.pip_records
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_weekly_reviews_updated_at
  BEFORE UPDATE ON public.weekly_reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_weekly_action_items_updated_at
  BEFORE UPDATE ON public.weekly_action_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_service_performance_updated_at
  BEFORE UPDATE ON public.service_performance
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_founder_pipeline_updated_at
  BEFORE UPDATE ON public.founder_pipeline
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to auto-create audit log on target change
CREATE OR REPLACE FUNCTION public.log_target_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.target_value IS DISTINCT FROM NEW.target_value THEN
    INSERT INTO public.target_audit_log (target_id, changed_by, old_value, new_value)
    VALUES (NEW.id, auth.uid(), OLD.target_value, NEW.target_value);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER log_target_changes
  AFTER UPDATE ON public.performance_targets
  FOR EACH ROW EXECUTE FUNCTION public.log_target_change();

-- Function to calculate performance status
CREATE OR REPLACE FUNCTION public.calculate_performance_status(achievement NUMERIC)
RETURNS public.performance_status
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF achievement >= 90 THEN
    RETURN 'green';
  ELSIF achievement >= 70 THEN
    RETURN 'amber';
  ELSE
    RETURN 'red';
  END IF;
END;
$$;