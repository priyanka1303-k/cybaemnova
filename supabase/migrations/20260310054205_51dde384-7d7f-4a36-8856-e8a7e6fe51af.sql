
-- 1. Add new prospect statuses to the enum
ALTER TYPE public.prospect_status ADD VALUE IF NOT EXISTS 'contacted';
ALTER TYPE public.prospect_status ADD VALUE IF NOT EXISTS 'mail_sent';
ALTER TYPE public.prospect_status ADD VALUE IF NOT EXISTS 'follow_up_required';
ALTER TYPE public.prospect_status ADD VALUE IF NOT EXISTS 'meeting_scheduled';
ALTER TYPE public.prospect_status ADD VALUE IF NOT EXISTS 'proposal_sent';

-- 2. Add service_category column to prospects
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS service_category text;

-- 3. Create prospect_assignments table for multi-user assignment
CREATE TABLE IF NOT EXISTS public.prospect_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES public.prospects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES public.profiles(id),
  assigned_at timestamptz NOT NULL DEFAULT now(),
  tenant_id uuid,
  UNIQUE(prospect_id, user_id)
);

ALTER TABLE public.prospect_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for prospect_assignments"
  ON public.prospect_assignments
  FOR ALL
  TO authenticated
  USING (tenant_id = (public.get_user_tenant_id(auth.uid())))
  WITH CHECK (tenant_id = (public.get_user_tenant_id(auth.uid())));
