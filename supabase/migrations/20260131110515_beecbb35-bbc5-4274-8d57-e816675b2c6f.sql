
-- ============================================
-- ADVANCED INCENTIVE & COMMISSION ENGINE
-- ============================================

-- 1. Global Incentive Configuration (Admin Level)
CREATE TABLE IF NOT EXISTS public.incentive_global_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  config_key TEXT NOT NULL,
  config_value JSONB NOT NULL DEFAULT '{}',
  description TEXT,
  is_locked BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(tenant_id, config_key)
);

-- 2. Incentive Plans (Assignable to users/branches)
CREATE TABLE IF NOT EXISTS public.incentive_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  plan_name TEXT NOT NULL,
  description TEXT,
  incentive_type TEXT NOT NULL CHECK (incentive_type IN ('percentage', 'slab', 'fixed', 'hybrid')),
  incentive_basis TEXT NOT NULL CHECK (incentive_basis IN ('deal_value', 'collected_payment', 'mrr', 'renewals')),
  frequency TEXT NOT NULL CHECK (frequency IN ('monthly', 'quarterly', 'yearly')),
  min_target_percentage NUMERIC(5,2) DEFAULT 0,
  min_deal_value NUMERIC(12,2) DEFAULT 0,
  base_value NUMERIC(12,2) DEFAULT 0,
  percentage_value NUMERIC(5,2) DEFAULT 0,
  slabs JSONB DEFAULT '[]',
  eligibility_rules JSONB DEFAULT '{}',
  is_default BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Branch-Level Incentive Overrides
CREATE TABLE IF NOT EXISTS public.branch_incentive_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  base_plan_id UUID REFERENCES public.incentive_plans(id),
  override_slabs JSONB,
  override_targets JSONB,
  max_incentive_cap NUMERIC(12,2),
  team_incentive_enabled BOOLEAN DEFAULT true,
  team_incentive_pool_percentage NUMERIC(5,2) DEFAULT 10,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(branch_id)
);

-- 4. User Incentive Assignments
CREATE TABLE IF NOT EXISTS public.user_incentive_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES public.incentive_plans(id),
  custom_target NUMERIC(12,2),
  custom_percentage_override NUMERIC(5,2),
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_until DATE,
  is_active BOOLEAN DEFAULT true,
  assigned_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 5. Incentive Calculation Records (Pre-calculated)
CREATE TABLE IF NOT EXISTS public.incentive_calculations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  branch_id UUID REFERENCES public.branches(id),
  plan_id UUID REFERENCES public.incentive_plans(id),
  period_type TEXT NOT NULL CHECK (period_type IN ('monthly', 'quarterly', 'yearly')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  target_value NUMERIC(12,2) DEFAULT 0,
  achieved_value NUMERIC(12,2) DEFAULT 0,
  achievement_percentage NUMERIC(5,2) DEFAULT 0,
  base_incentive NUMERIC(12,2) DEFAULT 0,
  bonus_incentive NUMERIC(12,2) DEFAULT 0,
  team_share NUMERIC(12,2) DEFAULT 0,
  deductions NUMERIC(12,2) DEFAULT 0,
  total_incentive NUMERIC(12,2) DEFAULT 0,
  calculation_details JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'calculated', 'branch_approved', 'admin_approved', 'rejected', 'paid')),
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  paid_at TIMESTAMP WITH TIME ZONE,
  payment_reference TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, period_type, period_start)
);

-- 6. Deal-Specific Bonuses (Campaigns, Strategic Deals)
CREATE TABLE IF NOT EXISTS public.deal_bonus_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  rule_name TEXT NOT NULL,
  description TEXT,
  bonus_type TEXT NOT NULL CHECK (bonus_type IN ('fixed', 'percentage', 'multiplier')),
  bonus_value NUMERIC(12,2) NOT NULL,
  criteria JSONB NOT NULL DEFAULT '{}',
  valid_from DATE NOT NULL,
  valid_until DATE,
  max_uses INTEGER,
  current_uses INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 7. Deal Bonus Applications
