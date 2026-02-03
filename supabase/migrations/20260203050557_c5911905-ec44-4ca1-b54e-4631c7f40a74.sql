
-- =====================================================
-- PART 1: Quotation Service Templates
-- =====================================================

CREATE TABLE public.quotation_service_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    service_id UUID REFERENCES public.services(id) ON DELETE CASCADE,
    template_name TEXT NOT NULL,
    default_subject TEXT,
    scope_wording TEXT,
    default_line_items JSONB DEFAULT '[]'::jsonb,
    default_terms TEXT,
    default_validity_days INTEGER DEFAULT 30,
    is_active BOOLEAN DEFAULT true,
    is_locked BOOLEAN DEFAULT false,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.quotation_service_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view service templates" ON public.quotation_service_templates
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage service templates" ON public.quotation_service_templates
    FOR ALL TO authenticated USING (
        EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
    );

-- =====================================================
-- PART 2: Client Pricing History (Memory)
-- =====================================================

CREATE TABLE public.client_pricing_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
    service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
    service_name TEXT NOT NULL,
    quoted_price NUMERIC(15,2) NOT NULL,
    approved_discount_percent NUMERIC(5,2) DEFAULT 0,
    final_deal_price NUMERIC(15,2),
    currency TEXT DEFAULT 'INR',
    quotation_id UUID REFERENCES public.quotations(id) ON DELETE SET NULL,
    deal_id UUID REFERENCES public.closures(id) ON DELETE SET NULL,
    deal_won BOOLEAN,
    quoted_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_client_pricing_history_client ON public.client_pricing_history(client_id);
CREATE INDEX idx_client_pricing_history_service ON public.client_pricing_history(service_id);

ALTER TABLE public.client_pricing_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view client pricing history" ON public.client_pricing_history
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "System can insert pricing history" ON public.client_pricing_history
    FOR INSERT TO authenticated WITH CHECK (true);

-- =====================================================
-- PART 3: Quotation Acceptance Flow
-- =====================================================

CREATE TABLE public.quotation_acceptances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    quotation_id UUID REFERENCES public.quotations(id) ON DELETE CASCADE NOT NULL,
    proposal_id UUID REFERENCES public.sales_proposals(id) ON DELETE SET NULL,
    acceptance_token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
    token_expires_at TIMESTAMPTZ DEFAULT (now() + interval '30 days'),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'expired', 'superseded')),
    client_action TEXT CHECK (client_action IN ('approved', 'rejected', 'change_requested')),
    client_name TEXT,
    client_email TEXT,
    client_comments TEXT,
    rejection_reason TEXT,
    change_request_details TEXT,
    accepted_at TIMESTAMPTZ,
    rejected_at TIMESTAMPTZ,
    client_ip TEXT,
    user_agent TEXT,
    sent_at TIMESTAMPTZ,
    sent_by UUID REFERENCES public.profiles(id),
    sent_via TEXT CHECK (sent_via IN ('email', 'portal', 'link')),
    reminder_count INTEGER DEFAULT 0,
    last_reminder_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_quotation_acceptances_token ON public.quotation_acceptances(acceptance_token);
CREATE INDEX idx_quotation_acceptances_quotation ON public.quotation_acceptances(quotation_id);
CREATE INDEX idx_quotation_acceptances_status ON public.quotation_acceptances(status);

ALTER TABLE public.quotation_acceptances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view acceptances" ON public.quotation_acceptances
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create acceptances" ON public.quotation_acceptances
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Users can update acceptances" ON public.quotation_acceptances
    FOR UPDATE TO authenticated USING (true);

-- Public policy for client acceptance via token
CREATE POLICY "Public can update via token" ON public.quotation_acceptances
    FOR UPDATE TO anon USING (
        acceptance_token IS NOT NULL 
        AND token_expires_at > now()
        AND status = 'pending'
    );

-- =====================================================
-- PART 4: Update Quotations Table
-- =====================================================

