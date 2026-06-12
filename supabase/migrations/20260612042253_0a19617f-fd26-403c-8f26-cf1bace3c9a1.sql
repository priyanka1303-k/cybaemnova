
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS end_user_id uuid REFERENCES public.portal_users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS company_admin_user_id uuid REFERENCES public.portal_users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_locked boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS locked_at timestamptz,
  ADD COLUMN IF NOT EXISTS locked_by uuid,
  ADD COLUMN IF NOT EXISTS locked_reason text;

CREATE INDEX IF NOT EXISTS idx_support_tickets_end_user_id ON public.support_tickets(end_user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_company_admin_user_id ON public.support_tickets(company_admin_user_id);
