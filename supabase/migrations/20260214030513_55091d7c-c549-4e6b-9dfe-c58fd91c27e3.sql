
DROP FUNCTION IF EXISTS public.check_tenant_user_limit(uuid);

CREATE OR REPLACE FUNCTION public.check_plan_feature_access(
  _tenant_id uuid, _feature_key text
) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.feature_flags ff
    CROSS JOIN public.tenants t
    WHERE t.id = _tenant_id AND ff.feature_key = _feature_key
      AND (
        (t.plan::text IN ('starter', 'free') AND ff.starter_enabled)
        OR (t.plan::text IN ('growth', 'professional') AND ff.growth_enabled)
        OR (t.plan::text = 'enterprise' AND ff.enterprise_enabled)
        OR (t.plan::text = 'trial' AND ff.growth_enabled)
      )
  );
$$;

CREATE FUNCTION public.check_tenant_user_limit(_tenant_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _max_users int; _active_count int; _plan text; _status text; _trial_expires timestamptz;
BEGIN
  SELECT user_limit, plan::text, status::text, trial_expires_at INTO _max_users, _plan, _status, _trial_expires
  FROM public.tenants WHERE id = _tenant_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('allowed', false, 'reason', 'Tenant not found'); END IF;
  IF _status IN ('suspended', 'cancelled', 'locked') THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Subscription is ' || _status, 'status', _status);
  END IF;
  IF _status = 'trial' AND _trial_expires IS NOT NULL AND _trial_expires < now() THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Trial has expired', 'status', 'trial_expired');
  END IF;
  SELECT COUNT(*) INTO _active_count FROM public.tenant_memberships WHERE tenant_id = _tenant_id AND is_active = true;
  IF _active_count >= _max_users THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'User limit reached', 'current_users', _active_count, 'max_users', _max_users, 'plan', _plan);
  END IF;
  RETURN jsonb_build_object('allowed', true, 'current_users', _active_count, 'max_users', _max_users, 'plan', _plan);
END;
$$;
