-- Add new notification types for all modules
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'task_assigned';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'task_updated';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'task_overdue';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'task_comment';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'task_deadline';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'lead_assigned';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'deal_updated';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'purchase_approved';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'hr_update';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'invoice_update';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'reminder';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'general';

-- Add module_source and related_entity columns to notifications if not present
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='notifications' AND column_name='module_source') THEN
    ALTER TABLE public.notifications ADD COLUMN module_source text DEFAULT 'general';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='notifications' AND column_name='related_entity_type') THEN
    ALTER TABLE public.notifications ADD COLUMN related_entity_type text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='notifications' AND column_name='related_entity_id') THEN
    ALTER TABLE public.notifications ADD COLUMN related_entity_id uuid;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='notifications' AND column_name='priority') THEN
    ALTER TABLE public.notifications ADD COLUMN priority text DEFAULT 'normal';
  END IF;
END $$;

-- Function to create notification (reusable from triggers)
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_message text,
  p_module_source text DEFAULT 'general',
  p_related_entity_type text DEFAULT NULL,
  p_related_entity_id uuid DEFAULT NULL,
  p_tenant_id uuid DEFAULT NULL,
  p_priority text DEFAULT 'normal'
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, notification_type, title, message, module_source, related_entity_type, related_entity_id, tenant_id, priority)
  VALUES (p_user_id, p_type::notification_type, p_title, p_message, p_module_source, p_related_entity_type, p_related_entity_id, p_tenant_id, p_priority);
END;
$$;

-- Trigger: Task assignment notification
CREATE OR REPLACE FUNCTION public.notify_task_assigned()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_task_title text;
  v_assigner_name text;
BEGIN
  SELECT title INTO v_task_title FROM public.tasks WHERE id = NEW.task_id;
  SELECT full_name INTO v_assigner_name FROM public.profiles WHERE id = NEW.assigned_by;
  
  PERFORM create_notification(
    NEW.user_id,
    'task_assigned',
    'New Task Assigned',
    COALESCE(v_assigner_name, 'Someone') || ' assigned you: ' || COALESCE(v_task_title, 'Untitled Task'),
    'delivery',
    'task',
    NEW.task_id,
    NEW.tenant_id,
    'high'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_task_assigned ON public.task_assignments;
CREATE TRIGGER trg_notify_task_assigned
  AFTER INSERT ON public.task_assignments
  FOR EACH ROW EXECUTE FUNCTION public.notify_task_assigned();

-- Trigger: Task status update notification
CREATE OR REPLACE FUNCTION public.notify_task_status_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_assignee record;
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    FOR v_assignee IN
      SELECT user_id FROM public.task_assignments WHERE task_id = NEW.id
    LOOP
      PERFORM create_notification(
        v_assignee.user_id,
        'task_updated',
        'Task Status Updated',
        'Task "' || COALESCE(NEW.title, 'Untitled') || '" moved to ' || NEW.status,
        'delivery',
        'task',
        NEW.id,
        NEW.tenant_id
      );
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_task_status ON public.tasks;
CREATE TRIGGER trg_notify_task_status
  AFTER UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.notify_task_status_update();

-- Trigger: Lead assignment notification
CREATE OR REPLACE FUNCTION public.notify_lead_assigned()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_lead_name text;
  v_assigner_name text;
BEGIN
  SELECT name INTO v_lead_name FROM public.leads WHERE id = NEW.lead_id;
  SELECT full_name INTO v_assigner_name FROM public.profiles WHERE id = NEW.assigned_by;
  
  PERFORM create_notification(
    NEW.user_id,
    'lead_assigned',
    'Lead Assigned',
    COALESCE(v_assigner_name, 'Someone') || ' assigned lead: ' || COALESCE(v_lead_name, 'Unknown'),
    'sales',
    'lead',
    NEW.lead_id,
    NEW.tenant_id,
    'high'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_lead_assigned ON public.lead_assignments;
CREATE TRIGGER trg_notify_lead_assigned
  AFTER INSERT ON public.lead_assignments
  FOR EACH ROW EXECUTE FUNCTION public.notify_lead_assigned();

-- Trigger: Deal/Closure status change notification
CREATE OR REPLACE FUNCTION public.notify_closure_status_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_assignee record;
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    FOR v_assignee IN
      SELECT user_id FROM public.closure_assignments WHERE closure_id = NEW.id
    LOOP
      PERFORM create_notification(
        v_assignee.user_id,
        'deal_updated',
        'Deal Status Updated',
        'Deal updated to ' || NEW.status,
        'sales',
        'closure',
        NEW.id,
        NEW.tenant_id
      );
    END LOOP;
    IF NEW.created_by IS NOT NULL THEN
      PERFORM create_notification(
        NEW.created_by,
        'deal_updated',
        'Deal Status Updated',
        'Your deal moved to ' || NEW.status,
        'sales',
        'closure',
        NEW.id,
        NEW.tenant_id
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_closure_status ON public.closures;
CREATE TRIGGER trg_notify_closure_status
  AFTER UPDATE ON public.closures
  FOR EACH ROW EXECUTE FUNCTION public.notify_closure_status_change();

-- Trigger: Purchase request status notification
CREATE OR REPLACE FUNCTION public.notify_purchase_request_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    IF NEW.requested_by IS NOT NULL THEN
      PERFORM create_notification(
        NEW.requested_by,
        'purchase_approved',
        'Purchase Request ' || NEW.status,
        'Your purchase request "' || COALESCE(NEW.title, '') || '" is now ' || NEW.status,
        'purchase',
        'purchase_request',
        NEW.id,
        NEW.tenant_id
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_purchase_request ON public.purchase_requests;
CREATE TRIGGER trg_notify_purchase_request
  AFTER UPDATE ON public.purchase_requests
  FOR EACH ROW EXECUTE FUNCTION public.notify_purchase_request_update();

-- Trigger: Purchase task assignment notification
CREATE OR REPLACE FUNCTION public.notify_purchase_task_assigned()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_task_title text;
BEGIN
  SELECT title INTO v_task_title FROM public.purchase_activities WHERE id = NEW.purchase_activity_id;
  
  PERFORM create_notification(
    NEW.user_id,
    'task_assigned',
    'Purchase Task Assigned',
    'You have been assigned: ' || COALESCE(v_task_title, 'Purchase Task'),
    'purchase',
    'purchase_activity',
    NEW.purchase_activity_id,
    NEW.tenant_id,
    'high'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_purchase_task_assigned ON public.purchase_task_assignments;
CREATE TRIGGER trg_notify_purchase_task_assigned
  AFTER INSERT ON public.purchase_task_assignments
  FOR EACH ROW EXECUTE FUNCTION public.notify_purchase_task_assigned();

-- Trigger: HR activity assignment notification
CREATE OR REPLACE FUNCTION public.notify_hr_activity_assigned()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_title text;
BEGIN
  SELECT title INTO v_title FROM public.hr_activities WHERE id = NEW.hr_activity_id;
  
  PERFORM create_notification(
    NEW.user_id,
    'task_assigned',
    'HR Task Assigned',
    'You have been assigned: ' || COALESCE(v_title, 'HR Task'),
    'hr',
    'hr_activity',
    NEW.hr_activity_id,
    NEW.tenant_id,
    'high'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_hr_activity_assigned ON public.hr_activity_assignments;
CREATE TRIGGER trg_notify_hr_activity_assigned
  AFTER INSERT ON public.hr_activity_assignments
  FOR EACH ROW EXECUTE FUNCTION public.notify_hr_activity_assigned();