-- =====================================================
-- QUOTATION GOVERNANCE & INVOICE STATUS TRACKING
-- Enterprise approval workflow, versioning, proforma
-- =====================================================

-- 1. Create approval status enum
CREATE TYPE public.quotation_approval_status AS ENUM (
  'draft',
  'pending_approval',
  'approved',
  'rejected',
  'sent_to_client',
  'revised',
  'expired',
  'converted'
);

-- 2. Quotation numbering configuration table
CREATE TABLE public.quotation_number_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  prefix TEXT DEFAULT 'QT',
  company_code TEXT DEFAULT 'CYB',
  include_year BOOLEAN DEFAULT true,
  year_format TEXT DEFAULT 'YYYY',
  separator TEXT DEFAULT '-',
  next_sequence INTEGER DEFAULT 1,
  min_digits INTEGER DEFAULT 4,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id)
);

-- 3. Discount approval matrix table
CREATE TABLE public.discount_approval_matrix (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  min_discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  max_discount_percent NUMERIC(5,2) NOT NULL,
  approver_role TEXT NOT NULL,
  auto_approve BOOLEAN DEFAULT false,
  requires_justification BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Quotation versions table
CREATE TABLE public.quotation_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id UUID NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  tenant_id UUID,
  snapshot_data JSONB NOT NULL,
  change_summary TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  is_current BOOLEAN DEFAULT false,
  UNIQUE(quotation_id, version_number)
);

-- 5. Quotation approvals table
CREATE TABLE public.quotation_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id UUID NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  version_number INTEGER,
  tenant_id UUID,
  approval_type TEXT NOT NULL, -- 'quotation', 'discount'
  requested_by UUID REFERENCES public.profiles(id),
  requested_at TIMESTAMPTZ DEFAULT now(),
  approver_id UUID REFERENCES public.profiles(id),
  approval_status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  discount_percent NUMERIC(5,2),
  original_amount NUMERIC(12,2),
  discounted_amount NUMERIC(12,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Proforma invoices table
CREATE TABLE public.proforma_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proforma_number SERIAL,
  tenant_id UUID,
  quotation_id UUID REFERENCES public.quotations(id),
  closure_id UUID REFERENCES public.closures(id),
  client_id UUID REFERENCES public.clients(id),
  business_name TEXT NOT NULL,
  contact_person TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  line_items JSONB DEFAULT '[]',
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(12,2) DEFAULT 0,
  tax_amount NUMERIC(12,2) DEFAULT 0,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency TEXT DEFAULT 'INR',
  proforma_owner_id UUID REFERENCES public.profiles(id),
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  share_with_client BOOLEAN DEFAULT false,
  shared_at TIMESTAMPTZ,
  shared_via TEXT,
  payment_link TEXT,
  payment_link_type TEXT, -- 'razorpay', 'stripe', 'upi', 'custom'
  payment_status TEXT DEFAULT 'pending', -- 'pending', 'partial', 'paid'
  payment_received NUMERIC(12,2) DEFAULT 0,
  notes TEXT,
  valid_till TIMESTAMPTZ,
  pdf_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 7. External invoice status tracking table (NO invoice creation in CRM)
CREATE TABLE public.external_invoice_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  closure_id UUID NOT NULL REFERENCES public.closures(id) ON DELETE CASCADE,
  proforma_id UUID REFERENCES public.proforma_invoices(id),
  invoice_generated BOOLEAN DEFAULT false,
  external_system TEXT, -- 'zoho_books', 'quickbooks', 'tally', 'other'
  external_invoice_number TEXT,
  external_invoice_date DATE,
  invoice_amount NUMERIC(12,2),
  currency TEXT DEFAULT 'INR',
  payment_status TEXT DEFAULT 'pending', -- 'pending', 'partial', 'paid'
  payment_received NUMERIC(12,2) DEFAULT 0,
  last_payment_date DATE,
  sync_status TEXT DEFAULT 'manual', -- 'manual', 'synced', 'error'
  last_sync_at TIMESTAMPTZ,
  sync_error TEXT,
  notes TEXT,
  updated_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(closure_id)
);

