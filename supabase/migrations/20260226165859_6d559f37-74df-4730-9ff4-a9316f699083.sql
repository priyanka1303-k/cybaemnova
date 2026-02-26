
-- ============================================================
-- ENTERPRISE AGILE INTELLIGENCE UPGRADE
-- ============================================================

-- 1. Delivery KPI Scores table
CREATE TABLE IF NOT EXISTS public.delivery_kpi_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  sprint_id UUID REFERENCES public.sprints(id) ON DELETE SET NULL,
  kpi_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  risk_level TEXT NOT NULL DEFAULT 'green',
  sprint_completion_rate NUMERIC(5,2) DEFAULT 0,
  velocity_stability NUMERIC(5,2) DEFAULT 0,
  sla_compliance NUMERIC(5,2) DEFAULT 0,
  profit_margin NUMERIC(5,2) DEFAULT 0,
  utilization_score NUMERIC(5,2) DEFAULT 0,
  delivery_punctuality NUMERIC(5,2) DEFAULT 0,
  estimate_accuracy NUMERIC(5,2) DEFAULT 0,
  overdue_task_percent NUMERIC(5,2) DEFAULT 0,
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.delivery_kpi_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for delivery_kpi_scores"
  ON public.delivery_kpi_scores FOR ALL
  TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE INDEX idx_delivery_kpi_scores_tenant ON public.delivery_kpi_scores(tenant_id);
CREATE INDEX idx_delivery_kpi_scores_project ON public.delivery_kpi_scores(project_id);
CREATE INDEX idx_delivery_kpi_scores_sprint ON public.delivery_kpi_scores(sprint_id);

-- 2. Sprint burndown daily snapshot table
CREATE TABLE IF NOT EXISTS public.sprint_burndown_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  sprint_id UUID NOT NULL REFERENCES public.sprints(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  total_points NUMERIC(8,2) NOT NULL DEFAULT 0,
  completed_points NUMERIC(8,2) NOT NULL DEFAULT 0,
  remaining_points NUMERIC(8,2) NOT NULL DEFAULT 0,
  ideal_remaining NUMERIC(8,2) NOT NULL DEFAULT 0,
  stories_total INT NOT NULL DEFAULT 0,
  stories_done INT NOT NULL DEFAULT 0,
  time_logged_minutes INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(sprint_id, snapshot_date)
);

ALTER TABLE public.sprint_burndown_daily ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for sprint_burndown_daily"
  ON public.sprint_burndown_daily FOR ALL
  TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE INDEX idx_sprint_burndown_tenant ON public.sprint_burndown_daily(tenant_id);
CREATE INDEX idx_sprint_burndown_sprint ON public.sprint_burndown_daily(sprint_id);
CREATE INDEX idx_sprint_burndown_date ON public.sprint_burndown_daily(snapshot_date);

-- 3. Add blocked flag & due_date to stories
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stories' AND column_name='is_blocked') THEN
    ALTER TABLE public.stories ADD COLUMN is_blocked BOOLEAN NOT NULL DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stories' AND column_name='blocked_reason') THEN
    ALTER TABLE public.stories ADD COLUMN blocked_reason TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='stories' AND column_name='due_date') THEN
    ALTER TABLE public.stories ADD COLUMN due_date DATE;
  END IF;
END $$;

-- 4. Enhanced sprint burndown view (live)
CREATE OR REPLACE VIEW public.v_sprint_burndown WITH (security_invoker = on) AS
SELECT
  s.id AS sprint_id,
  s.tenant_id,
  s.project_id,
  s.sprint_name,
  s.start_date,
  s.end_date,
  s.sprint_status,
  COALESCE(SUM(st.story_points), 0) AS total_points,
  COALESCE(SUM(CASE WHEN st.status = 'done' THEN st.story_points ELSE 0 END), 0) AS completed_points,
  COALESCE(SUM(CASE WHEN st.status != 'done' THEN st.story_points ELSE 0 END), 0) AS remaining_points,
  COUNT(st.id) AS total_stories,
  COUNT(CASE WHEN st.status = 'done' THEN 1 END) AS completed_stories,
  COUNT(CASE WHEN st.status = 'in_progress' THEN 1 END) AS in_progress_stories,
  COUNT(CASE WHEN st.status = 'review' THEN 1 END) AS review_stories,
  COUNT(CASE WHEN st.is_blocked = true THEN 1 END) AS blocked_stories,
  CASE WHEN COALESCE(SUM(st.story_points), 0) > 0
    THEN ROUND((COALESCE(SUM(CASE WHEN st.status = 'done' THEN st.story_points ELSE 0 END), 0)::NUMERIC / NULLIF(SUM(st.story_points), 0)) * 100, 1)
    ELSE 0
  END AS completion_percent,
  GREATEST(0, (s.end_date - s.start_date)::INT) AS total_days,
  GREATEST(0, (CURRENT_DATE - s.start_date)::INT) AS elapsed_days,
  GREATEST(0, (s.end_date - CURRENT_DATE)::INT) AS remaining_days
FROM public.sprints s
LEFT JOIN public.stories st ON st.sprint_id = s.id
GROUP BY s.id, s.tenant_id, s.project_id, s.sprint_name, s.start_date, s.end_date, s.sprint_status;

