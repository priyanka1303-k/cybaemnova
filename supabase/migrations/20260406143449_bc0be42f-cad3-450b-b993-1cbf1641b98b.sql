
-- PO Templates table
CREATE TABLE public.po_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id),
  name TEXT NOT NULL,
  template_type TEXT NOT NULL DEFAULT 'standard',
  description TEXT,
  structure JSONB DEFAULT '{}',
  html_content TEXT,
  is_default BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.po_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view po_templates in their tenant" ON public.po_templates
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Admins can manage po_templates" ON public.po_templates
  FOR ALL TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Add template_id and custom content columns to purchase_orders
ALTER TABLE public.purchase_orders 
  ADD COLUMN IF NOT EXISTS template_id UUID REFERENCES public.po_templates(id),
  ADD COLUMN IF NOT EXISTS template_type TEXT DEFAULT 'standard',
  ADD COLUMN IF NOT EXISTS custom_content TEXT,
  ADD COLUMN IF NOT EXISTS service_details JSONB,
  ADD COLUMN IF NOT EXISTS amc_details JSONB;
