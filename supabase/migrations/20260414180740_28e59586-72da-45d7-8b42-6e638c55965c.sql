-- Add reconnect, permission, and soft-delete columns
ALTER TABLE public.social_accounts
  ADD COLUMN IF NOT EXISTS requires_reconnect boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_token_check timestamptz,
  ADD COLUMN IF NOT EXISTS error_message text,
  ADD COLUMN IF NOT EXISTS can_post boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS can_run_ads boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS permissions jsonb DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid;

-- Normalise existing connected accounts: they should be postable
UPDATE public.social_accounts
SET can_post = true
WHERE connection_status = 'connected';

-- Index for fast tenant + status lookups
CREATE INDEX IF NOT EXISTS idx_social_accounts_tenant_status
  ON public.social_accounts (tenant_id, connection_status);

-- Drop + recreate SELECT policy to hide soft-deleted rows
DROP POLICY IF EXISTS "social_accounts_tenant_select" ON public.social_accounts;
CREATE POLICY "social_accounts_tenant_select"
  ON public.social_accounts FOR SELECT
  USING (
    deleted_at IS NULL
    AND tenant_id IN (SELECT profiles.tenant_id FROM profiles WHERE profiles.id = auth.uid())
  );

-- Drop + recreate DELETE policy to hide soft-deleted rows
DROP POLICY IF EXISTS "social_accounts_tenant_delete" ON public.social_accounts;
CREATE POLICY "social_accounts_tenant_delete"
  ON public.social_accounts FOR DELETE
  USING (
    deleted_at IS NULL
    AND tenant_id IN (SELECT profiles.tenant_id FROM profiles WHERE profiles.id = auth.uid())
  );