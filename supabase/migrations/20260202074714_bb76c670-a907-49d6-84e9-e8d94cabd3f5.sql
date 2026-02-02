
-- Create work item type enum
CREATE TYPE public.work_item_type AS ENUM ('support_issue', 'delivery_task', 'sla_milestone', 'client_request', 'internal_followup');

-- Create work item status enum
CREATE TYPE public.work_item_status AS ENUM ('open', 'in_progress', 'waiting', 'escalated', 'completed', 'cancelled');

-- Create work item priority enum
CREATE TYPE public.work_item_priority AS ENUM ('low', 'medium', 'high', 'critical');

-- Create SLA risk level enum  
CREATE TYPE public.sla_risk_level AS ENUM ('on_track', 'at_risk', 'breached');

-- Create the unified service_work_items table
CREATE TABLE public.service_work_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_item_number TEXT NOT NULL,
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  
  -- Type classification
  work_item_type work_item_type NOT NULL DEFAULT 'support_issue',
  
  -- Core info
  title TEXT NOT NULL,
  description TEXT,
  
  -- Linked entities (flexible)
  linked_client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  linked_deal_id UUID REFERENCES public.closures(id) ON DELETE SET NULL,
  linked_delivery_id UUID REFERENCES public.delivery_sla(id) ON DELETE SET NULL,
  linked_entity_type TEXT,
  linked_entity_id UUID,
  
  -- Service type
  service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
  
  -- Priority and status
  priority work_item_priority NOT NULL DEFAULT 'medium',
  status work_item_status NOT NULL DEFAULT 'open',
  
  -- SLA tracking
  sla_hours INTEGER DEFAULT 24,
  sla_deadline TIMESTAMPTZ,
  sla_risk sla_risk_level DEFAULT 'on_track',
  sla_breached BOOLEAN DEFAULT false,
  
  -- Assignment
  assigned_to UUID,
  assigned_team TEXT,
  assigned_by UUID,
  assigned_at TIMESTAMPTZ,
  
  -- Resolution
  resolved_at TIMESTAMPTZ,
  resolved_by UUID,
  resolution_notes TEXT,
  
  -- Source tracking
  source_type TEXT, -- 'manual', 'auto_delivery', 'auto_call', 'client_portal', 'migrated_ticket', 'migrated_task'
  source_id UUID,
  
  -- Metadata
  is_escalated BOOLEAN DEFAULT false,
  escalated_at TIMESTAMPTZ,
  escalated_by UUID,
  escalation_reason TEXT,
  
  -- Audit
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  UNIQUE(work_item_number, tenant_id)
);

-- Enable RLS
ALTER TABLE public.service_work_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view work items in their tenant" ON public.service_work_items
  FOR SELECT USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can create work items" ON public.service_work_items
  FOR INSERT WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can update work items in their tenant" ON public.service_work_items
  FOR UPDATE USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

-- Create work item comments table
CREATE TABLE public.work_item_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_item_id UUID REFERENCES public.service_work_items(id) ON DELETE CASCADE NOT NULL,
  author_id UUID NOT NULL,
  content TEXT NOT NULL,
  is_internal BOOLEAN DEFAULT false,
  attachments JSONB DEFAULT '[]',
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.work_item_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view comments in their tenant" ON public.work_item_comments
  FOR SELECT USING (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Users can create comments" ON public.work_item_comments
  FOR INSERT WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  );

-- Create work item number generator function
CREATE OR REPLACE FUNCTION public.generate_work_item_number()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INT;
  v_prefix TEXT;
BEGIN
  -- Get prefix based on type
  v_prefix := CASE NEW.work_item_type
    WHEN 'support_issue' THEN 'SUP'
    WHEN 'delivery_task' THEN 'DEL'
    WHEN 'sla_milestone' THEN 'SLA'
    WHEN 'client_request' THEN 'REQ'
    WHEN 'internal_followup' THEN 'FOL'
    ELSE 'WRK'
  END;
  
  SELECT COUNT(*) + 1 INTO v_count FROM public.service_work_items WHERE tenant_id = NEW.tenant_id;
  NEW.work_item_number := v_prefix || '-' || LPAD(v_count::TEXT, 6, '0');
  
  -- Auto-calculate SLA deadline
  IF NEW.sla_deadline IS NULL AND NEW.sla_hours IS NOT NULL THEN
    NEW.sla_deadline := NEW.created_at + (NEW.sla_hours || ' hours')::INTERVAL;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_generate_work_item_number
  BEFORE INSERT ON public.service_work_items
  FOR EACH ROW EXECUTE FUNCTION public.generate_work_item_number();

-- Create SLA risk calculation function
CREATE OR REPLACE FUNCTION public.calculate_work_item_sla_risk()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_time_remaining INTERVAL;
  v_total_time INTERVAL;
  v_percent_remaining NUMERIC;
