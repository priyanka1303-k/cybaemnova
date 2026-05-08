-- Soft-delete columns
ALTER TABLE public.gst_invoices
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid,
  ADD COLUMN IF NOT EXISTS deletion_reason text;

ALTER TABLE public.quotations
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid,
  ADD COLUMN IF NOT EXISTS deletion_reason text;

ALTER TABLE public.sales_orders
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid,
  ADD COLUMN IF NOT EXISTS deletion_reason text;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='proforma_invoices') THEN
    EXECUTE 'ALTER TABLE public.proforma_invoices ADD COLUMN IF NOT EXISTS deleted_at timestamptz, ADD COLUMN IF NOT EXISTS deleted_by uuid, ADD COLUMN IF NOT EXISTS deletion_reason text';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='credit_notes') THEN
    EXECUTE 'ALTER TABLE public.credit_notes ADD COLUMN IF NOT EXISTS deleted_at timestamptz, ADD COLUMN IF NOT EXISTS deleted_by uuid, ADD COLUMN IF NOT EXISTS deletion_reason text';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_gst_inv_deleted_at ON public.gst_invoices (deleted_at);
CREATE INDEX IF NOT EXISTS idx_quotations_deleted_at ON public.quotations (deleted_at);
CREATE INDEX IF NOT EXISTS idx_sales_orders_deleted_at ON public.sales_orders (deleted_at);

-- Helper: detect tenant admin / founder for hard-delete privileges
CREATE OR REPLACE FUNCTION public.can_hard_delete_finance(_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = _uid
      AND ur.role::text IN ('admin','tenant_admin','founder','super_admin')
  );
$$;

-- Soft-delete RLS for gst_invoices: allow finance staff to update deleted_at on any draft/sent
DROP POLICY IF EXISTS "gi_softdelete_finance" ON public.gst_invoices;
CREATE POLICY "gi_softdelete_finance"
ON public.gst_invoices
FOR UPDATE
TO authenticated
USING (
  tenant_id = current_user_tenant_id()
  AND is_finance_staff(auth.uid())
)
WITH CHECK (
  tenant_id = current_user_tenant_id()
  AND is_finance_staff(auth.uid())
);

-- Hard-delete: replace existing draft-only delete policy with admin-only on already-soft-deleted rows
DROP POLICY IF EXISTS "gi_delete_finance" ON public.gst_invoices;
CREATE POLICY "gi_harddelete_admin"
ON public.gst_invoices
FOR DELETE
TO authenticated
USING (
  tenant_id = current_user_tenant_id()
  AND deleted_at IS NOT NULL
  AND public.can_hard_delete_finance(auth.uid())
);

-- Audit table for document actions
CREATE TABLE IF NOT EXISTS public.document_action_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  doc_type text NOT NULL,
  doc_id uuid NOT NULL,
  action text NOT NULL, -- print | pdf_download | pdf_preview | email | whatsapp | share_link | edit | soft_delete | restore | hard_delete | duplicate | bulk_export | bulk_email | bulk_archive | bulk_delete
  performed_by uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_doc_action_log_tenant ON public.document_action_log (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doc_action_log_doc ON public.document_action_log (doc_type, doc_id, created_at DESC);

ALTER TABLE public.document_action_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "dal_select_tenant" ON public.document_action_log;
CREATE POLICY "dal_select_tenant" ON public.document_action_log
FOR SELECT TO authenticated
USING (tenant_id = current_user_tenant_id());

DROP POLICY IF EXISTS "dal_insert_tenant" ON public.document_action_log;
CREATE POLICY "dal_insert_tenant" ON public.document_action_log
FOR INSERT TO authenticated
WITH CHECK (tenant_id = current_user_tenant_id() AND performed_by = auth.uid());