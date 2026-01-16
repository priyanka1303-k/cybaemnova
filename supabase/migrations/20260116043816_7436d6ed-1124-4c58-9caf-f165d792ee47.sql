-- =============================================
-- ENTERPRISE INCENTIVE SYSTEM SCHEMA
-- =============================================

-- Enum for incentive periods
CREATE TYPE public.incentive_period_type AS ENUM ('monthly', 'quarterly', 'yearly');

-- Enum for incentive payout status
CREATE TYPE public.incentive_payout_status AS ENUM ('calculated', 'approved', 'paid');

-- Enum for team distribution logic
CREATE TYPE public.team_distribution_type AS ENUM ('equal', 'performance_weighted', 'custom');

-- Enum for badge types
CREATE TYPE public.badge_type AS ENUM ('top_closer', 'consistency_star', 'team_player', 'milestone', 'custom');

-- =============================================
-- FEATURE 1: TEAM-BASED INCENTIVES
-- =============================================

-- Sales Teams table
CREATE TABLE public.sales_teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  team_lead_id UUID REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Team Members table
CREATE TABLE public.sales_team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES public.sales_teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  custom_percentage NUMERIC(5,2),
  joined_at TIMESTAMPTZ DEFAULT now(),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(team_id, user_id)
);

-- Team Incentive Rules
CREATE TABLE public.team_incentive_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES public.sales_teams(id) ON DELETE CASCADE,
  period_type incentive_period_type DEFAULT 'monthly',
  target_type TEXT NOT NULL CHECK (target_type IN ('revenue', 'deals')),
  target_value NUMERIC NOT NULL,
  incentive_type TEXT NOT NULL CHECK (incentive_type IN ('percentage', 'fixed')),
  incentive_value NUMERIC NOT NULL,
  distribution_type team_distribution_type DEFAULT 'equal',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Team Incentive Records
CREATE TABLE public.team_incentive_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES public.sales_teams(id),
  rule_id UUID REFERENCES public.team_incentive_rules(id),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  target_value NUMERIC NOT NULL,
  achieved_value NUMERIC NOT NULL DEFAULT 0,
  target_met BOOLEAN DEFAULT false,
  total_incentive NUMERIC DEFAULT 0,
  payout_status incentive_payout_status DEFAULT 'calculated',
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Team Member Incentive Distribution
CREATE TABLE public.team_member_distributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_record_id UUID NOT NULL REFERENCES public.team_incentive_records(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  distribution_percentage NUMERIC(5,2) NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- FEATURE 2: QUARTERLY & YEARLY INCENTIVES
-- =============================================

-- Period Incentive Rules
CREATE TABLE public.period_incentive_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  period_type incentive_period_type NOT NULL,
  rule_name TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('revenue', 'deals')),
  slabs JSONB DEFAULT '[]',
  carry_forward_enabled BOOLEAN DEFAULT false,
  carry_forward_percentage NUMERIC(5,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Period Incentive Records
CREATE TABLE public.period_incentive_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  rule_id UUID REFERENCES public.period_incentive_rules(id),
  period_type incentive_period_type NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  target_value NUMERIC,
  achieved_value NUMERIC DEFAULT 0,
  slab_achieved TEXT,
  incentive_amount NUMERIC DEFAULT 0,
  carry_forward_amount NUMERIC DEFAULT 0,
  payout_status incentive_payout_status DEFAULT 'calculated',
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- FEATURE 3: AI INCENTIVE OPTIMIZATION
-- =============================================

CREATE TABLE public.ai_incentive_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  suggestion_type TEXT NOT NULL,
  target_entity_type TEXT,
  target_entity_id UUID,
  current_config JSONB,
  suggested_config JSONB,
  reasoning TEXT,
  confidence_score NUMERIC(5,2) CHECK (confidence_score >= 0 AND confidence_score <= 100),
  input_signals JSONB,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'applied', 'rejected', 'expired')),
  applied_by UUID,
  applied_at TIMESTAMPTZ,
  rejection_reason TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- FEATURE 4: INCENTIVE ANALYTICS
-- =============================================

