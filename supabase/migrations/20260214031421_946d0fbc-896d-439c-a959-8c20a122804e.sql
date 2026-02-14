
-- 1. Auto-update active_users in tenant_subscriptions when memberships change
CREATE OR REPLACE FUNCTION public.sync_tenant_active_users()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _tenant_id uuid;
  _count int;
BEGIN
  -- Determine affected tenant_id
  IF TG_OP = 'DELETE' THEN
    _tenant_id := OLD.tenant_id;
  ELSE
    _tenant_id := NEW.tenant_id;
  END IF;

  -- Count active members
  SELECT COUNT(*) INTO _count
  FROM public.tenant_memberships
  WHERE tenant_id = _tenant_id AND is_active = true;

  -- Update subscription active_users
  UPDATE public.tenant_subscriptions
  SET active_users = _count, updated_at = now()
  WHERE tenant_id = _tenant_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_active_users ON public.tenant_memberships;
CREATE TRIGGER trg_sync_active_users
  AFTER INSERT OR UPDATE OR DELETE ON public.tenant_memberships
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_tenant_active_users();

-- 2. Grace period transition function (called by cron or manually)
CREATE OR REPLACE FUNCTION public.check_trial_expiry_and_grace()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Move expired trials to grace_period (3-day grace)
  UPDATE public.tenants
  SET status = 'past_due', is_read_only = false
  WHERE status = 'trial'
    AND trial_expires_at IS NOT NULL
    AND trial_expires_at < now();

  -- Lock tenants past grace period (trial_expires_at + 3 days)
  UPDATE public.tenants
  SET status = 'suspended', is_read_only = true
  WHERE status = 'past_due'
    AND trial_expires_at IS NOT NULL
    AND trial_expires_at + interval '3 days' < now();

  -- Suspend active subscriptions past their period end + grace_period_days
  UPDATE public.tenants t
  SET status = 'suspended', is_read_only = true
  FROM public.tenant_subscriptions ts
  WHERE t.id = ts.tenant_id
    AND t.status = 'active'
    AND ts.is_active = true
    AND ts.current_period_end IS NOT NULL
    AND ts.current_period_end + (COALESCE(ts.grace_period_days, 7) * interval '1 day') < now();
END;
$$;

-- 3. Downgrade protection check function
CREATE OR REPLACE FUNCTION public.check_downgrade_eligibility(
  _tenant_id uuid,
  _target_plan text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _active_users int;
  _max_users_for_plan int;
  _enterprise_features_used int;
  _growth_features_used int;
  _result jsonb;
BEGIN
  -- Count active users
  SELECT COUNT(*) INTO _active_users
  FROM public.tenant_memberships
  WHERE tenant_id = _tenant_id AND is_active = true;

  -- Set plan user limits
  _max_users_for_plan := CASE _target_plan
    WHEN 'starter' THEN 5
    WHEN 'growth' THEN 25
    WHEN 'professional' THEN 25
    WHEN 'enterprise' THEN 999
    ELSE 5
  END;

  -- Count enterprise features in use (via tenant_subscriptions addon_keys)
  SELECT COUNT(*) INTO _enterprise_features_used
  FROM public.feature_flags ff
  WHERE ff.enterprise_enabled = true
    AND ff.starter_enabled = false
    AND ff.growth_enabled = false
    AND ff.feature_key = ANY(
      SELECT unnest(addon_keys::text[])
      FROM public.tenant_subscriptions
      WHERE tenant_id = _tenant_id
    );

  -- Count growth features in use
  SELECT COUNT(*) INTO _growth_features_used
  FROM public.feature_flags ff
  WHERE ff.growth_enabled = true
    AND ff.starter_enabled = false
    AND ff.feature_key = ANY(
      SELECT unnest(addon_keys::text[])
      FROM public.tenant_subscriptions
      WHERE tenant_id = _tenant_id
    );

  _result := jsonb_build_object(
    'allowed', true,
    'active_users', _active_users,
    'max_users_for_plan', _max_users_for_plan,
    'enterprise_features_active', _enterprise_features_used,
    'growth_features_active', _growth_features_used,
    'warnings', '[]'::jsonb
  );

  -- Check user limit
  IF _active_users > _max_users_for_plan THEN
    _result := jsonb_set(_result, '{allowed}', 'false');
    _result := jsonb_set(_result, '{warnings}', 
      (_result->'warnings') || jsonb_build_array(
        format('You have %s active users but the %s plan allows only %s', _active_users, _target_plan, _max_users_for_plan)
      )
    );
  END IF;

  -- Check enterprise features
  IF _target_plan IN ('starter', 'growth', 'professional') AND _enterprise_features_used > 0 THEN
    _result := jsonb_set(_result, '{allowed}', 'false');
    _result := jsonb_set(_result, '{warnings}',
      (_result->'warnings') || jsonb_build_array(
        format('%s enterprise features are actively used and will be disabled', _enterprise_features_used)
      )
    );
  END IF;

  -- Check growth features for starter downgrade
  IF _target_plan = 'starter' AND _growth_features_used > 0 THEN
    _result := jsonb_set(_result, '{allowed}', 'false');
    _result := jsonb_set(_result, '{warnings}',
      (_result->'warnings') || jsonb_build_array(
        format('%s growth features are actively used and will be disabled', _growth_features_used)
      )
    );
  END IF;

  RETURN _result;
END;
$$;
