-- AI Pricing Suggestions table
CREATE TABLE public.ai_pricing_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    quotation_id UUID REFERENCES public.quotations(id) ON DELETE CASCADE,
    service_id UUID NOT NULL,
    service_name TEXT NOT NULL,
    client_industry TEXT,
    client_country TEXT,
    deal_size TEXT,
    currency TEXT DEFAULT 'INR',
    
    -- AI Pricing Output
    recommended_price NUMERIC NOT NULL,
    price_min NUMERIC NOT NULL,
    price_ideal NUMERIC NOT NULL,
    price_max NUMERIC NOT NULL,
    confidence_percent INTEGER DEFAULT 70 CHECK (confidence_percent >= 0 AND confidence_percent <= 100),
    reasoning TEXT,
    
    -- Signals used
    similar_deals_count INTEGER DEFAULT 0,
    avg_historical_price NUMERIC,
    win_rate_at_price NUMERIC,
    margin_target_percent NUMERIC,
    
    -- User action
    user_entered_price NUMERIC,
    user_accepted_suggestion BOOLEAN DEFAULT false,
    pricing_risk_level TEXT DEFAULT 'normal' CHECK (pricing_risk_level IN ('low', 'normal', 'high')),
    
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Sales Proposals table
CREATE TABLE public.sales_proposals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    proposal_number TEXT NOT NULL UNIQUE,
    current_version INTEGER DEFAULT 1,
    
    -- Linked entities
    lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
    closure_id UUID REFERENCES public.closures(id) ON DELETE SET NULL,
    quotation_id UUID REFERENCES public.quotations(id) ON DELETE SET NULL,
    client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
    
    -- Client info
    client_name TEXT NOT NULL,
    client_industry TEXT,
    client_country TEXT,
    contact_person TEXT,
    contact_email TEXT,
    
    -- Proposal content sections (JSON for flexibility)
    cover_title TEXT,
    executive_summary TEXT,
    about_company TEXT,
    scope_of_services TEXT,
    deliverables TEXT,
    timeline TEXT,
    commercials_summary TEXT,
    why_us TEXT,
    terms_and_next_steps TEXT,
    
    -- Pricing
    total_amount NUMERIC DEFAULT 0,
    currency TEXT DEFAULT 'INR',
    valid_till DATE,
    
    -- Status
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'approved', 'sent', 'accepted', 'rejected')),
    created_by UUID REFERENCES auth.users(id),
    approved_by UUID REFERENCES auth.users(id),
    approved_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    sent_via TEXT,
    
    -- Branding
    use_company_branding BOOLEAN DEFAULT true,
    custom_logo_url TEXT,
    
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Proposal versions for tracking
CREATE TABLE public.proposal_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    proposal_id UUID REFERENCES public.sales_proposals(id) ON DELETE CASCADE NOT NULL,
    version_number INTEGER NOT NULL,
    
    -- Snapshot of content
    content_snapshot JSONB NOT NULL,
    change_summary TEXT,
    
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Proposal templates
CREATE TABLE public.proposal_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    template_name TEXT NOT NULL,
    description TEXT,
    is_default BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    
    -- Template sections
    cover_template TEXT,
    executive_summary_template TEXT,
    about_company_template TEXT,
    scope_template TEXT,
    why_us_template TEXT,
    terms_template TEXT,
    
    -- Style
    primary_color TEXT DEFAULT '#1e40af',
    accent_color TEXT DEFAULT '#3b82f6',
    
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Proposal audit log
CREATE TABLE public.proposal_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    proposal_id UUID REFERENCES public.sales_proposals(id) ON DELETE CASCADE NOT NULL,
    action_type TEXT NOT NULL,
    action_by UUID REFERENCES auth.users(id),
    old_values JSONB,
    new_values JSONB,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- AI pricing history for learning
CREATE TABLE public.ai_pricing_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    service_id UUID NOT NULL,
    service_name TEXT NOT NULL,
    client_industry TEXT,
    client_country TEXT,
    deal_size TEXT,
    currency TEXT DEFAULT 'INR',
    quoted_price NUMERIC NOT NULL,
    final_deal_price NUMERIC,
    deal_won BOOLEAN,
    discount_applied_percent NUMERIC,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ai_pricing_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposal_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposal_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposal_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_pricing_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view AI pricing suggestions" ON public.ai_pricing_suggestions
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create AI pricing suggestions" ON public.ai_pricing_suggestions
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Users can update AI pricing suggestions" ON public.ai_pricing_suggestions
    FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Users can view proposals" ON public.sales_proposals
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create proposals" ON public.sales_proposals
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Users can update proposals" ON public.sales_proposals
    FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Users can delete proposals" ON public.sales_proposals
    FOR DELETE TO authenticated USING (true);

