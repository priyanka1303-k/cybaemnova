-- Add ITIL severity enum
CREATE TYPE public.itil_severity AS ENUM ('sev_1', 'sev_2', 'sev_3', 'sev_4');

-- Add RCA category enum
CREATE TYPE public.rca_category AS ENUM ('process', 'technology', 'people', 'external');

-- Add columns to service_work_items for severity
ALTER TABLE public.service_work_items
ADD COLUMN IF NOT EXISTS severity public.itil_severity DEFAULT 'sev_4',
ADD COLUMN IF NOT EXISTS severity_sla_hours INTEGER,
ADD COLUMN IF NOT EXISTS requires_rca BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS rca_completed BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS csat_sent BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS csat_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS last_escalation_level INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS next_escalation_at TIMESTAMP WITH TIME ZONE;

-- ITIL Escalation Matrix Configuration
CREATE TABLE public.itil_escalation_matrix (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  severity public.itil_severity NOT NULL,
  escalation_level INTEGER NOT NULL DEFAULT 1,
  escalate_after_minutes INTEGER NOT NULL,
  escalate_to_role TEXT NOT NULL,
  notify_via_email BOOLEAN DEFAULT true,
  notify_via_chat BOOLEAN DEFAULT true,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(tenant_id, severity, escalation_level)
);

-- Severity SLA Configuration
CREATE TABLE public.severity_sla_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  severity public.itil_severity NOT NULL,
  sla_hours INTEGER NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(tenant_id, severity)
);

-- Work Item Escalation History
CREATE TABLE public.work_item_escalations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  work_item_id UUID REFERENCES public.service_work_items(id) ON DELETE CASCADE,
  escalation_level INTEGER NOT NULL,
  escalated_to_role TEXT NOT NULL,
  escalated_to_user_id UUID,
  escalated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  acknowledged_at TIMESTAMP WITH TIME ZONE,
  acknowledged_by UUID,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Root Cause Analysis Records
