
-- Fix the check constraint on ai_access_audit to include all action_type values used by triggers
ALTER TABLE public.ai_access_audit 
  DROP CONSTRAINT IF EXISTS ai_access_audit_action_type_check;

ALTER TABLE public.ai_access_audit 
  ADD CONSTRAINT ai_access_audit_action_type_check 
  CHECK (action_type = ANY (ARRAY[
    'access_granted',
    'access_revoked', 
    'limit_changed', 
    'role_ai_changed',
    'role_ai_granted',
    'role_ai_revoked',
    'usage_exceeded'
  ]));
