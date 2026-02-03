-- =====================================================
-- CLIENT DATA CONTINUITY & PROFESSIONAL QUOTATION SYSTEM
-- =====================================================

-- 1. Client data update requests table (for controlled updates)
CREATE TABLE public.client_data_update_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    requested_by UUID REFERENCES public.profiles(id),
    request_type TEXT NOT NULL DEFAULT 'update' CHECK (request_type IN ('update', 'create', 'merge')),
    source_entity_type TEXT NOT NULL CHECK (source_entity_type IN ('lead', 'deal', 'quotation', 'manual')),
    source_entity_id UUID,
    old_values JSONB NOT NULL DEFAULT '{}',
    new_values JSONB NOT NULL DEFAULT '{}',
    update_scope TEXT NOT NULL DEFAULT 'global' CHECK (update_scope IN ('global', 'local')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'auto_applied')),
    approved_by UUID REFERENCES public.profiles(id),
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Client data update audit log
CREATE TABLE public.client_data_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    changed_by UUID NOT NULL REFERENCES public.profiles(id),
    change_type TEXT NOT NULL CHECK (change_type IN ('create', 'update', 'merge', 'delete')),
    old_values JSONB NOT NULL DEFAULT '{}',
    new_values JSONB NOT NULL DEFAULT '{}',
    change_source TEXT NOT NULL CHECK (change_source IN ('lead', 'deal', 'quotation', 'manual', 'system', 'import')),
    source_entity_id UUID,
    change_reason TEXT,
    ip_address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Terms & Conditions templates table
CREATE TABLE public.quotation_tc_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    template_name TEXT NOT NULL,
    template_content TEXT NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    version INTEGER NOT NULL DEFAULT 1,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Add new fields to quotations for better structure
