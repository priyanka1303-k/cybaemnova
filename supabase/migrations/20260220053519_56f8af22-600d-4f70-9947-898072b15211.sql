
-- ============================================================
-- ENTERPRISE INCENTIVE & TARGET ENGINE
-- ============================================================

-- 1. USER SALES TARGETS
CREATE TABLE IF NOT EXISTS public.user_sales_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  target_period TEXT NOT NULL CHECK (target_period IN ('monthly', 'quarterly', 'yearly')),
  target_start_date DATE NOT NULL,
  target_end_date DATE NOT NULL,
  target_amount NUMERIC NOT NULL DEFAULT 0,
  target_type TEXT NOT NULL CHECK (target_type IN ('revenue', 'deal_count', 'profit_margin')),
  is_active BOOLEAN DEFAULT true,
  created_by UUID,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. INCENTIVE PLANS
CREATE TABLE IF NOT EXISTS public.incentive_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  plan_name TEXT NOT NULL,
  applicable_role_key TEXT DEFAULT 'sales_executive',
  calculation_type TEXT NOT NULL CHECK (calculation_type IN ('percentage', 'fixed', 'slab_based')),
  unlock_condition TEXT NOT NULL CHECK (unlock_condition IN ('after_target', 'partial_target', 'milestone')),
  unlock_percentage NUMERIC DEFAULT 100,
  recurring_bonus BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  description TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. INCENTIVE SLABS
CREATE TABLE IF NOT EXISTS public.incentive_slabs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  plan_id UUID NOT NULL REFERENCES public.incentive_plans(id) ON DELETE CASCADE,
  min_percentage_achievement NUMERIC NOT NULL DEFAULT 0,
  max_percentage_achievement NUMERIC,
  incentive_percentage NUMERIC DEFAULT 0,
  fixed_bonus NUMERIC DEFAULT 0,
  label TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. USER INCENTIVE TRACKING
CREATE TABLE IF NOT EXISTS public.user_incentive_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  target_id UUID REFERENCES public.user_sales_targets(id) ON DELETE SET NULL,
  plan_id UUID REFERENCES public.incentive_plans(id) ON DELETE SET NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  achieved_amount NUMERIC DEFAULT 0,
  achievement_percentage NUMERIC DEFAULT 0,
  slab_label TEXT,
  calculated_incentive NUMERIC DEFAULT 0,
  incentive_status TEXT DEFAULT 'locked' CHECK (incentive_status IN ('locked', 'unlocked', 'approved', 'paid', 'rejected')),
  calculation_reason TEXT,
  calculated_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 5. TEAM TARGETS
