
-- Create quotation status enum
CREATE TYPE public.quotation_status AS ENUM ('draft', 'sent', 'revised', 'approved', 'rejected', 'expired');

-- Create quotations table
CREATE TABLE public.quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_number SERIAL,
  tenant_id UUID,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  closure_id UUID REFERENCES public.closures(id) ON DELETE SET NULL,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  
  -- Business info
  business_name TEXT NOT NULL,
  contact_person TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  
  -- Quotation details
  title TEXT,
  services JSONB DEFAULT '[]'::jsonb,
  line_items JSONB DEFAULT '[]'::jsonb,
  amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(12,2) DEFAULT 0,
  tax_amount NUMERIC(12,2) DEFAULT 0,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency TEXT DEFAULT 'INR',
  
  -- Status & Ownership
  status public.quotation_status DEFAULT 'draft',
  quotation_owner_id UUID REFERENCES public.profiles(id),
  created_by UUID REFERENCES public.profiles(id) NOT NULL,
  
  -- Sharing controls (CRITICAL)
  share_with_client BOOLEAN DEFAULT false,
  shared_at TIMESTAMPTZ,
  shared_via TEXT, -- 'email', 'portal', 'whatsapp'
  
  -- Validity
  valid_from DATE DEFAULT CURRENT_DATE,
  valid_till DATE,
  
  -- Notes & metadata
  internal_notes TEXT,
  client_notes TEXT,
  terms_conditions TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  
  -- Ensure quotation is linked to at least lead or client
  CONSTRAINT quotation_has_reference CHECK (lead_id IS NOT NULL OR client_id IS NOT NULL OR closure_id IS NOT NULL)
);

-- Create quotation audit log
CREATE TABLE public.quotation_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  quotation_id UUID REFERENCES public.quotations(id) ON DELETE CASCADE NOT NULL,
  action_type TEXT NOT NULL, -- 'created', 'updated', 'assigned', 'shared', 'status_changed'
  action_by UUID REFERENCES public.profiles(id) NOT NULL,
  old_values JSONB,
  new_values JSONB,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Add sharing controls to invoices table
ALTER TABLE public.invoices 
ADD COLUMN IF NOT EXISTS share_with_client BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS shared_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS shared_via TEXT,
ADD COLUMN IF NOT EXISTS invoice_owner_id UUID REFERENCES public.profiles(id),
ADD COLUMN IF NOT EXISTS internal_notes TEXT;

-- Create invoice audit log
CREATE TABLE public.invoice_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE CASCADE NOT NULL,
  action_type TEXT NOT NULL, -- 'created', 'shared', 'sent', 'paid'
  action_by UUID REFERENCES public.profiles(id) NOT NULL,
  old_values JSONB,
  new_values JSONB,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Add quotation fields to leads for "Interested" status tracking
ALTER TABLE public.leads
ADD COLUMN IF NOT EXISTS quotation_requested BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS quotation_owner_id UUID REFERENCES public.profiles(id),
ADD COLUMN IF NOT EXISTS expected_quotation_date DATE;

-- Enable RLS on quotations
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_audit_log ENABLE ROW LEVEL SECURITY;

-- Quotations policies
CREATE POLICY "Users can view quotations they own or created" 
ON public.quotations FOR SELECT 
TO authenticated
USING (
  created_by = auth.uid() 
  OR quotation_owner_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Users can create quotations" 
ON public.quotations FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Quotation owners and admins can update" 
ON public.quotations FOR UPDATE 
TO authenticated
USING (
  quotation_owner_id = auth.uid()
  OR created_by = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Only admins can delete quotations" 
ON public.quotations FOR DELETE 
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Audit log policies (read-only for most, insert for system)
CREATE POLICY "Users can view audit logs for their quotations" 
ON public.quotation_audit_log FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.quotations q 
    WHERE q.id = quotation_id 
    AND (q.created_by = auth.uid() OR q.quotation_owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
);

CREATE POLICY "Authenticated users can insert audit logs" 
ON public.quotation_audit_log FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can view invoice audit logs" 
ON public.invoice_audit_log FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.invoices i 
    WHERE i.id = invoice_id 
    AND (i.created_by = auth.uid() OR i.invoice_owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  )
);

CREATE POLICY "Authenticated users can insert invoice audit logs" 
ON public.invoice_audit_log FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

-- Create indexes for performance
CREATE INDEX idx_quotations_lead_id ON public.quotations(lead_id);
CREATE INDEX idx_quotations_closure_id ON public.quotations(closure_id);
CREATE INDEX idx_quotations_client_id ON public.quotations(client_id);
CREATE INDEX idx_quotations_owner ON public.quotations(quotation_owner_id);
CREATE INDEX idx_quotations_status ON public.quotations(status);
CREATE INDEX idx_quotation_audit_quotation ON public.quotation_audit_log(quotation_id);
CREATE INDEX idx_invoice_audit_invoice ON public.invoice_audit_log(invoice_id);

-- Trigger to auto-update updated_at
CREATE TRIGGER update_quotations_updated_at
BEFORE UPDATE ON public.quotations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to calculate total amount
CREATE OR REPLACE FUNCTION public.calculate_quotation_total()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.total_amount := COALESCE(NEW.amount, 0) - COALESCE(NEW.discount_amount, 0) + COALESCE(NEW.tax_amount, 0);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_calculate_quotation_total
BEFORE INSERT OR UPDATE ON public.quotations
FOR EACH ROW
EXECUTE FUNCTION public.calculate_quotation_total();
