
-- ============================================================
-- 1. project_access_control table
-- ============================================================
CREATE TYPE public.project_access_level AS ENUM ('view', 'edit', 'manage');

CREATE TABLE public.project_access_control (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  access_level public.project_access_level NOT NULL DEFAULT 'view',
  granted_by UUID,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(project_id, user_id)
);

ALTER TABLE public.project_access_control ENABLE ROW LEVEL SECURITY;

-- Helper function to check project access
CREATE OR REPLACE FUNCTION public.has_project_access(_user_id UUID, _project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_access_control
    WHERE user_id = _user_id AND project_id = _project_id
  )
  OR EXISTS (
    SELECT 1 FROM public.project_assignments
    WHERE user_id = _user_id AND project_id = _project_id
  )
  OR EXISTS (
    SELECT 1 FROM public.projects
    WHERE id = _project_id AND project_manager_id = _user_id
  );
$$;

-- RLS for project_access_control
CREATE POLICY "pac_select" ON public.project_access_control
FOR SELECT USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'tenant_admin')
    OR has_role(auth.uid(), 'founder')
    OR user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id AND p.project_manager_id = auth.uid()
    )
  )
);

CREATE POLICY "pac_insert" ON public.project_access_control
FOR INSERT WITH CHECK (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'tenant_admin')
    OR has_role(auth.uid(), 'founder')
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id AND p.project_manager_id = auth.uid()
    )
  )
);

CREATE POLICY "pac_update" ON public.project_access_control
FOR UPDATE USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'tenant_admin')
    OR has_role(auth.uid(), 'founder')
  )
);

CREATE POLICY "pac_delete" ON public.project_access_control
FOR DELETE USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'tenant_admin')
    OR has_role(auth.uid(), 'founder')
  )
);

-- ============================================================
-- 2. delivery_access_logs audit table
-- ============================================================
CREATE TABLE public.delivery_access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL, -- 'access_granted', 'access_revoked', 'access_level_changed', 'delivery_assigned', 'delivery_reassigned'
  target_user_id UUID,
  performed_by UUID NOT NULL,
  old_values JSONB,
  new_values JSONB,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.delivery_access_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dal_select" ON public.delivery_access_logs
FOR SELECT USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'tenant_admin')
    OR has_role(auth.uid(), 'founder')
  )
);

CREATE POLICY "dal_insert" ON public.delivery_access_logs
FOR INSERT WITH CHECK (
  tenant_id = get_user_tenant_id(auth.uid())
);

-- ============================================================
-- 3. Harden projects SELECT RLS — assignment-based only
-- ============================================================
DROP POLICY IF EXISTS "projects_select_v3" ON public.projects;

CREATE POLICY "projects_select_v4" ON public.projects
FOR SELECT USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    -- Tenant Admin / Admin / Founder = full visibility within tenant
    has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'founder')
    OR has_role(auth.uid(), 'tenant_admin')
    -- Project manager
    OR project_manager_id = auth.uid()
    -- Explicitly assigned via project_assignments
    OR is_project_member(auth.uid(), id)
    -- Explicitly granted access via project_access_control
    OR has_project_access(auth.uid(), id)
    -- Branch manager can see branch projects
    OR (has_role(auth.uid(), 'branch_manager') AND branch_id IS NOT NULL AND branch_id = get_user_branch_id())
    -- Department manager (delivery_manager) can see dept projects
    OR (has_role(auth.uid(), 'delivery_manager') AND department_id IS NOT NULL AND department_id = get_user_department_id())
  )
);

-- Also update project UPDATE policy
DROP POLICY IF EXISTS "projects_update_v3" ON public.projects;

CREATE POLICY "projects_update_v4" ON public.projects
FOR UPDATE USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'founder')
    OR has_role(auth.uid(), 'tenant_admin')
    OR project_manager_id = auth.uid()
    OR (has_role(auth.uid(), 'branch_manager') AND branch_id IS NOT NULL AND branch_id = get_user_branch_id())
    OR (has_role(auth.uid(), 'delivery_manager') AND department_id IS NOT NULL AND department_id = get_user_department_id())
    -- Users with 'edit' or 'manage' access
    OR EXISTS (
      SELECT 1 FROM public.project_access_control pac
      WHERE pac.project_id = id AND pac.user_id = auth.uid()
      AND pac.access_level IN ('edit', 'manage')
    )
  )
) WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- ============================================================
-- 4. Harden tasks SELECT — require project access for project tasks
-- ============================================================
-- Remove old broad select policies
DROP POLICY IF EXISTS "Tenant isolated tasks SELECT" ON public.tasks;
DROP POLICY IF EXISTS "Users can view own tasks" ON public.tasks;
DROP POLICY IF EXISTS "tenant_select" ON public.tasks;

CREATE POLICY "tasks_select_v2" ON public.tasks
FOR SELECT USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    -- Admin/Tenant Admin full access
    has_role(auth.uid(), 'admin')
    OR has_role(auth.uid(), 'founder')
    OR has_role(auth.uid(), 'tenant_admin')
    -- Own tasks (non-project)
    OR (project_id IS NULL AND (owner_id = auth.uid() OR assigned_by = auth.uid()))
    -- Project tasks: only if user has project access
    OR (project_id IS NOT NULL AND (
      has_project_access(auth.uid(), project_id)
      OR owner_id = auth.uid()
    ))
  )
);