CREATE TABLE IF NOT EXISTS public.team_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  team_name TEXT NOT NULL,
  manager_id UUID,
  target_amount NUMERIC NOT NULL DEFAULT 0,
  target_type TEXT DEFAULT 'revenue' CHECK (target_type IN ('revenue', 'deal_count', 'profit_margin')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_by UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. TEAM INCENTIVE DISTRIBUTION
CREATE TABLE IF NOT EXISTS public.team_incentive_distribution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  team_id UUID REFERENCES public.team_targets(id) ON DELETE CASCADE,
  total_team_incentive NUMERIC DEFAULT 0,
  achieved_amount NUMERIC DEFAULT 0,
  achievement_percentage NUMERIC DEFAULT 0,
  distribution_logic TEXT DEFAULT 'equal' CHECK (distribution_logic IN ('equal', 'weighted_by_revenue', 'manager_bonus')),
  payout_status TEXT DEFAULT 'pending' CHECK (payout_status IN ('pending', 'approved', 'paid')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 7. AI PERFORMANCE BONUS
CREATE TABLE IF NOT EXISTS public.ai_performance_bonus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  ai_score NUMERIC DEFAULT 0,
  bonus_amount NUMERIC DEFAULT 0,
  calculation_reason TEXT,
  win_rate_improvement NUMERIC,
  sales_cycle_reduction NUMERIC,
  upsell_success_rate NUMERIC,
  churn_prevention_score NUMERIC,
  payout_status TEXT DEFAULT 'pending' CHECK (payout_status IN ('pending', 'approved', 'paid')),
  period_start DATE,
  period_end DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 8. INCENTIVE APPROVALS
CREATE TABLE IF NOT EXISTS public.incentive_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  incentive_tracking_id UUID REFERENCES public.user_incentive_tracking(id) ON DELETE CASCADE,
  ai_bonus_id UUID REFERENCES public.ai_performance_bonus(id) ON DELETE SET NULL,
  approved_by UUID,
  approval_status TEXT DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_user_sales_targets_tenant ON public.user_sales_targets(tenant_id);
CREATE INDEX IF NOT EXISTS idx_user_sales_targets_user ON public.user_sales_targets(user_id);
CREATE INDEX IF NOT EXISTS idx_incentive_plans_tenant ON public.incentive_plans(tenant_id);
CREATE INDEX IF NOT EXISTS idx_incentive_slabs_plan ON public.incentive_slabs(plan_id);
CREATE INDEX IF NOT EXISTS idx_user_incentive_tracking_tenant ON public.user_incentive_tracking(tenant_id);
CREATE INDEX IF NOT EXISTS idx_user_incentive_tracking_user ON public.user_incentive_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_team_targets_tenant ON public.team_targets(tenant_id);
CREATE INDEX IF NOT EXISTS idx_team_incentive_distribution_team ON public.team_incentive_distribution(team_id);
CREATE INDEX IF NOT EXISTS idx_ai_performance_bonus_user ON public.ai_performance_bonus(user_id);
CREATE INDEX IF NOT EXISTS idx_incentive_approvals_tracking ON public.incentive_approvals(incentive_tracking_id);

-- ============================================================
-- RLS ENABLE
-- ============================================================
ALTER TABLE public.user_sales_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incentive_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incentive_slabs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_incentive_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_incentive_distribution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_performance_bonus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incentive_approvals ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS POLICIES - user_sales_targets
-- ============================================================
CREATE POLICY "ust_select" ON public.user_sales_targets
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "ust_insert" ON public.user_sales_targets
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "ust_update" ON public.user_sales_targets
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "ust_delete" ON public.user_sales_targets
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- RLS POLICIES - incentive_plans
-- ============================================================
CREATE POLICY "ip_select" ON public.incentive_plans
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "ip_insert" ON public.incentive_plans
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "ip_update" ON public.incentive_plans
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "ip_delete" ON public.incentive_plans
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- RLS POLICIES - incentive_slabs
-- ============================================================
CREATE POLICY "is_select" ON public.incentive_slabs
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "is_insert" ON public.incentive_slabs
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "is_update" ON public.incentive_slabs
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "is_delete" ON public.incentive_slabs
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- RLS POLICIES - user_incentive_tracking
-- ============================================================
CREATE POLICY "uit_select" ON public.user_incentive_tracking
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "uit_insert" ON public.user_incentive_tracking
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "uit_update" ON public.user_incentive_tracking
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "uit_delete" ON public.user_incentive_tracking
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- RLS POLICIES - team_targets
-- ============================================================
CREATE POLICY "tt_select" ON public.team_targets
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tt_insert" ON public.team_targets
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tt_update" ON public.team_targets
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tt_delete" ON public.team_targets
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- RLS POLICIES - team_incentive_distribution
-- ============================================================
CREATE POLICY "tid_select" ON public.team_incentive_distribution
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tid_insert" ON public.team_incentive_distribution
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tid_update" ON public.team_incentive_distribution
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tid_delete" ON public.team_incentive_distribution
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- RLS POLICIES - ai_performance_bonus
-- ============================================================
CREATE POLICY "apb_select" ON public.ai_performance_bonus
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "apb_insert" ON public.ai_performance_bonus
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "apb_update" ON public.ai_performance_bonus
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "apb_delete" ON public.ai_performance_bonus
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- RLS POLICIES - incentive_approvals
-- ============================================================
CREATE POLICY "ia_select" ON public.incentive_approvals
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "ia_insert" ON public.incentive_approvals
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "ia_update" ON public.incentive_approvals
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "ia_delete" ON public.incentive_approvals
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- AUTO-UPDATED timestamps trigger
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_incentive_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_user_sales_targets_updated_at
  BEFORE UPDATE ON public.user_sales_targets
  FOR EACH ROW EXECUTE FUNCTION public.update_incentive_updated_at();

CREATE TRIGGER trg_incentive_plans_updated_at
  BEFORE UPDATE ON public.incentive_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_incentive_updated_at();

CREATE TRIGGER trg_user_incentive_tracking_updated_at
  BEFORE UPDATE ON public.user_incentive_tracking
  FOR EACH ROW EXECUTE FUNCTION public.update_incentive_updated_at();

CREATE TRIGGER trg_team_targets_updated_at
  BEFORE UPDATE ON public.team_targets
  FOR EACH ROW EXECUTE FUNCTION public.update_incentive_updated_at();

CREATE TRIGGER trg_team_incentive_distribution_updated_at
  BEFORE UPDATE ON public.team_incentive_distribution
  FOR EACH ROW EXECUTE FUNCTION public.update_incentive_updated_at();

CREATE TRIGGER trg_ai_performance_bonus_updated_at
  BEFORE UPDATE ON public.ai_performance_bonus
  FOR EACH ROW EXECUTE FUNCTION public.update_incentive_updated_at();

CREATE TRIGGER trg_incentive_approvals_updated_at
  BEFORE UPDATE ON public.incentive_approvals
  FOR EACH ROW EXECUTE FUNCTION public.update_incentive_updated_at();
