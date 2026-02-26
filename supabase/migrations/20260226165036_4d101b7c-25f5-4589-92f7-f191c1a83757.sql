
-- =============================================
-- ENTERPRISE AGILE DELIVERY + TIME TRACKING
-- =============================================

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE public.sprint_status AS ENUM ('planned', 'active', 'completed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.story_status AS ENUM ('todo', 'in_progress', 'review', 'done');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.approval_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. SPRINTS TABLE
CREATE TABLE IF NOT EXISTS public.sprints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT get_user_tenant_id(auth.uid()),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  sprint_name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  sprint_goal TEXT,
  sprint_status sprint_status NOT NULL DEFAULT 'planned',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sprints ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for sprints" ON public.sprints
  FOR ALL USING (tenant_id = get_user_tenant_id(auth.uid()));

-- 3. EPICS TABLE
CREATE TABLE IF NOT EXISTS public.epics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT get_user_tenant_id(auth.uid()),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  epic_name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.epics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for epics" ON public.epics
  FOR ALL USING (tenant_id = get_user_tenant_id(auth.uid()));

-- 4. STORIES TABLE
CREATE TABLE IF NOT EXISTS public.stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT get_user_tenant_id(auth.uid()),
  sprint_id UUID REFERENCES public.sprints(id) ON DELETE SET NULL,
  epic_id UUID REFERENCES public.epics(id) ON DELETE SET NULL,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  story_points INTEGER DEFAULT 0,
  priority TEXT NOT NULL DEFAULT 'medium',
  status story_status NOT NULL DEFAULT 'todo',
  owner_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for stories" ON public.stories
  FOR ALL USING (tenant_id = get_user_tenant_id(auth.uid()));

-- 5. USER CAPACITY TABLE
CREATE TABLE IF NOT EXISTS public.user_capacity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL DEFAULT get_user_tenant_id(auth.uid()),
  weekly_capacity_hours NUMERIC NOT NULL DEFAULT 40,
  hourly_rate NUMERIC DEFAULT 0,
  cost_rate NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, tenant_id)
);

ALTER TABLE public.user_capacity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for user_capacity" ON public.user_capacity
  FOR ALL USING (tenant_id = get_user_tenant_id(auth.uid()));

-- 6. REPLACE TIME_ENTRIES TABLE
-- Backup and drop existing
DROP TABLE IF EXISTS public.time_entries CASCADE;

CREATE TABLE public.time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT get_user_tenant_id(auth.uid()),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  sprint_id UUID REFERENCES public.sprints(id) ON DELETE SET NULL,
  story_id UUID REFERENCES public.stories(id) ON DELETE SET NULL,
  task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  duration_minutes INTEGER GENERATED ALWAYS AS (
    CASE WHEN end_time IS NOT NULL 
      THEN EXTRACT(EPOCH FROM (end_time - start_time))::INTEGER / 60
      ELSE NULL
    END
  ) STORED,
  is_billable BOOLEAN NOT NULL DEFAULT true,
  hourly_rate NUMERIC DEFAULT 0,
  cost_rate NUMERIC DEFAULT 0,
  notes TEXT,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  approval_status approval_status NOT NULL DEFAULT 'pending',
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  is_running BOOLEAN NOT NULL DEFAULT false,
  is_manual BOOLEAN NOT NULL DEFAULT false,
  manual_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for time_entries" ON public.time_entries
  FOR ALL USING (tenant_id = get_user_tenant_id(auth.uid()));