CREATE TABLE public.incentive_analytics_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  snapshot_date DATE NOT NULL,
  total_incentive_earned NUMERIC DEFAULT 0,
  deals_closed INTEGER DEFAULT 0,
  deals_cancelled INTEGER DEFAULT 0,
  deals_refunded INTEGER DEFAULT 0,
  revenue_generated NUMERIC DEFAULT 0,
  churn_rate NUMERIC(5,2) DEFAULT 0,
  performance_score NUMERIC(5,2) DEFAULT 0,
  retention_score NUMERIC(5,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- FEATURE 5: GAMIFICATION
-- =============================================

-- Leaderboard Configuration
CREATE TABLE public.leaderboard_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  leaderboard_type TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  metric_type TEXT NOT NULL,
  period_type TEXT NOT NULL,
  is_anonymized BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  visibility_roles TEXT[] DEFAULT ARRAY['admin', 'sales'],
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Badges Definition
CREATE TABLE public.badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  badge_type badge_type NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  icon_url TEXT,
  criteria JSONB,
  points_value INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- User Badges (Earned)
CREATE TABLE public.user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ DEFAULT now(),
  period_reference TEXT,
  achievement_data JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, badge_id, period_reference)
);

-- Milestone Rewards
CREATE TABLE public.milestone_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  milestone_type TEXT NOT NULL,
  threshold_value NUMERIC NOT NULL,
  reward_type TEXT NOT NULL CHECK (reward_type IN ('bonus', 'badge', 'points', 'custom')),
  reward_value NUMERIC,
  badge_id UUID REFERENCES public.badges(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- User Milestone Progress
CREATE TABLE public.user_milestone_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  milestone_id UUID NOT NULL REFERENCES public.milestone_rewards(id) ON DELETE CASCADE,
  current_value NUMERIC DEFAULT 0,
  achieved BOOLEAN DEFAULT false,
  achieved_at TIMESTAMPTZ,
  reward_claimed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, milestone_id)
);

-- Gamification Settings
CREATE TABLE public.gamification_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value JSONB DEFAULT '{}',
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- AUDIT LOG FOR ALL INCENTIVE ACTIONS
-- =============================================

CREATE TABLE public.incentive_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  actor_id UUID NOT NULL,
  old_values JSONB,
  new_values JSONB,
  reason TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- ENABLE RLS ON ALL TABLES
-- =============================================

ALTER TABLE public.sales_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_incentive_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_incentive_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_member_distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.period_incentive_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.period_incentive_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_incentive_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incentive_analytics_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestone_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_milestone_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gamification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incentive_audit_logs ENABLE ROW LEVEL SECURITY;

-- =============================================
-- RLS POLICIES
-- =============================================

-- Sales Teams - Admins can manage, members can view their own
CREATE POLICY "Admins can manage sales teams" ON public.sales_teams FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Team members can view their teams" ON public.sales_teams FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.sales_team_members WHERE team_id = id AND user_id = auth.uid())
);

-- Team Members
CREATE POLICY "Admins can manage team members" ON public.sales_team_members FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can view their team membership" ON public.sales_team_members FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Team leads can view their team" ON public.sales_team_members FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.sales_teams WHERE id = team_id AND team_lead_id = auth.uid())
);

-- Team Incentive Rules
CREATE POLICY "Admins can manage team incentive rules" ON public.team_incentive_rules FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Team members can view their rules" ON public.team_incentive_rules FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.sales_team_members WHERE team_id = team_incentive_rules.team_id AND user_id = auth.uid())
);

-- Team Incentive Records
CREATE POLICY "Admins can manage team incentive records" ON public.team_incentive_records FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Team members can view their records" ON public.team_incentive_records FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.sales_team_members WHERE team_id = team_incentive_records.team_id AND user_id = auth.uid())
);

-- Team Member Distributions
CREATE POLICY "Admins can manage distributions" ON public.team_member_distributions FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can view their distributions" ON public.team_member_distributions FOR SELECT USING (user_id = auth.uid());

-- Period Incentive Rules
CREATE POLICY "Admins can manage period rules" ON public.period_incentive_rules FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Authenticated can view period rules" ON public.period_incentive_rules FOR SELECT TO authenticated USING (true);

-- Period Incentive Records
CREATE POLICY "Admins can manage period records" ON public.period_incentive_records FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can view their period records" ON public.period_incentive_records FOR SELECT USING (user_id = auth.uid());

-- AI Suggestions
CREATE POLICY "Admins can manage AI suggestions" ON public.ai_incentive_suggestions FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Analytics Snapshots
CREATE POLICY "Admins can view all analytics" ON public.incentive_analytics_snapshots FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can view their analytics" ON public.incentive_analytics_snapshots FOR SELECT USING (user_id = auth.uid());