ALTER TABLE public.quotations 
    ADD COLUMN IF NOT EXISTS acceptance_status TEXT DEFAULT 'not_sent' 
        CHECK (acceptance_status IN ('not_sent', 'pending', 'approved', 'rejected', 'expired')),
    ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS accepted_by_name TEXT,
    ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
    ADD COLUMN IF NOT EXISTS service_template_id UUID REFERENCES public.quotation_service_templates(id);

-- =====================================================
-- PART 5: Acceptance Audit Log
-- =====================================================

CREATE TABLE public.quotation_acceptance_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    quotation_id UUID REFERENCES public.quotations(id) ON DELETE CASCADE NOT NULL,
    acceptance_id UUID REFERENCES public.quotation_acceptances(id) ON DELETE SET NULL,
    action_type TEXT NOT NULL,
    actor_type TEXT CHECK (actor_type IN ('client', 'sales', 'manager', 'admin', 'system')),
    actor_id UUID,
    actor_name TEXT,
    old_status TEXT,
    new_status TEXT,
    details JSONB,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.quotation_acceptance_audit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view acceptance audit" ON public.quotation_acceptance_audit
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "System can insert audit" ON public.quotation_acceptance_audit
    FOR INSERT TO authenticated WITH CHECK (true);

-- =====================================================
-- PART 6: Trigger to Update Quotation on Acceptance
-- =====================================================

CREATE OR REPLACE FUNCTION update_quotation_on_acceptance()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.client_action = 'approved' AND OLD.client_action IS DISTINCT FROM 'approved' THEN
        UPDATE public.quotations
        SET acceptance_status = 'approved',
            accepted_at = NEW.accepted_at,
            accepted_by_name = NEW.client_name,
            updated_at = now()
        WHERE id = NEW.quotation_id;
        
        -- Insert audit log
        INSERT INTO public.quotation_acceptance_audit (
            quotation_id, acceptance_id, action_type, actor_type, 
            actor_name, old_status, new_status, ip_address, user_agent
        ) VALUES (
            NEW.quotation_id, NEW.id, 'accepted', 'client',
            NEW.client_name, 'pending', 'approved', NEW.client_ip, NEW.user_agent
        );
    ELSIF NEW.client_action = 'rejected' AND OLD.client_action IS DISTINCT FROM 'rejected' THEN
        UPDATE public.quotations
        SET acceptance_status = 'rejected',
            rejection_reason = NEW.rejection_reason,
            updated_at = now()
        WHERE id = NEW.quotation_id;
        
        INSERT INTO public.quotation_acceptance_audit (
            quotation_id, acceptance_id, action_type, actor_type,
            actor_name, old_status, new_status, details
        ) VALUES (
            NEW.quotation_id, NEW.id, 'rejected', 'client',
            NEW.client_name, 'pending', 'rejected', 
            jsonb_build_object('reason', NEW.rejection_reason)
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_update_quotation_on_acceptance
AFTER UPDATE ON public.quotation_acceptances
FOR EACH ROW EXECUTE FUNCTION update_quotation_on_acceptance();

-- =====================================================
-- PART 7: Function to Record Pricing History
-- =====================================================

CREATE OR REPLACE FUNCTION record_client_pricing_history()
RETURNS TRIGGER AS $$
BEGIN
    -- Record pricing history when quotation is approved
    IF NEW.status = 'Approved' AND (OLD.status IS NULL OR OLD.status != 'Approved') THEN
        IF NEW.line_items IS NOT NULL AND jsonb_array_length(NEW.line_items) > 0 THEN
            INSERT INTO public.client_pricing_history (
                tenant_id, client_id, service_name, quoted_price, 
                currency, quotation_id, quoted_at
            )
            SELECT 
                NEW.tenant_id,
                NEW.client_id,
                item->>'name',
                (item->>'total')::numeric,
                NEW.currency,
                NEW.id,
                now()
            FROM jsonb_array_elements(NEW.line_items) AS item
            WHERE NEW.client_id IS NOT NULL;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_record_pricing_history
AFTER UPDATE ON public.quotations
FOR EACH ROW EXECUTE FUNCTION record_client_pricing_history();
