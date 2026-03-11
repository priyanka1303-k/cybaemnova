
-- Purchase approval history table
CREATE TABLE public.purchase_approval_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  purchase_request_id UUID REFERENCES public.purchase_requests(id) ON DELETE CASCADE NOT NULL,
  action TEXT NOT NULL, -- 'submitted', 'reviewed', 'approved', 'rejected', 'ordered', 'delivered', 'closed'
  from_status TEXT,
  to_status TEXT NOT NULL,
  performed_by UUID REFERENCES auth.users(id) NOT NULL,
  comments TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.purchase_approval_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "purchase_approval_history_select" ON public.purchase_approval_history
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "purchase_approval_history_insert" ON public.purchase_approval_history
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE INDEX idx_pah_request ON public.purchase_approval_history(purchase_request_id);
CREATE INDEX idx_pah_performed_by ON public.purchase_approval_history(performed_by);