BEGIN
  -- Only calculate for non-completed items
  IF NEW.status NOT IN ('completed', 'cancelled') AND NEW.sla_deadline IS NOT NULL THEN
    v_time_remaining := NEW.sla_deadline - now();
    v_total_time := NEW.sla_deadline - NEW.created_at;
    
    IF v_time_remaining <= INTERVAL '0 seconds' THEN
      NEW.sla_risk := 'breached';
      NEW.sla_breached := true;
    ELSIF v_total_time > INTERVAL '0 seconds' THEN
      v_percent_remaining := EXTRACT(EPOCH FROM v_time_remaining) / EXTRACT(EPOCH FROM v_total_time) * 100;
      IF v_percent_remaining <= 25 THEN
        NEW.sla_risk := 'at_risk';
      ELSE
        NEW.sla_risk := 'on_track';
      END IF;
    END IF;
  END IF;
  
  -- Set resolved timestamp
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    NEW.resolved_at := now();
    NEW.resolved_by := auth.uid();
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_calculate_work_item_sla
  BEFORE UPDATE ON public.service_work_items
  FOR EACH ROW EXECUTE FUNCTION public.calculate_work_item_sla_risk();

-- Create function to migrate existing support tickets
CREATE OR REPLACE FUNCTION public.migrate_support_tickets_to_work_items()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.service_work_items (
    work_item_number, tenant_id, work_item_type, title, description,
    linked_client_id, linked_deal_id, service_id, priority, status,
    sla_hours, sla_deadline, sla_breached, assigned_to, resolved_at,
    resolved_by, resolution_notes, source_type, source_id, created_by, created_at
  )
  SELECT 
    ticket_number, tenant_id, 'support_issue'::work_item_type, subject, description,
    client_id, closure_id, service_id, 
    CASE priority 
      WHEN 'low' THEN 'low'::work_item_priority
      WHEN 'medium' THEN 'medium'::work_item_priority
      WHEN 'high' THEN 'high'::work_item_priority
      WHEN 'critical' THEN 'critical'::work_item_priority
      ELSE 'medium'::work_item_priority
    END,
    CASE status 
      WHEN 'open' THEN 'open'::work_item_status
      WHEN 'in_progress' THEN 'in_progress'::work_item_status
      WHEN 'waiting_customer' THEN 'waiting'::work_item_status
      WHEN 'resolved' THEN 'completed'::work_item_status
      WHEN 'closed' THEN 'completed'::work_item_status
      ELSE 'open'::work_item_status
    END,
    sla_hours, sla_deadline, sla_breached, assigned_to, resolved_at,
    resolved_by, resolution_notes, 'migrated_ticket', id, raised_by, created_at
  FROM public.support_tickets
  ON CONFLICT (work_item_number, tenant_id) DO NOTHING;
END;
$$;

-- Create function to migrate existing tasks
CREATE OR REPLACE FUNCTION public.migrate_tasks_to_work_items()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.service_work_items (
    work_item_number, tenant_id, work_item_type, title, description,
    linked_entity_type, linked_entity_id, priority, status,
    sla_deadline, assigned_to, resolved_at, source_type, source_id,
    created_by, created_at
  )
  SELECT 
    'TSK-' || LPAD(ROW_NUMBER() OVER()::TEXT, 6, '0'),
    tenant_id,
    CASE linked_entity_type
      WHEN 'delivery' THEN 'delivery_task'::work_item_type
      ELSE 'internal_followup'::work_item_type
    END,
    title, description,
    linked_entity_type, linked_entity_id,
    CASE priority 
      WHEN 'low' THEN 'low'::work_item_priority
      WHEN 'medium' THEN 'medium'::work_item_priority
      WHEN 'high' THEN 'high'::work_item_priority
      WHEN 'urgent' THEN 'critical'::work_item_priority
      ELSE 'medium'::work_item_priority
    END,
    CASE status 
      WHEN 'open' THEN 'open'::work_item_status
      WHEN 'in_progress' THEN 'in_progress'::work_item_status
      WHEN 'done' THEN 'completed'::work_item_status
      WHEN 'overdue' THEN 'open'::work_item_status
      WHEN 'cancelled' THEN 'cancelled'::work_item_status
      ELSE 'open'::work_item_status
    END,
    due_date, owner_id, completed_at, 'migrated_task', id,
    assigned_by, created_at
  FROM public.tasks
  ON CONFLICT (work_item_number, tenant_id) DO NOTHING;
END;
$$;

-- Create indexes for performance
CREATE INDEX idx_work_items_tenant ON public.service_work_items(tenant_id);
CREATE INDEX idx_work_items_type ON public.service_work_items(work_item_type);
CREATE INDEX idx_work_items_status ON public.service_work_items(status);
CREATE INDEX idx_work_items_sla_risk ON public.service_work_items(sla_risk);
CREATE INDEX idx_work_items_assigned ON public.service_work_items(assigned_to);
CREATE INDEX idx_work_items_client ON public.service_work_items(linked_client_id);
CREATE INDEX idx_work_items_delivery ON public.service_work_items(linked_delivery_id);
CREATE INDEX idx_work_item_comments_item ON public.work_item_comments(work_item_id);

-- Enable realtime for work items
ALTER PUBLICATION supabase_realtime ADD TABLE public.service_work_items;