CREATE POLICY "Users can view proposal versions" ON public.proposal_versions
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create proposal versions" ON public.proposal_versions
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Users can view proposal templates" ON public.proposal_templates
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can manage proposal templates" ON public.proposal_templates
    FOR ALL TO authenticated USING (true);

CREATE POLICY "Users can view proposal audit" ON public.proposal_audit_log
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create proposal audit" ON public.proposal_audit_log
    FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Users can view AI pricing history" ON public.ai_pricing_history
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create AI pricing history" ON public.ai_pricing_history
    FOR INSERT TO authenticated WITH CHECK (true);

-- Create indexes
CREATE INDEX idx_ai_pricing_suggestions_quotation ON public.ai_pricing_suggestions(quotation_id);
CREATE INDEX idx_ai_pricing_suggestions_service ON public.ai_pricing_suggestions(service_id);
CREATE INDEX idx_sales_proposals_lead ON public.sales_proposals(lead_id);
CREATE INDEX idx_sales_proposals_closure ON public.sales_proposals(closure_id);
CREATE INDEX idx_sales_proposals_quotation ON public.sales_proposals(quotation_id);
CREATE INDEX idx_proposal_versions_proposal ON public.proposal_versions(proposal_id);
CREATE INDEX idx_ai_pricing_history_service ON public.ai_pricing_history(service_id);

-- Function to generate proposal number
CREATE OR REPLACE FUNCTION generate_proposal_number()
RETURNS TRIGGER AS $$
DECLARE
    year_part TEXT;
    next_num INTEGER;
BEGIN
    year_part := to_char(CURRENT_DATE, 'YYYY');
    
    SELECT COALESCE(MAX(
        CAST(NULLIF(regexp_replace(proposal_number, '[^0-9]', '', 'g'), '') AS INTEGER)
    ), 0) + 1
    INTO next_num
    FROM public.sales_proposals
    WHERE proposal_number LIKE 'PROP-%' || year_part || '-%';
    
    NEW.proposal_number := 'PROP-' || year_part || '-' || LPAD(next_num::TEXT, 4, '0');
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger for proposal numbering
CREATE TRIGGER trigger_generate_proposal_number
BEFORE INSERT ON public.sales_proposals
FOR EACH ROW
WHEN (NEW.proposal_number IS NULL OR NEW.proposal_number = '')
EXECUTE FUNCTION generate_proposal_number();

-- Function to auto-create proposal version
CREATE OR REPLACE FUNCTION create_proposal_version()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND (
        OLD.executive_summary IS DISTINCT FROM NEW.executive_summary OR
        OLD.scope_of_services IS DISTINCT FROM NEW.scope_of_services OR
        OLD.commercials_summary IS DISTINCT FROM NEW.commercials_summary OR
        OLD.total_amount IS DISTINCT FROM NEW.total_amount
    ) THEN
        INSERT INTO public.proposal_versions (
            proposal_id,
            version_number,
            content_snapshot,
            change_summary,
            created_by
        ) VALUES (
            OLD.id,
            OLD.current_version,
            jsonb_build_object(
                'cover_title', OLD.cover_title,
                'executive_summary', OLD.executive_summary,
                'scope_of_services', OLD.scope_of_services,
                'commercials_summary', OLD.commercials_summary,
                'total_amount', OLD.total_amount,
                'updated_at', OLD.updated_at
            ),
            'Version ' || OLD.current_version || ' snapshot',
            NEW.created_by
        );
        
        NEW.current_version := OLD.current_version + 1;
    END IF;
    
    NEW.updated_at := now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger for proposal versioning
CREATE TRIGGER trigger_create_proposal_version
BEFORE UPDATE ON public.sales_proposals
FOR EACH ROW
EXECUTE FUNCTION create_proposal_version();

-- Insert default proposal template
INSERT INTO public.proposal_templates (
    template_name,
    description,
    is_default,
    cover_template,
    executive_summary_template,
    about_company_template,
    scope_template,
    why_us_template,
    terms_template
) VALUES (
    'Standard Enterprise Proposal',
    'Default template for enterprise sales proposals',
    true,
    'Business Proposal for {{client_name}}',
    'We are pleased to present this proposal for {{services}} to address your business needs.',
    'Cybaem Tech is a leading provider of IT services and solutions, helping businesses transform digitally.',
    'The following services are included in this proposal:',
    'With over a decade of experience and 500+ satisfied clients, Cybaem Tech stands as a trusted partner.',
    'This proposal is valid for 30 days. Please sign and return to proceed with the engagement.'
);