-- 7. TIME ENTRY APPROVAL AUDIT LOG
CREATE TABLE IF NOT EXISTS public.time_entry_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  time_entry_id UUID NOT NULL REFERENCES public.time_entries(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  performed_by UUID NOT NULL,
  old_values JSONB,
  new_values JSONB,
  tenant_id UUID NOT NULL DEFAULT get_user_tenant_id(auth.uid()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.time_entry_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for time_entry_audit_log" ON public.time_entry_audit_log
  FOR ALL USING (tenant_id = get_user_tenant_id(auth.uid()));

-- 8. INDEXES
CREATE INDEX idx_sprints_tenant ON public.sprints(tenant_id);
CREATE INDEX idx_sprints_project ON public.sprints(project_id);
CREATE INDEX idx_epics_tenant ON public.epics(tenant_id);
CREATE INDEX idx_epics_project ON public.epics(project_id);
CREATE INDEX idx_stories_tenant ON public.stories(tenant_id);
CREATE INDEX idx_stories_sprint ON public.stories(sprint_id);
CREATE INDEX idx_stories_project ON public.stories(project_id);
CREATE INDEX idx_stories_epic ON public.stories(epic_id);
CREATE INDEX idx_user_capacity_tenant ON public.user_capacity(tenant_id);
CREATE INDEX idx_user_capacity_user ON public.user_capacity(user_id);
CREATE INDEX idx_time_entries_tenant ON public.time_entries(tenant_id);
CREATE INDEX idx_time_entries_project ON public.time_entries(project_id);
CREATE INDEX idx_time_entries_user ON public.time_entries(user_id);
CREATE INDEX idx_time_entries_sprint ON public.time_entries(sprint_id);
CREATE INDEX idx_time_entries_entry_date ON public.time_entries(entry_date);
CREATE INDEX idx_time_entries_running ON public.time_entries(user_id, is_running) WHERE is_running = true;

-- 9. VALIDATION TRIGGER: Prevent overlapping time entries
CREATE OR REPLACE FUNCTION public.validate_time_entry()
RETURNS TRIGGER AS $$
BEGIN
  -- Validate start < end
  IF NEW.end_time IS NOT NULL AND NEW.start_time >= NEW.end_time THEN
    RAISE EXCEPTION 'start_time must be before end_time';
  END IF;

  -- Prevent editing approved entries
  IF TG_OP = 'UPDATE' AND OLD.approval_status = 'approved' AND NEW.approval_status = 'approved' THEN
    IF OLD.start_time != NEW.start_time OR OLD.end_time IS DISTINCT FROM NEW.end_time 
       OR OLD.is_billable != NEW.is_billable OR OLD.notes IS DISTINCT FROM NEW.notes THEN
      RAISE EXCEPTION 'Cannot edit an approved time entry';
    END IF;
  END IF;

  -- Check overlapping entries (only for completed entries)
  IF NEW.end_time IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.time_entries
      WHERE user_id = NEW.user_id
        AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
        AND end_time IS NOT NULL
        AND tstzrange(start_time, end_time) && tstzrange(NEW.start_time, NEW.end_time)
    ) THEN
      RAISE EXCEPTION 'Time entry overlaps with an existing entry';
    END IF;
  END IF;

  -- Check max 24h per day
  IF NEW.end_time IS NOT NULL THEN
    DECLARE
      day_total INTEGER;
    BEGIN
      SELECT COALESCE(SUM(duration_minutes), 0) INTO day_total
      FROM public.time_entries
      WHERE user_id = NEW.user_id
        AND entry_date = NEW.entry_date
        AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
        AND end_time IS NOT NULL;
      
      IF day_total + (EXTRACT(EPOCH FROM (NEW.end_time - NEW.start_time))::INTEGER / 60) > 1440 THEN
        RAISE EXCEPTION 'Cannot exceed 24 hours of time entries per day';
      END IF;
    END;
  END IF;

  -- Only one running timer per user
  IF NEW.is_running = true THEN
    IF EXISTS (
      SELECT 1 FROM public.time_entries
      WHERE user_id = NEW.user_id
        AND is_running = true
        AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) THEN
      RAISE EXCEPTION 'User already has a running timer';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_validate_time_entry
  BEFORE INSERT OR UPDATE ON public.time_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_time_entry();

-- 10. AUDIT TRIGGER for time entries
CREATE OR REPLACE FUNCTION public.audit_time_entry_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.approval_status IS DISTINCT FROM NEW.approval_status THEN
    INSERT INTO public.time_entry_audit_log (time_entry_id, action, performed_by, old_values, new_values, tenant_id)
    VALUES (
      NEW.id,
      CASE 
        WHEN NEW.approval_status = 'approved' THEN 'approved'
        WHEN NEW.approval_status = 'rejected' THEN 'rejected'
        ELSE 'status_changed'
      END,
      COALESCE(NEW.approved_by, auth.uid()),
      jsonb_build_object('approval_status', OLD.approval_status::text),
      jsonb_build_object('approval_status', NEW.approval_status::text, 'rejection_reason', NEW.rejection_reason),
      NEW.tenant_id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_audit_time_entry
  AFTER UPDATE ON public.time_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_time_entry_changes();

-- 11. UPDATE TIMESTAMP TRIGGERS
CREATE TRIGGER update_sprints_updated_at BEFORE UPDATE ON public.sprints
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_epics_updated_at BEFORE UPDATE ON public.epics
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_stories_updated_at BEFORE UPDATE ON public.stories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_user_capacity_updated_at BEFORE UPDATE ON public.user_capacity
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_time_entries_updated_at BEFORE UPDATE ON public.time_entries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 12. DATABASE VIEWS FOR REPORTING

-- Sprint performance view
CREATE OR REPLACE VIEW public.v_sprint_performance WITH (security_invoker = on) AS
SELECT
  s.id AS sprint_id,
  s.tenant_id,
  s.project_id,
  s.sprint_name,
  s.sprint_status,
  s.start_date,
  s.end_date,
  p.project_name,
  COALESCE(SUM(st.story_points) FILTER (WHERE st.status != 'done'), 0) AS remaining_points,
  COALESCE(SUM(st.story_points) FILTER (WHERE st.status = 'done'), 0) AS completed_points,
  COALESCE(SUM(st.story_points), 0) AS total_points,
  COUNT(st.id) AS total_stories,
  COUNT(st.id) FILTER (WHERE st.status = 'done') AS completed_stories,
  COUNT(st.id) FILTER (WHERE st.status = 'in_progress') AS in_progress_stories,
  COALESCE(SUM(te.duration_minutes), 0) AS total_time_minutes,
  COALESCE(SUM(te.duration_minutes) FILTER (WHERE te.is_billable = true), 0) AS billable_time_minutes
FROM public.sprints s
JOIN public.projects p ON p.id = s.project_id
LEFT JOIN public.stories st ON st.sprint_id = s.id
LEFT JOIN public.time_entries te ON te.sprint_id = s.id AND te.end_time IS NOT NULL
GROUP BY s.id, s.tenant_id, s.project_id, s.sprint_name, s.sprint_status, s.start_date, s.end_date, p.project_name;

-- User utilization view
CREATE OR REPLACE VIEW public.v_user_utilization WITH (security_invoker = on) AS
SELECT
  te.user_id,
  te.tenant_id,
  pr.full_name,
  te.entry_date,
  date_trunc('week', te.entry_date::timestamp)::date AS week_start,
  date_trunc('month', te.entry_date::timestamp)::date AS month_start,
  COALESCE(SUM(te.duration_minutes), 0) AS total_minutes,
  COALESCE(SUM(te.duration_minutes) FILTER (WHERE te.is_billable = true), 0) AS billable_minutes,
  COALESCE(SUM(te.duration_minutes) FILTER (WHERE te.is_billable = false), 0) AS non_billable_minutes,
  uc.weekly_capacity_hours
FROM public.time_entries te
JOIN public.profiles pr ON pr.id = te.user_id
LEFT JOIN public.user_capacity uc ON uc.user_id = te.user_id AND uc.tenant_id = te.tenant_id
WHERE te.end_time IS NOT NULL
GROUP BY te.user_id, te.tenant_id, pr.full_name, te.entry_date, uc.weekly_capacity_hours;

-- Project profitability view
CREATE OR REPLACE VIEW public.v_project_profitability WITH (security_invoker = on) AS
SELECT
  p.id AS project_id,
  p.tenant_id,
  p.project_name,
  p.budget AS estimated_budget,
  p.estimated_hours,
  COALESCE(SUM(te.duration_minutes), 0) AS total_minutes,
  COALESCE(SUM(te.duration_minutes) FILTER (WHERE te.is_billable = true), 0) AS billable_minutes,
  COALESCE(SUM(te.duration_minutes) FILTER (WHERE te.is_billable = false), 0) AS non_billable_minutes,
  COALESCE(SUM(
    CASE WHEN te.is_billable = true AND te.end_time IS NOT NULL 
      THEN (te.duration_minutes::numeric / 60) * te.hourly_rate 
      ELSE 0 
    END
  ), 0) AS total_revenue,
  COALESCE(SUM(
    CASE WHEN te.end_time IS NOT NULL 
      THEN (te.duration_minutes::numeric / 60) * te.cost_rate 
      ELSE 0 
    END
  ), 0) AS total_cost,
  COALESCE(SUM(
    CASE WHEN te.is_billable = true AND te.end_time IS NOT NULL 
      THEN (te.duration_minutes::numeric / 60) * te.hourly_rate 
      ELSE 0 
    END
  ), 0) - COALESCE(SUM(
    CASE WHEN te.end_time IS NOT NULL 
      THEN (te.duration_minutes::numeric / 60) * te.cost_rate 
      ELSE 0 
    END
  ), 0) AS profit,
  CASE WHEN COALESCE(SUM(
    CASE WHEN te.is_billable = true AND te.end_time IS NOT NULL 
      THEN (te.duration_minutes::numeric / 60) * te.hourly_rate 
      ELSE 0 
    END
  ), 0) > 0 THEN
    ROUND(
      (
        (COALESCE(SUM(CASE WHEN te.is_billable = true AND te.end_time IS NOT NULL THEN (te.duration_minutes::numeric / 60) * te.hourly_rate ELSE 0 END), 0) 
         - COALESCE(SUM(CASE WHEN te.end_time IS NOT NULL THEN (te.duration_minutes::numeric / 60) * te.cost_rate ELSE 0 END), 0))
        / NULLIF(COALESCE(SUM(CASE WHEN te.is_billable = true AND te.end_time IS NOT NULL THEN (te.duration_minutes::numeric / 60) * te.hourly_rate ELSE 0 END), 0), 0)
      ) * 100, 2
    )
  ELSE 0 END AS profit_margin_percent,
  CASE WHEN COALESCE(SUM(te.duration_minutes), 0) > 0 THEN
    ROUND(
      (COALESCE(SUM(te.duration_minutes) FILTER (WHERE te.is_billable = true), 0)::numeric / NULLIF(SUM(te.duration_minutes), 0)) * 100, 2
    )
  ELSE 0 END AS billable_ratio
FROM public.projects p
LEFT JOIN public.time_entries te ON te.project_id = p.id AND te.end_time IS NOT NULL
WHERE p.deleted_at IS NULL
GROUP BY p.id, p.tenant_id, p.project_name, p.budget, p.estimated_hours;

-- Time summary view per user per project
CREATE OR REPLACE VIEW public.v_time_summary WITH (security_invoker = on) AS
SELECT
  te.user_id,
  te.project_id,
  te.tenant_id,
  pr.full_name AS user_name,
  p.project_name,
  te.entry_date,
  COALESCE(SUM(te.duration_minutes), 0) AS total_minutes,
  COALESCE(SUM(te.duration_minutes) FILTER (WHERE te.is_billable = true), 0) AS billable_minutes,
  COALESCE(SUM(te.duration_minutes) FILTER (WHERE te.is_billable = false), 0) AS non_billable_minutes,
  COALESCE(SUM(
    CASE WHEN te.is_billable = true AND te.end_time IS NOT NULL 
      THEN (te.duration_minutes::numeric / 60) * te.hourly_rate ELSE 0 END
  ), 0) AS revenue,
  COALESCE(SUM(
    CASE WHEN te.end_time IS NOT NULL 
      THEN (te.duration_minutes::numeric / 60) * te.cost_rate ELSE 0 END
  ), 0) AS cost,
  te.approval_status::text AS approval_status
FROM public.time_entries te
JOIN public.profiles pr ON pr.id = te.user_id
JOIN public.projects p ON p.id = te.project_id
WHERE te.end_time IS NOT NULL
GROUP BY te.user_id, te.project_id, te.tenant_id, pr.full_name, p.project_name, te.entry_date, te.approval_status;

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.time_entries;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sprints;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stories;
