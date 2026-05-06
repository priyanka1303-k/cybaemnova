-- 1. Extend ticket_status enum with the missing ITSM statuses
ALTER TYPE public.ticket_status ADD VALUE IF NOT EXISTS 'assigned';
ALTER TYPE public.ticket_status ADD VALUE IF NOT EXISTS 'on_hold';

-- 2. Add ITSM columns to support_tickets
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS category_id uuid,
  ADD COLUMN IF NOT EXISTS subcategory text,
  ADD COLUMN IF NOT EXISTS contact_person_name text,
  ADD COLUMN IF NOT EXISTS contact_person_phone text,
  ADD COLUMN IF NOT EXISTS contact_person_email text,
  ADD COLUMN IF NOT EXISTS escalation_level smallint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS first_response_at timestamptz,
  ADD COLUMN IF NOT EXISTS response_sla_hours integer DEFAULT 4,
  ADD COLUMN IF NOT EXISTS response_breached boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS asset_id uuid,
  ADD COLUMN IF NOT EXISTS amc_contract_id uuid,
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'web',
  ADD COLUMN IF NOT EXISTS due_date timestamptz,
  ADD COLUMN IF NOT EXISTS is_archived boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_tickets_assigned_to ON public.support_tickets(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON public.support_tickets(priority);
CREATE INDEX IF NOT EXISTS idx_tickets_tenant ON public.support_tickets(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tickets_archived ON public.support_tickets(is_archived);
CREATE INDEX IF NOT EXISTS idx_tickets_asset ON public.support_tickets(asset_id);

-- 3. Ticket categories master
CREATE TABLE IF NOT EXISTS public.ticket_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL DEFAULT get_user_tenant_id(auth.uid()),
  name text NOT NULL,
  parent_id uuid REFERENCES public.ticket_categories(id) ON DELETE SET NULL,
  default_priority public.ticket_priority NOT NULL DEFAULT 'medium',
  default_sla_hours integer NOT NULL DEFAULT 24,
  default_response_hours integer NOT NULL DEFAULT 4,
  is_active boolean NOT NULL DEFAULT true,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, name, parent_id)
);

ALTER TABLE public.ticket_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_ticket_categories_select" ON public.ticket_categories
  FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "managers_manage_ticket_categories" ON public.ticket_categories
  FOR ALL USING (
    tenant_id = get_user_tenant_id() AND (
      has_role(auth.uid(), 'admin'::app_role)
      OR has_role(auth.uid(), 'tenant_admin'::app_role)
      OR has_role(auth.uid(), 'it_manager'::app_role)
      OR has_role(auth.uid(), 'operations_manager'::app_role)
    )
  ) WITH CHECK (tenant_id = get_user_tenant_id());

-- 4. Ticket attachments
CREATE TABLE IF NOT EXISTS public.ticket_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL DEFAULT get_user_tenant_id(auth.uid()),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_path text NOT NULL,
  file_size bigint,
  mime_type text,
  uploaded_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ticket_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ticket_attachments_select" ON public.ticket_attachments
  FOR SELECT USING (
    tenant_id = get_user_tenant_id()
    AND EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_attachments.ticket_id
        AND (
          has_role(auth.uid(), 'admin'::app_role)
          OR has_role(auth.uid(), 'it_manager'::app_role)
          OR has_role(auth.uid(), 'operations_manager'::app_role)
          OR t.raised_by = auth.uid()
          OR t.assigned_to = auth.uid()
        )
    )
  );

CREATE POLICY "ticket_attachments_insert" ON public.ticket_attachments
  FOR INSERT WITH CHECK (
    tenant_id = get_user_tenant_id()
    AND uploaded_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_attachments.ticket_id
        AND (
          has_role(auth.uid(), 'admin'::app_role)
          OR has_role(auth.uid(), 'it_manager'::app_role)
          OR t.raised_by = auth.uid()
          OR t.assigned_to = auth.uid()
        )
    )
  );

CREATE POLICY "ticket_attachments_delete" ON public.ticket_attachments
  FOR DELETE USING (
    tenant_id = get_user_tenant_id()
    AND (uploaded_by = auth.uid() OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'it_manager'::app_role))
  );

CREATE INDEX IF NOT EXISTS idx_ticket_attachments_ticket ON public.ticket_attachments(ticket_id);

-- 5. Ticket-Asset junction (many-to-many)
CREATE TABLE IF NOT EXISTS public.ticket_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL DEFAULT get_user_tenant_id(auth.uid()),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  asset_id uuid NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ticket_id, asset_id)
);

ALTER TABLE public.ticket_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ticket_assets_select" ON public.ticket_assets
  FOR SELECT USING (tenant_id = get_user_tenant_id());

CREATE POLICY "ticket_assets_modify" ON public.ticket_assets
  FOR ALL USING (
    tenant_id = get_user_tenant_id() AND (
      has_role(auth.uid(), 'admin'::app_role)
      OR has_role(auth.uid(), 'it_manager'::app_role)
      OR has_role(auth.uid(), 'operations_manager'::app_role)
      OR EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_assets.ticket_id AND (t.assigned_to = auth.uid() OR t.raised_by = auth.uid()))
    )
  ) WITH CHECK (tenant_id = get_user_tenant_id());

CREATE INDEX IF NOT EXISTS idx_ticket_assets_ticket ON public.ticket_assets(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ticket_assets_asset ON public.ticket_assets(asset_id);

-- 6. Expand the manager visibility on support_tickets so it_manager/operations_manager can see all
DROP POLICY IF EXISTS "Users can view own tickets" ON public.support_tickets;
CREATE POLICY "Users can view tickets in scope" ON public.support_tickets
  FOR SELECT USING (
    tenant_id = get_user_tenant_id() AND (
      has_role(auth.uid(), 'admin'::app_role)
      OR has_role(auth.uid(), 'tenant_admin'::app_role)
      OR has_role(auth.uid(), 'it_manager'::app_role)
      OR has_role(auth.uid(), 'operations_manager'::app_role)
      OR raised_by = auth.uid()
      OR assigned_to = auth.uid()
    )
  );

CREATE POLICY "Engineers can update their tickets" ON public.support_tickets
  FOR UPDATE USING (
    tenant_id = get_user_tenant_id() AND (
      assigned_to = auth.uid()
      OR has_role(auth.uid(), 'admin'::app_role)
      OR has_role(auth.uid(), 'it_manager'::app_role)
      OR has_role(auth.uid(), 'operations_manager'::app_role)
    )
  );

CREATE POLICY "Staff can insert tickets" ON public.support_tickets
  FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id() AND raised_by = auth.uid());

-- 7. Auto-update updated_at on tickets
DROP TRIGGER IF EXISTS update_support_tickets_updated_at ON public.support_tickets;
CREATE TRIGGER update_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_ticket_categories_updated_at ON public.ticket_categories;
CREATE TRIGGER update_ticket_categories_updated_at
  BEFORE UPDATE ON public.ticket_categories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 8. Storage bucket for ticket attachments
INSERT INTO storage.buckets (id, name, public)
VALUES ('ticket-attachments', 'ticket-attachments', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "ticket_attachments_storage_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'ticket-attachments');

CREATE POLICY "ticket_attachments_storage_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'ticket-attachments' AND owner = auth.uid());

CREATE POLICY "ticket_attachments_storage_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'ticket-attachments' AND owner = auth.uid());