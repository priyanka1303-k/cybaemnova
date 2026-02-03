-- =====================================================
-- QUOTATION SLA CONFIGURATION
-- =====================================================

CREATE TABLE IF NOT EXISTS public.quotation_sla_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    stage_from TEXT NOT NULL,
    stage_to TEXT NOT NULL,
    sla_hours INTEGER NOT NULL DEFAULT 24,
    warning_hours INTEGER NOT NULL DEFAULT 6,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(tenant_id, stage_from, stage_to)
);

ALTER TABLE public.quotation_sla_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view quotation sla config" ON public.quotation_sla_config
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage quotation sla config" ON public.quotation_sla_config
    FOR ALL TO authenticated USING (
        EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
    );

-- Insert default SLA stages
INSERT INTO public.quotation_sla_config (stage_from, stage_to, sla_hours, warning_hours) VALUES
    ('draft', 'pending_approval', 24, 6),
    ('pending_approval', 'approved', 8, 2),
    ('approved', 'sent_to_client', 8, 2)
ON CONFLICT DO NOTHING;

-- =====================================================
-- QUOTATION SLA TRACKING (per quotation)
-- =====================================================

ALTER TABLE public.quotations 
    ADD COLUMN IF NOT EXISTS sla_status TEXT DEFAULT 'on_track' CHECK (sla_status IN ('on_track', 'at_risk', 'breached')),
    ADD COLUMN IF NOT EXISTS current_stage_entered_at TIMESTAMPTZ DEFAULT now(),
    ADD COLUMN IF NOT EXISTS sla_deadline TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS sla_warning_sent BOOLEAN DEFAULT false,
    ADD COLUMN IF NOT EXISTS sla_breach_sent BOOLEAN DEFAULT false;

-- =====================================================
-- REVENUE LEAKAGE ALERTS
-- =====================================================

CREATE TABLE IF NOT EXISTS public.revenue_leakage_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    alert_type TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    entity_type TEXT NOT NULL,
    entity_id UUID NOT NULL,
    entity_reference TEXT,
    message TEXT NOT NULL,
    details JSONB,
    estimated_value DECIMAL(12,2),
    currency TEXT DEFAULT 'INR',
    is_acknowledged BOOLEAN DEFAULT false,
    acknowledged_by UUID REFERENCES auth.users(id),
    acknowledged_at TIMESTAMPTZ,
    is_resolved BOOLEAN DEFAULT false,
    resolved_by UUID REFERENCES auth.users(id),
    resolved_at TIMESTAMPTZ,
    resolution_notes TEXT,
    owner_user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.revenue_leakage_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view revenue alerts for their entities" ON public.revenue_leakage_alerts
    FOR SELECT TO authenticated USING (
        owner_user_id = auth.uid() OR
        EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'branch_manager'))
    );

CREATE POLICY "Admins can manage revenue alerts" ON public.revenue_leakage_alerts
    FOR ALL TO authenticated USING (
        EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
    );

CREATE INDEX IF NOT EXISTS idx_revenue_alerts_entity ON public.revenue_leakage_alerts(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_revenue_alerts_unresolved ON public.revenue_leakage_alerts(is_resolved, severity);

-- =====================================================
-- SERVICE PRICING GUARDRAILS
-- =====================================================

CREATE TABLE IF NOT EXISTS public.service_pricing_guardrails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    service_id UUID REFERENCES public.services(id) ON DELETE CASCADE,
    currency TEXT NOT NULL DEFAULT 'INR',
    minimum_price DECIMAL(12,2) NOT NULL,
    recommended_min DECIMAL(12,2),
    recommended_max DECIMAL(12,2),
    maximum_price DECIMAL(12,2),
    requires_approval_below_min BOOLEAN DEFAULT true,
    approval_role TEXT DEFAULT 'admin',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(tenant_id, service_id, currency)
);

ALTER TABLE public.service_pricing_guardrails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view pricing guardrails" ON public.service_pricing_guardrails
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage pricing guardrails" ON public.service_pricing_guardrails
    FOR ALL TO authenticated USING (
        EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
    );

-- =====================================================
-- QUOTATION PRICING VALIDATION LOG
-- =====================================================

CREATE TABLE IF NOT EXISTS public.quotation_pricing_violations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    quotation_id UUID REFERENCES public.quotations(id) ON DELETE CASCADE,
    service_id UUID REFERENCES public.services(id),
    violation_type TEXT NOT NULL,
    quoted_price DECIMAL(12,2),
    guardrail_price DECIMAL(12,2),
    variance_percent DECIMAL(5,2),
    requires_approval BOOLEAN DEFAULT false,
    approval_status TEXT DEFAULT 'pending',
    approved_by UUID REFERENCES auth.users(id),
    approved_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.quotation_pricing_violations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view pricing violations" ON public.quotation_pricing_violations
    FOR SELECT TO authenticated USING (true);

