-- Drop existing function with conflicting return type
DROP FUNCTION IF EXISTS public.check_ai_usage_limit(uuid);

-- 1. AI Role Access table (Role-level AI permissions)
CREATE TABLE IF NOT EXISTS public.ai_role_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  role_key TEXT NOT NULL,
  ai_prospecting_enabled BOOLEAN DEFAULT FALSE,
  ai_research_enabled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  UNIQUE(tenant_id, role_key)
);

-- 2. AI Team Access table (Team-level AI permissions)
CREATE TABLE IF NOT EXISTS public.ai_team_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  team_id UUID NOT NULL,
  ai_prospecting_enabled BOOLEAN DEFAULT FALSE,
  ai_research_enabled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  UNIQUE(tenant_id, team_id)
);

-- 3. Enable RLS on new tables
ALTER TABLE public.ai_role_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_team_access ENABLE ROW LEVEL SECURITY;

-- 4. Drop existing policies if they exist
DROP POLICY IF EXISTS "Admins can manage AI role access" ON public.ai_role_access;
DROP POLICY IF EXISTS "Users can view AI role access" ON public.ai_role_access;
DROP POLICY IF EXISTS "Admins can manage AI team access" ON public.ai_team_access;
DROP POLICY IF EXISTS "Users can view AI team access" ON public.ai_team_access;

-- 5. RLS Policies for ai_role_access
CREATE POLICY "Admins can manage AI role access"
  ON public.ai_role_access FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

CREATE POLICY "Users can view AI role access"
  ON public.ai_role_access FOR SELECT
  TO authenticated
  USING (true);

-- 6. RLS Policies for ai_team_access
CREATE POLICY "Admins can manage AI team access"
  ON public.ai_team_access FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

CREATE POLICY "Users can view AI team access"
  ON public.ai_team_access FOR SELECT
  TO authenticated
  USING (true);

-- 7. Insert default role access (all disabled by default except admin)
INSERT INTO public.ai_role_access (role_key, ai_prospecting_enabled, ai_research_enabled)
VALUES 
  ('admin', true, true),
  ('branch_manager', false, false),
  ('sales_executive', false, false),
  ('delivery', false, false),
  ('client', false, false)
ON CONFLICT (tenant_id, role_key) DO NOTHING;