-- 8. Add new columns to quotations table
ALTER TABLE public.quotations 
ADD COLUMN IF NOT EXISTS approval_status TEXT DEFAULT 'draft',
ADD COLUMN IF NOT EXISTS formatted_number TEXT,
ADD COLUMN IF NOT EXISTS current_version INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS requires_approval BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS approval_required_reason TEXT,
ADD COLUMN IF NOT EXISTS discount_percent NUMERIC(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS discount_approved BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS discount_approved_by UUID REFERENCES public.profiles(id),
ADD COLUMN IF NOT EXISTS discount_approved_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS payment_link TEXT,
ADD COLUMN IF NOT EXISTS payment_link_type TEXT;

-- 9. Add company branding fields to organization_settings if needed
-- These will be stored via the existing settings mechanism

-- 10. Create function to generate quotation number
CREATE OR REPLACE FUNCTION public.generate_quotation_number()
RETURNS TRIGGER AS $$
DECLARE
  config RECORD;
  formatted_num TEXT;
  seq_num TEXT;
BEGIN
  -- Get config (use default if none exists)
  SELECT * INTO config FROM public.quotation_number_config 
  WHERE tenant_id = NEW.tenant_id OR tenant_id IS NULL
  LIMIT 1;
  
  IF config IS NULL THEN
    -- Create default config
    INSERT INTO public.quotation_number_config (tenant_id, prefix, company_code)
    VALUES (NEW.tenant_id, 'QT', 'CYB')
    RETURNING * INTO config;
  END IF;
  
  -- Format sequence number with leading zeros
  seq_num := lpad(config.next_sequence::TEXT, config.min_digits, '0');
  
  -- Build formatted number
  formatted_num := config.prefix || config.separator || config.company_code;
  
  IF config.include_year THEN
    formatted_num := formatted_num || config.separator || to_char(now(), config.year_format);
  END IF;
  
  formatted_num := formatted_num || config.separator || seq_num;
  
  -- Set the formatted number
  NEW.formatted_number := formatted_num;
  
  -- Increment sequence
  UPDATE public.quotation_number_config 
  SET next_sequence = next_sequence + 1, updated_at = now()
  WHERE id = config.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 11. Create trigger for auto-generating quotation number
DROP TRIGGER IF EXISTS trigger_generate_quotation_number ON public.quotations;
CREATE TRIGGER trigger_generate_quotation_number
  BEFORE INSERT ON public.quotations
  FOR EACH ROW
  EXECUTE FUNCTION public.generate_quotation_number();

-- 12. Function to check if discount requires approval
CREATE OR REPLACE FUNCTION public.check_discount_approval(
  p_tenant_id UUID,
  p_discount_percent NUMERIC
)
RETURNS TABLE (
  requires_approval BOOLEAN,
  approver_role TEXT,
  auto_approve BOOLEAN,
  requires_justification BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    NOT COALESCE(dam.auto_approve, false) AS requires_approval,
    dam.approver_role,
    COALESCE(dam.auto_approve, false),
    COALESCE(dam.requires_justification, false)
  FROM public.discount_approval_matrix dam
  WHERE (dam.tenant_id = p_tenant_id OR dam.tenant_id IS NULL)
    AND p_discount_percent >= dam.min_discount_percent
    AND p_discount_percent <= dam.max_discount_percent
  ORDER BY dam.max_discount_percent ASC
  LIMIT 1;
  
  -- If no rule found, assume requires admin approval
  IF NOT FOUND THEN
    RETURN QUERY SELECT true, 'admin'::TEXT, false, false;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 13. Function to create quotation version
CREATE OR REPLACE FUNCTION public.create_quotation_version()
RETURNS TRIGGER AS $$
DECLARE
  new_version INTEGER;
BEGIN
  -- Only create version if key fields changed
  IF OLD.amount IS DISTINCT FROM NEW.amount 
     OR OLD.discount_amount IS DISTINCT FROM NEW.discount_amount
     OR OLD.total_amount IS DISTINCT FROM NEW.total_amount
     OR OLD.line_items::TEXT IS DISTINCT FROM NEW.line_items::TEXT
     OR OLD.services::TEXT IS DISTINCT FROM NEW.services::TEXT THEN
    
    -- Get next version number
    SELECT COALESCE(MAX(version_number), 0) + 1 INTO new_version
    FROM public.quotation_versions
    WHERE quotation_id = NEW.id;
    
    -- Mark old versions as not current
    UPDATE public.quotation_versions 
    SET is_current = false 
    WHERE quotation_id = NEW.id;
    
    -- Create new version
    INSERT INTO public.quotation_versions (
      quotation_id,
      version_number,
      tenant_id,
      snapshot_data,
      change_summary,
      created_by,
      is_current
    ) VALUES (
      NEW.id,
      new_version,
      NEW.tenant_id,
      jsonb_build_object(
        'amount', NEW.amount,
        'discount_amount', NEW.discount_amount,
        'discount_percent', NEW.discount_percent,
        'tax_amount', NEW.tax_amount,
        'total_amount', NEW.total_amount,
        'line_items', NEW.line_items,
        'services', NEW.services,
        'valid_till', NEW.valid_till
      ),
      'Price or items updated',
      (SELECT auth.uid()),
      true
    );
    
    -- Update current version on quotation
    NEW.current_version := new_version;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 14. Create trigger for versioning
DROP TRIGGER IF EXISTS trigger_create_quotation_version ON public.quotations;
CREATE TRIGGER trigger_create_quotation_version
  BEFORE UPDATE ON public.quotations
  FOR EACH ROW
  EXECUTE FUNCTION public.create_quotation_version();

-- 15. Insert default discount approval matrix
INSERT INTO public.discount_approval_matrix (min_discount_percent, max_discount_percent, approver_role, auto_approve, requires_justification) VALUES
(0, 5, 'sales_executive', true, false),
(5.01, 10, 'branch_manager', false, true),
(10.01, 100, 'admin', false, true)
ON CONFLICT DO NOTHING;

-- 16. Enable RLS on new tables
ALTER TABLE public.quotation_number_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discount_approval_matrix ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proforma_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.external_invoice_status ENABLE ROW LEVEL SECURITY;

-- 17. Create RLS policies for quotation_number_config
CREATE POLICY "Admin can manage quotation number config"
ON public.quotation_number_config FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated users can view quotation number config"
ON public.quotation_number_config FOR SELECT
TO authenticated
USING (true);

-- 18. Create RLS policies for discount_approval_matrix
CREATE POLICY "Admin can manage discount matrix"
ON public.discount_approval_matrix FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated users can view discount matrix"
ON public.discount_approval_matrix FOR SELECT
TO authenticated
USING (true);

-- 19. Create RLS policies for quotation_versions
CREATE POLICY "Authenticated users can view quotation versions"
ON public.quotation_versions FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can create quotation versions"
ON public.quotation_versions FOR INSERT
TO authenticated
WITH CHECK (true);

-- 20. Create RLS policies for quotation_approvals
CREATE POLICY "Authenticated users can view quotation approvals"
ON public.quotation_approvals FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can create approval requests"
ON public.quotation_approvals FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Approvers can update approval requests"
ON public.quotation_approvals FOR UPDATE
TO authenticated
USING (
  approver_id = auth.uid() 
  OR public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'branch_manager')
);

-- 21. Create RLS policies for proforma_invoices
CREATE POLICY "Authenticated users can view proforma invoices"
ON public.proforma_invoices FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can create proforma invoices"
ON public.proforma_invoices FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Owners and admins can update proforma invoices"
ON public.proforma_invoices FOR UPDATE
TO authenticated
USING (
  created_by = auth.uid() 
  OR proforma_owner_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
);

-- 22. Create RLS policies for external_invoice_status
CREATE POLICY "Authenticated users can view external invoice status"
ON public.external_invoice_status FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Billing and admin can manage external invoice status"
ON public.external_invoice_status FOR ALL
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'branch_manager')
);

CREATE POLICY "Authenticated users can insert external invoice status"
ON public.external_invoice_status FOR INSERT
TO authenticated
WITH CHECK (true);

-- 23. Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_quotation_versions_quotation_id ON public.quotation_versions(quotation_id);
CREATE INDEX IF NOT EXISTS idx_quotation_approvals_quotation_id ON public.quotation_approvals(quotation_id);
CREATE INDEX IF NOT EXISTS idx_quotation_approvals_status ON public.quotation_approvals(approval_status);
CREATE INDEX IF NOT EXISTS idx_proforma_invoices_quotation_id ON public.proforma_invoices(quotation_id);
CREATE INDEX IF NOT EXISTS idx_proforma_invoices_closure_id ON public.proforma_invoices(closure_id);
CREATE INDEX IF NOT EXISTS idx_external_invoice_status_closure_id ON public.external_invoice_status(closure_id);