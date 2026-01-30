-- Add delivery assignment fields to delivery_sla table
ALTER TABLE public.delivery_sla 
ADD COLUMN IF NOT EXISTS delivery_start_date DATE,
ADD COLUMN IF NOT EXISTS expected_delivery_date DATE,
ADD COLUMN IF NOT EXISTS delivery_notes TEXT,
ADD COLUMN IF NOT EXISTS delivery_status TEXT DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'in_progress', 'completed', 'on_hold'));

-- Add assigned_by field to track who assigned the delivery
ALTER TABLE public.delivery_sla
ADD COLUMN IF NOT EXISTS assigned_by UUID REFERENCES public.profiles(id);

-- Create audit log table for delivery assignments
CREATE TABLE IF NOT EXISTS public.delivery_assignment_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_sla_id UUID REFERENCES public.delivery_sla(id) ON DELETE CASCADE,
  action TEXT NOT NULL, -- 'assigned', 'reassigned', 'status_updated', 'notes_updated'
  old_value JSONB,
  new_value JSONB,
  performed_by UUID REFERENCES public.profiles(id),
  performed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  tenant_id UUID
);

-- Enable RLS on delivery_assignment_logs
ALTER TABLE public.delivery_assignment_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies for delivery_assignment_logs
CREATE POLICY "Users can view assignment logs within tenant"
ON public.delivery_assignment_logs FOR SELECT
TO authenticated
USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can insert assignment logs"
ON public.delivery_assignment_logs FOR INSERT
TO authenticated
WITH CHECK (public.has_tenant_access(auth.uid(), tenant_id));

-- Update delivery_sla RLS to allow delivery users to see only their assigned items
DROP POLICY IF EXISTS "Users can view delivery_sla within tenant" ON public.delivery_sla;
CREATE POLICY "Users can view delivery_sla based on role"
ON public.delivery_sla FOR SELECT
TO authenticated
USING (
  public.has_tenant_access(auth.uid(), tenant_id)
  AND (
    -- Admins and branch managers can see all
    public.has_role(auth.uid(), 'admin') OR
    public.has_role(auth.uid(), 'branch_manager') OR
    -- Sales can see their own deals' SLAs
    public.has_role(auth.uid(), 'sales_executive') OR
    -- Delivery can only see assigned to them
    (public.has_role(auth.uid(), 'delivery') AND assigned_delivery_user_id = auth.uid())
  )
);

-- Delivery users can update only their assigned items (non-financial fields)
DROP POLICY IF EXISTS "Users can update delivery_sla within tenant" ON public.delivery_sla;
CREATE POLICY "Delivery users can update assigned items"
ON public.delivery_sla FOR UPDATE
TO authenticated
USING (
  public.has_tenant_access(auth.uid(), tenant_id)
  AND (
    public.has_role(auth.uid(), 'admin') OR
    public.has_role(auth.uid(), 'branch_manager') OR
    public.has_role(auth.uid(), 'sales_executive') OR
    (public.has_role(auth.uid(), 'delivery') AND assigned_delivery_user_id = auth.uid())
  )
)
WITH CHECK (
  public.has_tenant_access(auth.uid(), tenant_id)
);

-- Function to log delivery assignment changes
CREATE OR REPLACE FUNCTION public.log_delivery_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Log assignment changes
  IF OLD.assigned_delivery_user_id IS DISTINCT FROM NEW.assigned_delivery_user_id THEN
    INSERT INTO public.delivery_assignment_logs (delivery_sla_id, action, old_value, new_value, performed_by, tenant_id)
    VALUES (
      NEW.id,
      CASE WHEN OLD.assigned_delivery_user_id IS NULL THEN 'assigned' ELSE 'reassigned' END,
      jsonb_build_object('assigned_delivery_user_id', OLD.assigned_delivery_user_id),
      jsonb_build_object('assigned_delivery_user_id', NEW.assigned_delivery_user_id, 'assigned_by', NEW.assigned_by),
      auth.uid(),
      NEW.tenant_id
    );
  END IF;

  -- Log status updates
  IF OLD.delivery_status IS DISTINCT FROM NEW.delivery_status THEN
    INSERT INTO public.delivery_assignment_logs (delivery_sla_id, action, old_value, new_value, performed_by, tenant_id)
    VALUES (
      NEW.id,
      'status_updated',
      jsonb_build_object('delivery_status', OLD.delivery_status),
      jsonb_build_object('delivery_status', NEW.delivery_status),
      auth.uid(),
      NEW.tenant_id
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for logging delivery assignments
DROP TRIGGER IF EXISTS trigger_log_delivery_assignment ON public.delivery_sla;
CREATE TRIGGER trigger_log_delivery_assignment
  AFTER UPDATE ON public.delivery_sla
  FOR EACH ROW
  EXECUTE FUNCTION public.log_delivery_assignment();