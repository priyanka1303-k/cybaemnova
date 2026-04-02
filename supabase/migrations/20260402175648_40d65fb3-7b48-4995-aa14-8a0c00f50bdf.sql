
-- 1. Lead Stage Transition History Table
CREATE TABLE public.lead_stage_transitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  marketing_lead_id UUID REFERENCES public.marketing_leads(id) ON DELETE CASCADE,
  sales_lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE,
  from_stage TEXT,
  to_stage TEXT NOT NULL,
  transitioned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  transitioned_by UUID REFERENCES auth.users(id),
  trigger_type TEXT NOT NULL DEFAULT 'manual', -- manual, auto_score, auto_rule
  metadata JSONB DEFAULT '{}'::jsonb
);

ALTER TABLE public.lead_stage_transitions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for stage transitions"
  ON public.lead_stage_transitions FOR ALL
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE INDEX idx_stage_transitions_tenant ON public.lead_stage_transitions(tenant_id);
CREATE INDEX idx_stage_transitions_marketing_lead ON public.lead_stage_transitions(marketing_lead_id);
CREATE INDEX idx_stage_transitions_sales_lead ON public.lead_stage_transitions(sales_lead_id);
CREATE INDEX idx_stage_transitions_to_stage ON public.lead_stage_transitions(to_stage);

-- 2. Auto-qualification config table
CREATE TABLE public.lead_qualification_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  rule_name TEXT NOT NULL,
  rule_type TEXT NOT NULL DEFAULT 'score_threshold', -- score_threshold, event_based
  from_stage TEXT NOT NULL DEFAULT 'engaged',
  to_stage TEXT NOT NULL DEFAULT 'mql',
  score_threshold INTEGER DEFAULT 60,
  auto_assign_to UUID REFERENCES auth.users(id),
  auto_assign_strategy TEXT DEFAULT 'round_robin', -- round_robin, specific_user, least_loaded
  notify_on_trigger BOOLEAN DEFAULT true,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.lead_qualification_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for qualification rules"
  ON public.lead_qualification_rules FOR ALL
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- 3. Add stage timestamp columns to marketing_leads
ALTER TABLE public.marketing_leads 
  ADD COLUMN IF NOT EXISTS mql_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sql_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS engaged_at TIMESTAMPTZ;

-- 4. Trigger function to log stage transitions on marketing_leads status change
CREATE OR REPLACE FUNCTION public.fn_log_marketing_lead_stage_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.lead_stage_transitions (
      tenant_id, marketing_lead_id, from_stage, to_stage, transitioned_by, trigger_type
    ) VALUES (
      NEW.tenant_id, NEW.id, OLD.status, NEW.status, auth.uid(), 
      CASE WHEN current_setting('app.trigger_type', true) = 'auto' THEN 'auto_score' ELSE 'manual' END
    );
    
    -- Update stage timestamps
    IF NEW.status = 'engaged' AND OLD.status = 'new' THEN
      NEW.engaged_at = now();
    ELSIF NEW.status = 'mql' THEN
      NEW.mql_at = now();
    ELSIF NEW.status = 'sql' THEN
      NEW.sql_at = now();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_marketing_lead_stage_transition
  BEFORE UPDATE ON public.marketing_leads
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_log_marketing_lead_stage_transition();