-- =====================================================
-- MULTI-COUNTRY CLIENT SUPPORT
-- =====================================================

ALTER TABLE public.clients
    ADD COLUMN IF NOT EXISTS country TEXT,
    ADD COLUMN IF NOT EXISTS state_province TEXT,
    ADD COLUMN IF NOT EXISTS tax_type TEXT DEFAULT 'none' CHECK (tax_type IN ('gst', 'vat', 'none', 'sales_tax', 'other')),
    ADD COLUMN IF NOT EXISTS tax_id TEXT,
    ADD COLUMN IF NOT EXISTS preferred_currency TEXT DEFAULT 'INR',
    ADD COLUMN IF NOT EXISTS billing_address JSONB;

-- =====================================================
-- BILLING SOP CHECKLIST
-- =====================================================

CREATE TABLE IF NOT EXISTS public.billing_sop_checklist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    closure_id UUID REFERENCES public.closures(id) ON DELETE CASCADE,
    quotation_approved BOOLEAN DEFAULT false,
    quotation_approved_at TIMESTAMPTZ,
    quotation_approved_by UUID REFERENCES auth.users(id),
    proforma_issued BOOLEAN DEFAULT false,
    proforma_issued_at TIMESTAMPTZ,
    proforma_issued_by UUID REFERENCES auth.users(id),
    invoice_generated BOOLEAN DEFAULT false,
    invoice_generated_at TIMESTAMPTZ,
    invoice_system TEXT,
    invoice_status_updated BOOLEAN DEFAULT false,
    invoice_status_updated_at TIMESTAMPTZ,
    invoice_status_updated_by UUID REFERENCES auth.users(id),
    payment_collected BOOLEAN DEFAULT false,
    payment_collected_at TIMESTAMPTZ,
    payment_amount DECIMAL(12,2),
    deal_financially_closed BOOLEAN DEFAULT false,
    deal_financially_closed_at TIMESTAMPTZ,
    deal_financially_closed_by UUID REFERENCES auth.users(id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(closure_id)
);

ALTER TABLE public.billing_sop_checklist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view billing sop for their deals" ON public.billing_sop_checklist
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Sales/Billing can update billing sop" ON public.billing_sop_checklist
    FOR ALL TO authenticated USING (
        EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'sales_executive', 'branch_manager'))
    );

-- =====================================================
-- CURRENCY EXCHANGE RATES (for reference)
-- =====================================================

CREATE TABLE IF NOT EXISTS public.currency_exchange_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    base_currency TEXT NOT NULL DEFAULT 'INR',
    target_currency TEXT NOT NULL,
    exchange_rate DECIMAL(18,8) NOT NULL,
    source TEXT DEFAULT 'manual',
    fetched_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(tenant_id, base_currency, target_currency)
);

ALTER TABLE public.currency_exchange_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view exchange rates" ON public.currency_exchange_rates
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage exchange rates" ON public.currency_exchange_rates
    FOR ALL TO authenticated USING (
        EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role = 'admin')
    );

-- Insert default exchange rates (approximate)
INSERT INTO public.currency_exchange_rates (base_currency, target_currency, exchange_rate) VALUES
    ('INR', 'USD', 0.012),
    ('INR', 'EUR', 0.011),
    ('INR', 'GBP', 0.0095),
    ('INR', 'AED', 0.044),
    ('USD', 'INR', 83.50),
    ('EUR', 'INR', 91.00),
    ('GBP', 'INR', 105.00),
    ('AED', 'INR', 22.70)
ON CONFLICT DO NOTHING;

-- =====================================================
-- Function to check and create revenue leakage alerts
-- =====================================================