-- 8. Create helper function to check AI access with SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.check_ai_access(
  p_user_id UUID,
  p_access_type TEXT -- 'ai_prospecting' or 'ai_research'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_user_access BOOLEAN;
  v_role_access BOOLEAN;
  v_team_access BOOLEAN;
BEGIN
  -- 1. Check individual user access (highest priority)
  SELECT CASE 
    WHEN p_access_type = 'ai_prospecting' THEN ai_prospecting_enabled
    WHEN p_access_type = 'ai_research' THEN ai_research_enabled
    ELSE FALSE
  END INTO v_user_access
  FROM ai_user_access
  WHERE user_id = p_user_id;
  
  IF v_user_access = TRUE THEN
    RETURN TRUE;
  END IF;

  -- 2. Get user's role
  SELECT role INTO v_role
  FROM user_roles
  WHERE user_id = p_user_id
  LIMIT 1;
  
  IF v_role IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Admin always has access
  IF v_role = 'admin' THEN
    RETURN TRUE;
  END IF;

  -- 3. Check role-level access
  SELECT CASE 
    WHEN p_access_type = 'ai_prospecting' THEN ai_prospecting_enabled
    WHEN p_access_type = 'ai_research' THEN ai_research_enabled
    ELSE FALSE
  END INTO v_role_access
  FROM ai_role_access
  WHERE role_key = v_role;
  
  IF v_role_access = TRUE THEN
    RETURN TRUE;
  END IF;

  -- 4. Check team-level access
  SELECT CASE 
    WHEN p_access_type = 'ai_prospecting' THEN ta.ai_prospecting_enabled
    WHEN p_access_type = 'ai_research' THEN ta.ai_research_enabled
    ELSE FALSE
  END INTO v_team_access
  FROM ai_team_access ta
  INNER JOIN team_members tm ON tm.team_id = ta.team_id
  WHERE tm.user_id = p_user_id
  LIMIT 1;
  
  IF v_team_access = TRUE THEN
    RETURN TRUE;
  END IF;

  -- Explicitly denied user access takes precedence 
  IF v_user_access = FALSE THEN
    RETURN FALSE;
  END IF;

  RETURN FALSE;
END;
$$;

-- 9. Create function to check AI usage limits (returning JSON)
CREATE OR REPLACE FUNCTION public.get_ai_usage_status(
  p_user_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit RECORD;
  v_role TEXT;
  v_today DATE := CURRENT_DATE;
  v_month_start DATE := date_trunc('month', CURRENT_DATE)::DATE;
BEGIN
  -- Get user role
  SELECT role INTO v_role
  FROM user_roles
  WHERE user_id = p_user_id
  LIMIT 1;

  -- Check user-specific limit first
  SELECT * INTO v_limit
  FROM ai_usage_limits
  WHERE user_id = p_user_id
    AND is_active = TRUE
  LIMIT 1;

  -- If no user limit, check role limit
  IF v_limit IS NULL AND v_role IS NOT NULL THEN
    SELECT * INTO v_limit
    FROM ai_usage_limits
    WHERE role_key = v_role
      AND limit_type = 'role'
      AND is_active = TRUE
    LIMIT 1;
  END IF;

  -- If no limit found, return unlimited
  IF v_limit IS NULL THEN
    RETURN json_build_object(
      'allowed', TRUE,
      'daily_remaining', 999999,
      'monthly_remaining', 999999,
      'is_hot_lead_priority', FALSE
    );
  END IF;

  -- Reset daily usage if needed
  IF v_limit.last_reset_date IS NULL OR v_limit.last_reset_date < v_today THEN
    UPDATE ai_usage_limits
    SET current_daily_usage = 0,
        last_reset_date = v_today
    WHERE id = v_limit.id;
    v_limit.current_daily_usage := 0;
  END IF;

  -- Reset monthly usage if needed
  IF v_limit.last_monthly_reset IS NULL OR v_limit.last_monthly_reset < v_month_start THEN
    UPDATE ai_usage_limits
    SET current_monthly_usage = 0,
        last_monthly_reset = v_month_start
    WHERE id = v_limit.id;
    v_limit.current_monthly_usage := 0;
  END IF;

  RETURN json_build_object(
    'allowed', (
      v_limit.current_daily_usage < v_limit.daily_ai_requests AND
      v_limit.current_monthly_usage < v_limit.monthly_ai_credits
    ),
    'daily_remaining', GREATEST(0, v_limit.daily_ai_requests - COALESCE(v_limit.current_daily_usage, 0)),
    'monthly_remaining', GREATEST(0, v_limit.monthly_ai_credits - COALESCE(v_limit.current_monthly_usage, 0)),
    'daily_limit', v_limit.daily_ai_requests,
    'monthly_limit', v_limit.monthly_ai_credits,
    'is_hot_lead_priority', COALESCE(v_limit.priority_for_hot_leads, FALSE)
  );
END;
$$;

-- 10. Create function to increment AI usage
CREATE OR REPLACE FUNCTION public.increment_ai_usage(
  p_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  -- Get user role
  SELECT role INTO v_role
  FROM user_roles
  WHERE user_id = p_user_id
  LIMIT 1;

  -- Update user-specific limit if exists
  UPDATE ai_usage_limits
  SET current_daily_usage = COALESCE(current_daily_usage, 0) + 1,
      current_monthly_usage = COALESCE(current_monthly_usage, 0) + 1,
      updated_at = now()
  WHERE user_id = p_user_id
    AND is_active = TRUE;
  
  IF FOUND THEN
    RETURN TRUE;
  END IF;

  -- Update role limit if exists
  UPDATE ai_usage_limits
  SET current_daily_usage = COALESCE(current_daily_usage, 0) + 1,
      current_monthly_usage = COALESCE(current_monthly_usage, 0) + 1,
      updated_at = now()
  WHERE role_key = v_role
    AND limit_type = 'role'
    AND is_active = TRUE;

  RETURN TRUE;
END;
$$;

-- 11. Add trigger for AI role access audit logging
CREATE OR REPLACE FUNCTION public.log_ai_role_access_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    INSERT INTO public.ai_access_audit (
      action_type, 
      target_type, 
      target_role_key, 
      actor_id, 
      old_values, 
      new_values
    ) VALUES (
      CASE TG_OP
        WHEN 'INSERT' THEN 'role_ai_granted'
        WHEN 'UPDATE' THEN 'role_ai_changed'
        WHEN 'DELETE' THEN 'role_ai_revoked'
      END,
      'role',
      COALESCE(NEW.role_key, OLD.role_key),
      auth.uid(),
      CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN jsonb_build_object(
        'ai_prospecting_enabled', OLD.ai_prospecting_enabled,
        'ai_research_enabled', OLD.ai_research_enabled
      ) ELSE NULL END,
      CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN jsonb_build_object(
        'ai_prospecting_enabled', NEW.ai_prospecting_enabled,
        'ai_research_enabled', NEW.ai_research_enabled
      ) ELSE NULL END
    );
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_ai_role_access_audit ON public.ai_role_access;
CREATE TRIGGER trg_ai_role_access_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.ai_role_access
  FOR EACH ROW EXECUTE FUNCTION public.log_ai_role_access_change();

-- 12. Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_ai_role_access_role ON public.ai_role_access(role_key);
CREATE INDEX IF NOT EXISTS idx_ai_team_access_team ON public.ai_team_access(team_id);
CREATE INDEX IF NOT EXISTS idx_ai_user_access_user ON public.ai_user_access(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_limits_user ON public.ai_usage_limits(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_limits_role ON public.ai_usage_limits(role_key);