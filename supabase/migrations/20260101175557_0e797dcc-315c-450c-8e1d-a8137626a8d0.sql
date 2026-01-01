-- Commission Rules table (Admin configurable)
CREATE TABLE public.commission_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_name TEXT NOT NULL,
  service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
  commission_type TEXT NOT NULL DEFAULT 'percentage' CHECK (commission_type IN ('percentage', 'flat')),
  commission_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  fast_closure_bonus NUMERIC(10,2) DEFAULT 0,
  fast_closure_hours INTEGER DEFAULT 24,
  high_value_bonus NUMERIC(10,2) DEFAULT 0,
  high_value_threshold INTEGER DEFAULT 25000,
  sla_compliant_bonus NUMERIC(10,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Commission records per deal
CREATE TABLE public.commission_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  closure_id UUID REFERENCES public.closures(id) ON DELETE CASCADE NOT NULL,
  sales_executive_id UUID NOT NULL,
  base_commission NUMERIC(10,2) NOT NULL DEFAULT 0,
  fast_closure_bonus NUMERIC(10,2) DEFAULT 0,
  high_value_bonus NUMERIC(10,2) DEFAULT 0,
  sla_bonus NUMERIC(10,2) DEFAULT 0,
  total_commission NUMERIC(10,2) NOT NULL DEFAULT 0,
  month TEXT NOT NULL,
  is_approved BOOLEAN DEFAULT false,
  approved_by UUID,
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE(closure_id)
);

-- Client Feedback (CSAT/NPS)
CREATE TABLE public.client_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  closure_id UUID REFERENCES public.closures(id) ON DELETE CASCADE NOT NULL,
  csat_rating INTEGER CHECK (csat_rating >= 1 AND csat_rating <= 5),
  nps_score INTEGER CHECK (nps_score >= 0 AND nps_score <= 10),
  comment TEXT,
  feedback_token TEXT UNIQUE,
  submitted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE(closure_id)
);

-- SLA Risk Alerts
CREATE TABLE public.sla_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_sla_id UUID REFERENCES public.delivery_sla(id) ON DELETE CASCADE NOT NULL,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('time_warning', 'breach_risk', 'overload')),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  message TEXT NOT NULL,
  is_acknowledged BOOLEAN DEFAULT false,
  acknowledged_by UUID,
  acknowledged_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- AI Coaching suggestions cache
CREATE TABLE public.ai_coaching_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  suggestions JSONB NOT NULL DEFAULT '[]'::jsonb,
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (now() + interval '7 days') NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE(user_id)
);

-- AI Performance predictions cache
CREATE TABLE public.ai_performance_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  prediction_type TEXT NOT NULL CHECK (prediction_type IN ('sales', 'delivery')),
  predictions JSONB NOT NULL DEFAULT '{}'::jsonb,
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (now() + interval '1 day') NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE(user_id, prediction_type)
);

-- Enable RLS
ALTER TABLE public.commission_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sla_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_coaching_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_performance_predictions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admin can manage commission rules" ON public.commission_rules FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "All can view commission rules" ON public.commission_rules FOR SELECT USING (true);

CREATE POLICY "Admin can manage commission records" ON public.commission_records FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Users can view own commission records" ON public.commission_records FOR SELECT USING (sales_executive_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "System can manage feedback" ON public.client_feedback FOR ALL USING (true);

CREATE POLICY "Admin and delivery can manage alerts" ON public.sla_alerts FOR ALL USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'delivery'::app_role));
CREATE POLICY "System can insert alerts" ON public.sla_alerts FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can view own coaching" ON public.ai_coaching_suggestions FOR SELECT USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "System can manage coaching" ON public.ai_coaching_suggestions FOR ALL USING (true);

CREATE POLICY "Users can view own predictions" ON public.ai_performance_predictions FOR SELECT USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "System can manage predictions" ON public.ai_performance_predictions FOR ALL USING (true);

-- Triggers for updated_at
CREATE TRIGGER update_commission_rules_updated_at BEFORE UPDATE ON public.commission_rules FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_commission_records_updated_at BEFORE UPDATE ON public.commission_records FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_client_feedback_updated_at BEFORE UPDATE ON public.client_feedback FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_ai_coaching_updated_at BEFORE UPDATE ON public.ai_coaching_suggestions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_ai_predictions_updated_at BEFORE UPDATE ON public.ai_performance_predictions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default commission rule
INSERT INTO public.commission_rules (rule_name, commission_type, commission_value, fast_closure_bonus, fast_closure_hours, high_value_bonus, high_value_threshold, sla_compliant_bonus)
VALUES ('Default Commission', 'flat', 500, 100, 24, 200, 25000, 100);