-- Leaderboard Config
CREATE POLICY "Admins can manage leaderboards" ON public.leaderboard_config FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Authenticated can view leaderboards" ON public.leaderboard_config FOR SELECT TO authenticated USING (true);

-- Badges
CREATE POLICY "Admins can manage badges" ON public.badges FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Authenticated can view badges" ON public.badges FOR SELECT TO authenticated USING (true);

-- User Badges
CREATE POLICY "Admins can manage user badges" ON public.user_badges FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can view their badges" ON public.user_badges FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Authenticated can view all badges for leaderboard" ON public.user_badges FOR SELECT TO authenticated USING (true);

-- Milestone Rewards
CREATE POLICY "Admins can manage milestones" ON public.milestone_rewards FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Authenticated can view milestones" ON public.milestone_rewards FOR SELECT TO authenticated USING (true);

-- User Milestone Progress
CREATE POLICY "Admins can manage progress" ON public.user_milestone_progress FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can view their progress" ON public.user_milestone_progress FOR SELECT USING (user_id = auth.uid());

-- Gamification Settings
CREATE POLICY "Admins can manage gamification settings" ON public.gamification_settings FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Authenticated can view settings" ON public.gamification_settings FOR SELECT TO authenticated USING (true);

-- Audit Logs
CREATE POLICY "Admins can view audit logs" ON public.incentive_audit_logs FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert audit logs" ON public.incentive_audit_logs FOR INSERT TO authenticated WITH CHECK (true);

-- =============================================
-- UPDATE TRIGGERS
-- =============================================

CREATE TRIGGER update_sales_teams_updated_at BEFORE UPDATE ON public.sales_teams FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_team_incentive_rules_updated_at BEFORE UPDATE ON public.team_incentive_rules FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_team_incentive_records_updated_at BEFORE UPDATE ON public.team_incentive_records FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_period_incentive_rules_updated_at BEFORE UPDATE ON public.period_incentive_rules FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_period_incentive_records_updated_at BEFORE UPDATE ON public.period_incentive_records FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_ai_incentive_suggestions_updated_at BEFORE UPDATE ON public.ai_incentive_suggestions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_leaderboard_config_updated_at BEFORE UPDATE ON public.leaderboard_config FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_badges_updated_at BEFORE UPDATE ON public.badges FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_milestone_rewards_updated_at BEFORE UPDATE ON public.milestone_rewards FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_user_milestone_progress_updated_at BEFORE UPDATE ON public.user_milestone_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_gamification_settings_updated_at BEFORE UPDATE ON public.gamification_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- INSERT DEFAULT DATA
-- =============================================

-- Default Leaderboards
INSERT INTO public.leaderboard_config (leaderboard_type, name, description, metric_type, period_type) VALUES
('daily_calls', 'Daily Calls Leaderboard', 'Top performers by daily call volume', 'calls', 'daily'),
('monthly_revenue', 'Monthly Revenue Leaderboard', 'Top performers by monthly revenue', 'revenue', 'monthly'),
('quarterly_incentive', 'Quarterly Incentive Leaderboard', 'Top earners by quarterly incentives', 'incentive', 'quarterly'),
('team_performance', 'Team Performance Leaderboard', 'Top performing teams', 'team_revenue', 'monthly');

-- Default Badges
INSERT INTO public.badges (badge_type, name, description, points_value, criteria) VALUES
('top_closer', 'Top Closer', 'Awarded to the sales executive with the highest closure rate', 100, '{"min_closures": 10, "period": "monthly"}'),
('consistency_star', 'Consistency Star', 'Maintained above-target performance for 3 consecutive months', 150, '{"consecutive_months": 3}'),
('team_player', 'Team Player', 'Contributed to team target achievement', 50, '{"team_contribution": true}'),
('milestone', 'First Million', 'Reached ₹10L in monthly revenue', 200, '{"revenue_threshold": 1000000}');

-- Default Gamification Settings
INSERT INTO public.gamification_settings (setting_key, setting_value, description) VALUES
('leaderboards_enabled', '{"enabled": true, "anonymized": false}', 'Enable/disable leaderboards'),
('badges_enabled', '{"enabled": true}', 'Enable/disable badge system'),
('milestones_enabled', '{"enabled": true}', 'Enable/disable milestone rewards'),
('team_incentives_enabled', '{"enabled": true}', 'Enable/disable team-based incentives'),
('ai_optimization_enabled', '{"enabled": true, "auto_apply": false}', 'Enable/disable AI incentive optimization');

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.team_incentive_records;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_badges;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_milestone_progress;