CREATE TABLE public.work_item_rca (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  work_item_id UUID REFERENCES public.service_work_items(id) ON DELETE CASCADE UNIQUE,
  root_cause_category public.rca_category NOT NULL,
  root_cause_description TEXT NOT NULL,
  corrective_action TEXT NOT NULL,
  preventive_action TEXT,
  rca_owner_id UUID,
  target_completion_date DATE,
  completed_at TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Work Item Satisfaction (CSAT/NPS)
CREATE TABLE public.work_item_satisfaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  work_item_id UUID REFERENCES public.service_work_items(id) ON DELETE CASCADE UNIQUE,
  client_id UUID REFERENCES public.clients(id),
  csat_score INTEGER CHECK (csat_score >= 1 AND csat_score <= 5),
  nps_score INTEGER CHECK (nps_score >= 0 AND nps_score <= 10),
  feedback_comment TEXT,
  survey_token TEXT UNIQUE,
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  submitted_at TIMESTAMP WITH TIME ZONE,
  follow_up_created BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Renewal Blocks due to SLA/CSAT issues
CREATE TABLE public.renewal_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  client_id UUID REFERENCES public.clients(id) NOT NULL,
  service_id UUID REFERENCES public.services(id),
  block_reason TEXT NOT NULL CHECK (block_reason IN ('sla_breach', 'low_csat', 'repeated_critical_issues', 'manual')),
  block_details JSONB,
  is_active BOOLEAN DEFAULT true,
  requires_approval_from TEXT DEFAULT 'manager',
  approved_by UUID,
  approved_at TIMESTAMP WITH TIME ZONE,
  approval_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Severity Change Audit Log
CREATE TABLE public.severity_change_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  work_item_id UUID REFERENCES public.service_work_items(id) ON DELETE CASCADE,
  old_severity public.itil_severity,
  new_severity public.itil_severity NOT NULL,
  changed_by UUID,
  change_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.itil_escalation_matrix ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.severity_sla_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_item_escalations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_item_rca ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_item_satisfaction ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.renewal_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.severity_change_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Tenant isolation for escalation matrix" ON public.itil_escalation_matrix
  FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Tenant isolation for severity sla config" ON public.severity_sla_config
  FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Tenant isolation for work item escalations" ON public.work_item_escalations
  FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Tenant isolation for work item rca" ON public.work_item_rca
  FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Tenant isolation for work item satisfaction" ON public.work_item_satisfaction
  FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Tenant isolation for renewal blocks" ON public.renewal_blocks
  FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Tenant isolation for severity change log" ON public.severity_change_log
  FOR ALL USING (public.has_tenant_access(auth.uid(), tenant_id));

-- Insert default escalation matrix
INSERT INTO public.itil_escalation_matrix (tenant_id, severity, escalation_level, escalate_after_minutes, escalate_to_role) VALUES
('00000000-0000-0000-0000-000000000001', 'sev_1', 1, 15, 'manager'),
('00000000-0000-0000-0000-000000000001', 'sev_1', 2, 30, 'founder'),
('00000000-0000-0000-0000-000000000001', 'sev_2', 1, 60, 'manager'),
('00000000-0000-0000-0000-000000000001', 'sev_3', 1, 240, 'team_lead'),
('00000000-0000-0000-0000-000000000001', 'sev_4', 1, 480, 'team_lead');

-- Insert default severity SLA config
INSERT INTO public.severity_sla_config (tenant_id, severity, sla_hours, description) VALUES
('00000000-0000-0000-0000-000000000001', 'sev_1', 2, 'Critical - Business down, security breach'),
('00000000-0000-0000-0000-000000000001', 'sev_2', 8, 'High - Major functionality impacted'),
('00000000-0000-0000-0000-000000000001', 'sev_3', 24, 'Medium - Partial impact with workaround'),
('00000000-0000-0000-0000-000000000001', 'sev_4', 72, 'Low - Minor issue or request');

-- Function to auto-set SLA based on severity
CREATE OR REPLACE FUNCTION public.set_severity_sla()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sla_hours INTEGER;
BEGIN
  -- Get SLA hours for severity
  SELECT sla_hours INTO v_sla_hours
  FROM public.severity_sla_config
  WHERE tenant_id = NEW.tenant_id AND severity = NEW.severity AND is_active = true;
  
  IF v_sla_hours IS NOT NULL THEN
    NEW.severity_sla_hours := v_sla_hours;
    NEW.sla_hours := v_sla_hours;
    NEW.sla_deadline := NEW.created_at + (v_sla_hours || ' hours')::INTERVAL;
  END IF;
  
  -- Set requires_rca for sev_1 and sev_2
  IF NEW.severity IN ('sev_1', 'sev_2') THEN
    NEW.requires_rca := true;
  END IF;
  
  -- Calculate next escalation time
  SELECT NEW.created_at + (escalate_after_minutes || ' minutes')::INTERVAL
  INTO NEW.next_escalation_at
  FROM public.itil_escalation_matrix
  WHERE tenant_id = NEW.tenant_id 
    AND severity = NEW.severity 
    AND escalation_level = 1 
    AND is_active = true;
  
  RETURN NEW;
END;
$$;

-- Trigger for auto-setting SLA on severity
DROP TRIGGER IF EXISTS trigger_set_severity_sla ON public.service_work_items;
CREATE TRIGGER trigger_set_severity_sla
BEFORE INSERT ON public.service_work_items
FOR EACH ROW EXECUTE FUNCTION public.set_severity_sla();

-- Function to log severity changes
CREATE OR REPLACE FUNCTION public.log_severity_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.severity IS DISTINCT FROM NEW.severity THEN
    INSERT INTO public.severity_change_log (tenant_id, work_item_id, old_severity, new_severity, changed_by)
    VALUES (NEW.tenant_id, NEW.id, OLD.severity, NEW.severity, auth.uid());
    
    -- Update SLA deadline based on new severity
    SELECT sla_hours INTO NEW.severity_sla_hours
    FROM public.severity_sla_config
    WHERE tenant_id = NEW.tenant_id AND severity = NEW.severity AND is_active = true;
    
    IF NEW.severity_sla_hours IS NOT NULL THEN
      NEW.sla_hours := NEW.severity_sla_hours;
      NEW.sla_deadline := NEW.created_at + (NEW.severity_sla_hours || ' hours')::INTERVAL;
    END IF;
    
    -- Set requires_rca for sev_1 and sev_2
    NEW.requires_rca := NEW.severity IN ('sev_1', 'sev_2');
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_log_severity_change ON public.service_work_items;
CREATE TRIGGER trigger_log_severity_change
BEFORE UPDATE ON public.service_work_items
FOR EACH ROW EXECUTE FUNCTION public.log_severity_change();

-- Function to trigger CSAT on completion
CREATE OR REPLACE FUNCTION public.trigger_csat_on_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status != 'completed' AND NEW.status = 'completed' THEN
    -- Check if RCA is required but not completed
    IF NEW.requires_rca AND NOT COALESCE(NEW.rca_completed, false) THEN
      RAISE EXCEPTION 'RCA must be completed before closing Severity 1/2 issues';
    END IF;
    
    -- Trigger CSAT for support issues and client requests
    IF NEW.work_item_type IN ('support_issue', 'client_request') AND NOT COALESCE(NEW.csat_sent, false) THEN
      INSERT INTO public.work_item_satisfaction (
        tenant_id, work_item_id, client_id, survey_token
      )
      SELECT 
        NEW.tenant_id, 
        NEW.id, 
        NEW.linked_client_id,
        encode(gen_random_bytes(32), 'hex')
      WHERE NEW.linked_client_id IS NOT NULL;
      
      NEW.csat_sent := true;
      NEW.csat_sent_at := now();
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_csat_on_completion ON public.service_work_items;
CREATE TRIGGER trigger_csat_on_completion
BEFORE UPDATE ON public.service_work_items
FOR EACH ROW EXECUTE FUNCTION public.trigger_csat_on_completion();

-- Function to check and create renewal blocks
CREATE OR REPLACE FUNCTION public.check_renewal_blocks(p_client_id UUID, p_tenant_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sla_breach_count INTEGER;
  v_avg_csat NUMERIC;
  v_critical_issue_count INTEGER;
  v_blocks JSONB := '[]'::JSONB;
BEGIN
  -- Count SLA breaches in last 90 days
  SELECT COUNT(*) INTO v_sla_breach_count
  FROM public.service_work_items
  WHERE linked_client_id = p_client_id
    AND tenant_id = p_tenant_id
    AND sla_breached = true
    AND created_at > now() - INTERVAL '90 days';
  
  -- Calculate average CSAT
  SELECT AVG(csat_score) INTO v_avg_csat
  FROM public.work_item_satisfaction
  WHERE client_id = p_client_id
    AND tenant_id = p_tenant_id
    AND csat_score IS NOT NULL
    AND created_at > now() - INTERVAL '90 days';
  
  -- Count critical issues in last 90 days
  SELECT COUNT(*) INTO v_critical_issue_count
  FROM public.service_work_items
  WHERE linked_client_id = p_client_id
    AND tenant_id = p_tenant_id
    AND severity = 'sev_1'
    AND created_at > now() - INTERVAL '90 days';
  
  -- Check thresholds and create blocks
  IF v_sla_breach_count >= 3 THEN
    INSERT INTO public.renewal_blocks (tenant_id, client_id, block_reason, block_details)
    VALUES (p_tenant_id, p_client_id, 'sla_breach', jsonb_build_object('breach_count', v_sla_breach_count))
    ON CONFLICT DO NOTHING;
    v_blocks := v_blocks || jsonb_build_object('reason', 'sla_breach', 'count', v_sla_breach_count);
  END IF;
  
  IF v_avg_csat IS NOT NULL AND v_avg_csat < 3 THEN
    INSERT INTO public.renewal_blocks (tenant_id, client_id, block_reason, block_details)
    VALUES (p_tenant_id, p_client_id, 'low_csat', jsonb_build_object('avg_csat', v_avg_csat))
    ON CONFLICT DO NOTHING;
    v_blocks := v_blocks || jsonb_build_object('reason', 'low_csat', 'avg', v_avg_csat);
  END IF;
  
  IF v_critical_issue_count >= 2 THEN
    INSERT INTO public.renewal_blocks (tenant_id, client_id, block_reason, block_details)
    VALUES (p_tenant_id, p_client_id, 'repeated_critical_issues', jsonb_build_object('count', v_critical_issue_count))
    ON CONFLICT DO NOTHING;
    v_blocks := v_blocks || jsonb_build_object('reason', 'repeated_critical_issues', 'count', v_critical_issue_count);
  END IF;
  
  RETURN jsonb_build_object(
    'sla_breach_count', v_sla_breach_count,
    'avg_csat', v_avg_csat,
    'critical_issue_count', v_critical_issue_count,
    'blocks', v_blocks
  );
END;
$$;

-- Function to process escalations
CREATE OR REPLACE FUNCTION public.process_work_item_escalation(p_work_item_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_work_item RECORD;
  v_next_level INTEGER;
  v_escalation RECORD;
  v_result JSONB;
BEGIN
  SELECT * INTO v_work_item FROM public.service_work_items WHERE id = p_work_item_id;
  
  IF NOT FOUND OR v_work_item.status IN ('completed', 'cancelled') THEN
    RETURN jsonb_build_object('escalated', false, 'reason', 'Work item not eligible');
  END IF;
  
  v_next_level := COALESCE(v_work_item.last_escalation_level, 0) + 1;
  
  SELECT * INTO v_escalation
  FROM public.itil_escalation_matrix
  WHERE tenant_id = v_work_item.tenant_id
    AND severity = v_work_item.severity
    AND escalation_level = v_next_level
    AND is_active = true;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('escalated', false, 'reason', 'No further escalation levels');
  END IF;
  
  -- Record escalation
  INSERT INTO public.work_item_escalations (
    tenant_id, work_item_id, escalation_level, escalated_to_role
  ) VALUES (
    v_work_item.tenant_id, p_work_item_id, v_next_level, v_escalation.escalate_to_role
  );
  
  -- Update work item
  UPDATE public.service_work_items
  SET 
    is_escalated = true,
    escalated_at = now(),
    last_escalation_level = v_next_level,
    status = 'escalated',
    next_escalation_at = now() + (v_escalation.escalate_after_minutes || ' minutes')::INTERVAL,
    updated_at = now()
  WHERE id = p_work_item_id;
  
  RETURN jsonb_build_object(
    'escalated', true,
    'level', v_next_level,
    'role', v_escalation.escalate_to_role,
    'notify_email', v_escalation.notify_via_email,
    'notify_chat', v_escalation.notify_via_chat
  );
END;
$$;