-- ============================================================
-- 5. Auto-create project trigger when delivery is assigned
-- ============================================================
CREATE OR REPLACE FUNCTION public.auto_create_project_on_delivery_assign()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_closure RECORD;
  v_project_id UUID;
  v_project_name TEXT;
  v_tenant_id UUID;
BEGIN
  -- Only fire when assigned_delivery_user_id is set for the first time
  IF (OLD.assigned_delivery_user_id IS NULL AND NEW.assigned_delivery_user_id IS NOT NULL) THEN
    
    -- Get closure details
    SELECT c.id, c.business_name, c.client_id, c.branch_id, c.tenant_id, c.lead_id
    INTO v_closure
    FROM public.closures c
    WHERE c.id = NEW.closure_id;
    
    IF v_closure IS NULL THEN
      RETURN NEW;
    END IF;
    
    v_tenant_id := v_closure.tenant_id;
    v_project_name := COALESCE(v_closure.business_name, 'Project') || ' - Delivery';
    
    -- Check if a project already exists for this deal
    SELECT id INTO v_project_id
    FROM public.projects
    WHERE deal_id = NEW.closure_id AND tenant_id = v_tenant_id
    LIMIT 1;
    
    -- Only create if no project exists
    IF v_project_id IS NULL THEN
      INSERT INTO public.projects (
        project_name, client_id, deal_id, 
        project_manager_id, status, tenant_id,
        branch_id, created_by, start_date
      ) VALUES (
        v_project_name,
        v_closure.client_id,
        NEW.closure_id,
        COALESCE(NEW.assigned_by, NEW.assigned_delivery_user_id),
        'active',
        v_tenant_id,
        v_closure.branch_id,
        COALESCE(NEW.assigned_by, NEW.assigned_delivery_user_id),
        CURRENT_DATE
      )
      RETURNING id INTO v_project_id;
      
      -- Auto-assign the delivery user
      INSERT INTO public.project_assignments (project_id, user_id, tenant_id, assigned_by)
      VALUES (v_project_id, NEW.assigned_delivery_user_id, v_tenant_id, NEW.assigned_by)
      ON CONFLICT DO NOTHING;
      
      -- Auto-assign the assigner (delivery manager)
      IF NEW.assigned_by IS NOT NULL AND NEW.assigned_by != NEW.assigned_delivery_user_id THEN
        INSERT INTO public.project_assignments (project_id, user_id, tenant_id, assigned_by)
        VALUES (v_project_id, NEW.assigned_by, v_tenant_id, NEW.assigned_by)
        ON CONFLICT DO NOTHING;
      END IF;
      
      -- Grant manage access to the assigner
      INSERT INTO public.project_access_control (tenant_id, project_id, user_id, access_level, granted_by)
      VALUES (v_tenant_id, v_project_id, COALESCE(NEW.assigned_by, NEW.assigned_delivery_user_id), 'manage', NEW.assigned_by)
      ON CONFLICT DO NOTHING;
      
      -- Grant edit access to the delivery user
      INSERT INTO public.project_access_control (tenant_id, project_id, user_id, access_level, granted_by)
      VALUES (v_tenant_id, v_project_id, NEW.assigned_delivery_user_id, 'edit', NEW.assigned_by)
      ON CONFLICT DO NOTHING;
      
      -- Audit log
      INSERT INTO public.delivery_access_logs (tenant_id, project_id, action_type, target_user_id, performed_by, new_values, details)
      VALUES (
        v_tenant_id, v_project_id, 'delivery_assigned', NEW.assigned_delivery_user_id,
        COALESCE(NEW.assigned_by, NEW.assigned_delivery_user_id),
        jsonb_build_object('delivery_user_id', NEW.assigned_delivery_user_id, 'closure_id', NEW.closure_id),
        'Project auto-created on delivery assignment'
      );
    ELSE
      -- Project exists, just add assignment
      INSERT INTO public.project_assignments (project_id, user_id, tenant_id, assigned_by)
      VALUES (v_project_id, NEW.assigned_delivery_user_id, v_tenant_id, NEW.assigned_by)
      ON CONFLICT DO NOTHING;
      
      INSERT INTO public.project_access_control (tenant_id, project_id, user_id, access_level, granted_by)
      VALUES (v_tenant_id, v_project_id, NEW.assigned_delivery_user_id, 'edit', NEW.assigned_by)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_auto_create_project_on_delivery
  AFTER UPDATE ON public.delivery_sla
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_create_project_on_delivery_assign();

-- Also trigger on INSERT (new SLA with delivery user already set)
CREATE TRIGGER trg_auto_create_project_on_delivery_insert
  AFTER INSERT ON public.delivery_sla
  FOR EACH ROW
  WHEN (NEW.assigned_delivery_user_id IS NOT NULL)
  EXECUTE FUNCTION public.auto_create_project_on_delivery_assign();

-- Indexes
CREATE INDEX idx_pac_project_user ON public.project_access_control(project_id, user_id);
CREATE INDEX idx_pac_tenant ON public.project_access_control(tenant_id);
CREATE INDEX idx_dal_project ON public.delivery_access_logs(project_id);
CREATE INDEX idx_dal_tenant ON public.delivery_access_logs(tenant_id);