-- 5. Sprint velocity view
CREATE OR REPLACE VIEW public.v_sprint_velocity WITH (security_invoker = on) AS
SELECT
  s.id AS sprint_id,
  s.tenant_id,
  s.project_id,
  s.sprint_name,
  s.sprint_status,
  s.start_date,
  s.end_date,
  COALESCE(SUM(CASE WHEN st.status = 'done' THEN st.story_points ELSE 0 END), 0) AS velocity,
  COALESCE(SUM(st.story_points), 0) AS committed_points,
  COUNT(st.id) AS total_stories,
  COUNT(CASE WHEN st.status = 'done' THEN 1 END) AS completed_stories,
  COUNT(CASE WHEN st.status != 'done' AND s.sprint_status = 'completed' THEN 1 END) AS spillover_stories,
  COALESCE(SUM(CASE WHEN st.status != 'done' AND s.sprint_status = 'completed' THEN st.story_points ELSE 0 END), 0) AS spillover_points
FROM public.sprints s
LEFT JOIN public.stories st ON st.sprint_id = s.id
WHERE s.sprint_status IN ('active', 'completed')
GROUP BY s.id, s.tenant_id, s.project_id, s.sprint_name, s.sprint_status, s.start_date, s.end_date
ORDER BY s.start_date DESC;

-- 6. Project delivery risk view
CREATE OR REPLACE VIEW public.v_project_delivery_risk WITH (security_invoker = on) AS
WITH task_stats AS (
  SELECT
    t.project_id,
    COUNT(*) AS total_tasks,
    COUNT(CASE WHEN t.status = 'overdue' OR (t.due_date IS NOT NULL AND t.due_date < now() AND t.status NOT IN ('done', 'cancelled')) THEN 1 END) AS overdue_tasks
  FROM public.tasks t
  WHERE t.parent_task_id IS NULL
  GROUP BY t.project_id
),
time_stats AS (
  SELECT
    te.project_id,
    SUM(te.duration_minutes) AS total_minutes,
    SUM(CASE WHEN te.is_billable THEN te.duration_minutes ELSE 0 END) AS billable_minutes,
    SUM(CASE WHEN te.is_billable THEN te.duration_minutes * COALESCE(te.hourly_rate, 0) / 60.0 ELSE 0 END) AS total_revenue,
    SUM(te.duration_minutes * COALESCE(te.cost_rate, 0) / 60.0) AS total_cost
  FROM public.time_entries te
  WHERE te.end_time IS NOT NULL
  GROUP BY te.project_id
)
SELECT
  p.id AS project_id,
  p.tenant_id,
  p.project_name,
  p.status AS project_status,
  COALESCE(ts.total_tasks, 0) AS total_tasks,
  COALESCE(ts.overdue_tasks, 0) AS overdue_tasks,
  CASE WHEN COALESCE(ts.total_tasks, 0) > 0
    THEN ROUND((ts.overdue_tasks::NUMERIC / ts.total_tasks) * 100, 1)
    ELSE 0
  END AS overdue_percent,
  COALESCE(tt.total_minutes, 0) AS total_minutes,
  COALESCE(tt.billable_minutes, 0) AS billable_minutes,
  COALESCE(tt.total_revenue, 0) AS total_revenue,
  COALESCE(tt.total_cost, 0) AS total_cost,
  CASE WHEN COALESCE(tt.total_revenue, 0) > 0
    THEN ROUND(((tt.total_revenue - COALESCE(tt.total_cost, 0)) / tt.total_revenue) * 100, 1)
    ELSE 0
  END AS profit_margin_percent,
  CASE
    WHEN COALESCE(ts.total_tasks, 0) > 0 AND (ts.overdue_tasks::NUMERIC / ts.total_tasks) > 0.3 THEN 'red'
    WHEN COALESCE(tt.total_revenue, 0) > 0 AND ((tt.total_revenue - COALESCE(tt.total_cost, 0)) / tt.total_revenue) < 0.1 THEN 'red'
    WHEN COALESCE(ts.total_tasks, 0) > 0 AND (ts.overdue_tasks::NUMERIC / ts.total_tasks) > 0.15 THEN 'yellow'
    WHEN COALESCE(tt.total_revenue, 0) > 0 AND ((tt.total_revenue - COALESCE(tt.total_cost, 0)) / tt.total_revenue) < 0.2 THEN 'yellow'
    ELSE 'green'
  END AS risk_level
FROM public.projects p
LEFT JOIN task_stats ts ON ts.project_id = p.id
LEFT JOIN time_stats tt ON tt.project_id = p.id;

-- 7. Indexes
CREATE INDEX IF NOT EXISTS idx_stories_sprint ON public.stories(sprint_id);
CREATE INDEX IF NOT EXISTS idx_stories_project ON public.stories(project_id);
CREATE INDEX IF NOT EXISTS idx_stories_status ON public.stories(status);
CREATE INDEX IF NOT EXISTS idx_time_entries_sprint ON public.time_entries(sprint_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_entry_date ON public.time_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_time_entries_approval ON public.time_entries(approval_status);