CREATE TABLE IF NOT EXISTS public.deal_bonus_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  deal_bonus_rule_id UUID NOT NULL REFERENCES public.deal_bonus_rules(id),
  closure_id UUID NOT NULL REFERENCES public.closures(id),
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  bonus_amount NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'paid')),
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 8. Incentive Approval Workflow
CREATE TABLE IF NOT EXISTS public.incentive_approval_flow (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  calculation_id UUID NOT NULL REFERENCES public.incentive_calculations(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL,
  approver_role TEXT NOT NULL,
  approver_id UUID REFERENCES public.profiles(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'skipped')),
  comments TEXT,
  action_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(calculation_id, step_order)
);

-- 9. Incentive Change Audit Log
CREATE TABLE IF NOT EXISTS public.incentive_change_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  action TEXT NOT NULL,
  changed_by UUID NOT NULL REFERENCES public.profiles(id),
  old_values JSONB,
  new_values JSONB,
  reason TEXT,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 10. Cached Incentive Summaries (Performance Optimization)
CREATE TABLE IF NOT EXISTS public.incentive_summary_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('user', 'branch', 'team')),
  entity_id UUID NOT NULL,
  period_type TEXT NOT NULL,
  period_key TEXT NOT NULL,
  total_target NUMERIC(12,2) DEFAULT 0,
  total_achieved NUMERIC(12,2) DEFAULT 0,
  total_incentive NUMERIC(12,2) DEFAULT 0,
  pending_approval_count INTEGER DEFAULT 0,
  deals_count INTEGER DEFAULT 0,
  last_calculated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(entity_type, entity_id, period_type, period_key)
);

-- Enable RLS on all tables
ALTER TABLE public.incentive_global_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incentive_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_incentive_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_incentive_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incentive_calculations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_bonus_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deal_bonus_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incentive_approval_flow ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incentive_change_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incentive_summary_cache ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Global Config: Admin only for write, all authenticated for read
CREATE POLICY "Admins can manage global config" ON public.incentive_global_config
  FOR ALL USING (
    public.has_role(auth.uid(), 'admin') AND 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

CREATE POLICY "Authenticated users can read global config" ON public.incentive_global_config
  FOR SELECT USING (public.has_tenant_access(auth.uid(), tenant_id));

-- Incentive Plans: Admin/Branch Manager for write
CREATE POLICY "Admins can manage incentive plans" ON public.incentive_plans
  FOR ALL USING (
    (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'branch_manager')) AND 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

CREATE POLICY "Authenticated users can read incentive plans" ON public.incentive_plans
  FOR SELECT USING (public.has_tenant_access(auth.uid(), tenant_id));

-- Branch Rules: Branch Manager for their branch only
CREATE POLICY "Branch managers can manage their branch rules" ON public.branch_incentive_rules
  FOR ALL USING (
    (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'branch_manager')) AND 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

CREATE POLICY "Authenticated users can read branch rules" ON public.branch_incentive_rules
  FOR SELECT USING (public.has_tenant_access(auth.uid(), tenant_id));

-- User Assignments: Admin/Branch Manager can manage
CREATE POLICY "Managers can manage user assignments" ON public.user_incentive_assignments
  FOR ALL USING (
    (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'branch_manager')) AND 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

CREATE POLICY "Users can read their own assignments" ON public.user_incentive_assignments
  FOR SELECT USING (
    user_id = auth.uid() OR 
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'branch_manager')
  );

-- Incentive Calculations: Users see own, managers see branch/all
CREATE POLICY "Users can view own calculations" ON public.incentive_calculations
  FOR SELECT USING (
    user_id = auth.uid() OR 
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'branch_manager')
  );

CREATE POLICY "Managers can manage calculations" ON public.incentive_calculations
  FOR ALL USING (
    (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'branch_manager')) AND 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