ALTER TABLE public.quotations 
    ADD COLUMN IF NOT EXISTS subject TEXT,
    ADD COLUMN IF NOT EXISTS tc_template_id UUID REFERENCES public.quotation_tc_templates(id),
    ADD COLUMN IF NOT EXISTS tc_version INTEGER DEFAULT 1,
    ADD COLUMN IF NOT EXISTS client_address TEXT,
    ADD COLUMN IF NOT EXISTS client_country TEXT,
    ADD COLUMN IF NOT EXISTS client_tax_type TEXT,
    ADD COLUMN IF NOT EXISTS client_tax_id TEXT,
    ADD COLUMN IF NOT EXISTS company_name TEXT,
    ADD COLUMN IF NOT EXISTS company_logo_url TEXT,
    ADD COLUMN IF NOT EXISTS company_address TEXT,
    ADD COLUMN IF NOT EXISTS company_gst TEXT,
    ADD COLUMN IF NOT EXISTS subtotal_amount NUMERIC(15,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS line_items_total NUMERIC(15,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS is_client_data_local_copy BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS local_client_snapshot JSONB;

-- 5. Add address and tax fields to clients if not present
ALTER TABLE public.clients
    ADD COLUMN IF NOT EXISTS address TEXT,
    ADD COLUMN IF NOT EXISTS postal_code TEXT;

-- 6. Enable RLS on new tables
ALTER TABLE public.client_data_update_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_data_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_tc_templates ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies for client_data_update_requests
CREATE POLICY "Users can view update requests in their tenant"
    ON public.client_data_update_requests
    FOR SELECT
    USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Users can create update requests"
    ON public.client_data_update_requests
    FOR INSERT
    WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Admins can update requests"
    ON public.client_data_update_requests
    FOR UPDATE
    USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- 8. RLS Policies for client_data_audit_log
CREATE POLICY "Users can view audit logs in their tenant"
    ON public.client_data_audit_log
    FOR SELECT
    USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "System can insert audit logs"
    ON public.client_data_audit_log
    FOR INSERT
    WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- 9. RLS Policies for quotation_tc_templates
CREATE POLICY "Users can view TC templates in their tenant"
    ON public.quotation_tc_templates
    FOR SELECT
    USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Admins can manage TC templates"
    ON public.quotation_tc_templates
    FOR ALL
    USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- 10. Function to log client data changes
CREATE OR REPLACE FUNCTION public.log_client_data_change()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.client_data_audit_log (
        tenant_id,
        client_id,
        changed_by,
        change_type,
        old_values,
        new_values,
        change_source
    ) VALUES (
        NEW.tenant_id,
        NEW.id,
        COALESCE(auth.uid(), NEW.primary_sales_executive_id),
        TG_OP::TEXT,
        CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE '{}' END,
        to_jsonb(NEW),
        'system'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 11. Trigger for client data audit
DROP TRIGGER IF EXISTS trigger_log_client_changes ON public.clients;
CREATE TRIGGER trigger_log_client_changes
    AFTER INSERT OR UPDATE ON public.clients
    FOR EACH ROW
    EXECUTE FUNCTION public.log_client_data_change();

-- 12. Function to auto-populate client data on quotation
CREATE OR REPLACE FUNCTION public.populate_quotation_client_data()
RETURNS TRIGGER AS $$
DECLARE
    v_client RECORD;
    v_org_settings RECORD;
BEGIN
    -- Get client data if client_id is provided
    IF NEW.client_id IS NOT NULL THEN
        SELECT * INTO v_client FROM public.clients WHERE id = NEW.client_id;
        IF FOUND THEN
            NEW.business_name := COALESCE(NEW.business_name, v_client.business_name);
            NEW.contact_person := COALESCE(NEW.contact_person, v_client.contact_person);
            NEW.contact_email := COALESCE(NEW.contact_email, v_client.email);
            NEW.contact_phone := COALESCE(NEW.contact_phone, v_client.mobile);
            NEW.client_address := COALESCE(NEW.client_address, v_client.address);
            NEW.client_country := COALESCE(NEW.client_country, v_client.country);
            NEW.client_tax_type := COALESCE(NEW.client_tax_type, v_client.tax_type);
            NEW.client_tax_id := COALESCE(NEW.client_tax_id, v_client.tax_id);
        END IF;
    END IF;

    -- Calculate line items total
    IF NEW.line_items IS NOT NULL AND jsonb_typeof(NEW.line_items) = 'array' THEN
        SELECT COALESCE(SUM((item->>'total')::numeric), 0)
        INTO NEW.line_items_total
        FROM jsonb_array_elements(NEW.line_items) AS item;
    END IF;

    -- Calculate subtotal (amount + line items)
    NEW.subtotal_amount := COALESCE(NEW.amount, 0) + COALESCE(NEW.line_items_total, 0);
    
    -- Calculate total
    NEW.total_amount := NEW.subtotal_amount - COALESCE(NEW.discount_amount, 0) + COALESCE(NEW.tax_amount, 0);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 13. Trigger for quotation client data population
DROP TRIGGER IF EXISTS trigger_populate_quotation_client ON public.quotations;
CREATE TRIGGER trigger_populate_quotation_client
    BEFORE INSERT OR UPDATE ON public.quotations
    FOR EACH ROW
    EXECUTE FUNCTION public.populate_quotation_client_data();

-- 14. Insert default T&C template
INSERT INTO public.quotation_tc_templates (tenant_id, template_name, template_content, is_default, created_by)
SELECT 
    p.tenant_id,
    'Standard Terms & Conditions',
    E'1. Payment Terms: 50% advance payment required before work commencement. Remaining 50% upon project completion.\n\n2. Validity: This quotation is valid for 30 days from the date of issue.\n\n3. Scope: Any work outside the mentioned scope will be charged separately.\n\n4. Delivery: Delivery timelines are subject to timely client feedback and approvals.\n\n5. Revisions: The quotation includes 2 rounds of revisions. Additional revisions will be charged extra.\n\n6. Cancellation: 25% of the project value will be retained as cancellation charges if project is cancelled after work begins.\n\n7. Confidentiality: Both parties agree to maintain confidentiality of shared information.\n\n8. Intellectual Property: All work produced remains the property of the client upon full payment.',
    true,
    p.id
FROM public.profiles p
WHERE p.tenant_id IS NOT NULL
LIMIT 1
ON CONFLICT DO NOTHING;

-- 15. Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_client_update_requests_client_id 
    ON public.client_data_update_requests(client_id);
CREATE INDEX IF NOT EXISTS idx_client_audit_log_client_id 
    ON public.client_data_audit_log(client_id);
CREATE INDEX IF NOT EXISTS idx_quotation_tc_templates_tenant 
    ON public.quotation_tc_templates(tenant_id, is_default);
CREATE INDEX IF NOT EXISTS idx_quotations_client_id 
    ON public.quotations(client_id);