CREATE OR REPLACE FUNCTION public.check_revenue_leakage()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r RECORD;
BEGIN
    -- Alert: Approved quotation not shared for 3+ days
    FOR r IN 
        SELECT q.id, q.formatted_number, q.business_name, q.total_amount, q.currency, q.quotation_owner_id
        FROM quotations q
        WHERE q.approval_status = 'approved'
          AND q.share_with_client = false
          AND q.created_at < NOW() - INTERVAL '3 days'
          AND NOT EXISTS (
              SELECT 1 FROM revenue_leakage_alerts rla 
              WHERE rla.entity_id = q.id AND rla.alert_type = 'quotation_not_shared'
          )
    LOOP
        INSERT INTO revenue_leakage_alerts (
            alert_type, severity, entity_type, entity_id, entity_reference,
            message, estimated_value, currency, owner_user_id
        ) VALUES (
            'quotation_not_shared', 'high', 'quotation', r.id, r.formatted_number,
            'Approved quotation "' || r.formatted_number || '" for ' || r.business_name || ' not shared with client for 3+ days',
            r.total_amount, r.currency, r.quotation_owner_id
        );
    END LOOP;

    -- Alert: Deal closed but invoice not generated (check external_invoice_status)
    FOR r IN
        SELECT c.id, c.deal_number, c.business_name, c.amount, c.sales_executive_id
        FROM closures c
        WHERE c.payment_status = 'received'
          AND c.created_at < NOW() - INTERVAL '2 days'
          AND NOT EXISTS (
              SELECT 1 FROM external_invoice_status eis WHERE eis.closure_id = c.id AND eis.invoice_generated = true
          )
          AND NOT EXISTS (
              SELECT 1 FROM revenue_leakage_alerts rla 
              WHERE rla.entity_id = c.id AND rla.alert_type = 'invoice_not_generated'
          )
    LOOP
        INSERT INTO revenue_leakage_alerts (
            alert_type, severity, entity_type, entity_id, entity_reference,
            message, estimated_value, currency, owner_user_id
        ) VALUES (
            'invoice_not_generated', 'critical', 'closure', r.id, 'Deal #' || r.deal_number,
            'Deal #' || r.deal_number || ' for ' || r.business_name || ' paid but invoice not generated in external system',
            r.amount, 'INR', r.sales_executive_id
        );
    END LOOP;

    -- Alert: Quotation expired without action
    FOR r IN
        SELECT q.id, q.formatted_number, q.business_name, q.total_amount, q.currency, q.quotation_owner_id
        FROM quotations q
        WHERE q.valid_till < NOW()
          AND q.status NOT IN ('approved', 'rejected')
          AND NOT EXISTS (
              SELECT 1 FROM revenue_leakage_alerts rla 
              WHERE rla.entity_id = q.id AND rla.alert_type = 'quotation_expired'
          )
    LOOP
        INSERT INTO revenue_leakage_alerts (
            alert_type, severity, entity_type, entity_id, entity_reference,
            message, estimated_value, currency, owner_user_id
        ) VALUES (
            'quotation_expired', 'medium', 'quotation', r.id, r.formatted_number,
            'Quotation "' || r.formatted_number || '" for ' || r.business_name || ' has expired without client action',
            r.total_amount, r.currency, r.quotation_owner_id
        );
    END LOOP;
END;
$$;

-- =====================================================
-- Function to update quotation SLA status
-- =====================================================

CREATE OR REPLACE FUNCTION public.update_quotation_sla_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    sla_config RECORD;
    deadline_time TIMESTAMPTZ;
BEGIN
    -- When approval_status changes, update stage timing
    IF OLD.approval_status IS DISTINCT FROM NEW.approval_status THEN
        NEW.current_stage_entered_at := NOW();
        NEW.sla_warning_sent := false;
        NEW.sla_breach_sent := false;
        
        -- Find SLA config for this transition
        SELECT * INTO sla_config FROM quotation_sla_config
        WHERE stage_from = OLD.approval_status 
          AND stage_to = NEW.approval_status
          AND is_active = true
        LIMIT 1;
        
        IF sla_config IS NOT NULL THEN
            NEW.sla_deadline := NOW() + (sla_config.sla_hours || ' hours')::INTERVAL;
        END IF;
    END IF;
    
    -- Check if SLA is breached or at risk
    IF NEW.sla_deadline IS NOT NULL THEN
        IF NOW() > NEW.sla_deadline THEN
            NEW.sla_status := 'breached';
        ELSIF NOW() > NEW.sla_deadline - INTERVAL '2 hours' THEN
            NEW.sla_status := 'at_risk';
        ELSE
            NEW.sla_status := 'on_track';
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_update_quotation_sla ON public.quotations;
CREATE TRIGGER trigger_update_quotation_sla
    BEFORE UPDATE ON public.quotations
    FOR EACH ROW
    EXECUTE FUNCTION public.update_quotation_sla_status();

-- =====================================================
-- Auto-create billing SOP checklist for new closures
-- =====================================================

CREATE OR REPLACE FUNCTION public.create_billing_sop_checklist()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO billing_sop_checklist (closure_id)
    VALUES (NEW.id)
    ON CONFLICT (closure_id) DO NOTHING;
    
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_create_billing_sop ON public.closures;
CREATE TRIGGER trigger_create_billing_sop
    AFTER INSERT ON public.closures
    FOR EACH ROW
    EXECUTE FUNCTION public.create_billing_sop_checklist();