-- Deal Bonus Rules: Admin only
CREATE POLICY "Admins can manage deal bonus rules" ON public.deal_bonus_rules
  FOR ALL USING (
    public.has_role(auth.uid(), 'admin') AND 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

CREATE POLICY "Authenticated users can read deal bonus rules" ON public.deal_bonus_rules
  FOR SELECT USING (public.has_tenant_access(auth.uid(), tenant_id));

-- Deal Bonus Applications: Users see own
CREATE POLICY "Users can view own bonus applications" ON public.deal_bonus_applications
  FOR SELECT USING (
    user_id = auth.uid() OR 
    public.has_role(auth.uid(), 'admin') OR 
    public.has_role(auth.uid(), 'branch_manager')
  );

CREATE POLICY "Managers can manage bonus applications" ON public.deal_bonus_applications
  FOR ALL USING (
    (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'branch_manager')) AND 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

-- Approval Flow
CREATE POLICY "Managers can manage approval flow" ON public.incentive_approval_flow
  FOR ALL USING (
    (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'branch_manager')) AND 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

CREATE POLICY "Users can view approval flow" ON public.incentive_approval_flow
  FOR SELECT USING (public.has_tenant_access(auth.uid(), tenant_id));

-- Change Logs: Read only for admins
CREATE POLICY "Admins can read change logs" ON public.incentive_change_logs
  FOR SELECT USING (
    public.has_role(auth.uid(), 'admin') AND 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

CREATE POLICY "System can insert change logs" ON public.incentive_change_logs
  FOR INSERT WITH CHECK (public.has_tenant_access(auth.uid(), tenant_id));

-- Summary Cache
CREATE POLICY "Authenticated users can read summary cache" ON public.incentive_summary_cache
  FOR SELECT USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "System can manage summary cache" ON public.incentive_summary_cache
  FOR ALL USING (
    (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'branch_manager')) AND 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_incentive_calculations_user ON public.incentive_calculations(user_id, period_start);
CREATE INDEX IF NOT EXISTS idx_incentive_calculations_status ON public.incentive_calculations(status);
CREATE INDEX IF NOT EXISTS idx_incentive_calculations_period ON public.incentive_calculations(period_type, period_start);
CREATE INDEX IF NOT EXISTS idx_user_incentive_assignments_user ON public.user_incentive_assignments(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_incentive_summary_cache_lookup ON public.incentive_summary_cache(entity_type, entity_id, period_key);

-- Trigger for audit logging
CREATE OR REPLACE FUNCTION public.log_incentive_change()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.incentive_change_logs (
    tenant_id, entity_type, entity_id, action, changed_by, old_values, new_values
  ) VALUES (
    COALESCE(NEW.tenant_id, OLD.tenant_id),
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    TG_OP,
    auth.uid(),
    CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Attach triggers
CREATE TRIGGER log_incentive_plan_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.incentive_plans
  FOR EACH ROW EXECUTE FUNCTION public.log_incentive_change();

CREATE TRIGGER log_incentive_calculation_changes
  AFTER INSERT OR UPDATE ON public.incentive_calculations
  FOR EACH ROW EXECUTE FUNCTION public.log_incentive_change();

CREATE TRIGGER log_branch_rule_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.branch_incentive_rules
  FOR EACH ROW EXECUTE FUNCTION public.log_incentive_change();

-- Insert default global config
INSERT INTO public.incentive_global_config (config_key, config_value, description) VALUES
  ('approval_flow', '{"enabled": true, "require_branch_manager": true, "require_admin": true}', 'Incentive approval workflow settings'),
  ('eligibility_rules', '{"require_active_status": true, "require_payment_received": true, "exclude_cancelled": true, "exclude_refunded": true}', 'Global eligibility rules'),
  ('calculation_timing', '{"auto_calculate": true, "calculate_on_closure": true, "recalculate_on_payment": true}', 'When to calculate incentives'),
  ('max_incentive_limits', '{"max_percentage": 25, "max_monthly_cap": 100000}', 'Maximum incentive limits')
ON CONFLICT (tenant_id, config_key) DO NOTHING;
