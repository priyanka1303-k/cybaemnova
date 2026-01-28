-- =============================================
-- CLIENTS & CLIENT INTELLIGENCE TABLES
-- =============================================

-- Create clients table (master client records)
CREATE TABLE public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  
  -- Core identity
  business_name TEXT NOT NULL,
  contact_person TEXT,
  mobile TEXT NOT NULL,
  email TEXT,
  city TEXT,
  website_url TEXT,
  
  -- Classification
  industry_id UUID REFERENCES public.industries(id),
  company_size TEXT, -- 'micro', 'small', 'medium', 'large', 'enterprise'
  
  -- Ownership
  primary_sales_executive_id UUID REFERENCES public.profiles(id),
  assigned_relationship_manager_id UUID REFERENCES public.profiles(id),
  
  -- CLV Metrics (computed/cached)
  total_revenue_collected NUMERIC(12,2) DEFAULT 0,
  total_deals_count INTEGER DEFAULT 0,
  average_deal_size NUMERIC(12,2) DEFAULT 0,
  first_purchase_date TIMESTAMP WITH TIME ZONE,
  last_purchase_date TIMESTAMP WITH TIME ZONE,
  client_age_months INTEGER DEFAULT 0,
  clv_actual NUMERIC(12,2) DEFAULT 0,
  clv_trend TEXT DEFAULT 'stable', -- 'up', 'stable', 'down'
  purchase_frequency_per_year NUMERIC(5,2) DEFAULT 0,
  
  -- Payment behavior
  payment_reliability_score INTEGER DEFAULT 50, -- 0-100
  avg_payment_delay_days INTEGER DEFAULT 0,
  
  -- Status
  status TEXT DEFAULT 'active', -- 'active', 'inactive', 'churned', 'merged'
  merged_into_client_id UUID REFERENCES public.clients(id),
  merged_at TIMESTAMP WITH TIME ZONE,
  merged_by UUID REFERENCES public.profiles(id),
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  
  -- Constraints
  UNIQUE(mobile, tenant_id)
);

-- Enable RLS
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

-- RLS Policies for clients
CREATE POLICY "Users can view clients in their tenant"
  ON public.clients FOR SELECT
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can insert clients in their tenant"
  ON public.clients FOR INSERT
  WITH CHECK (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can update clients in their tenant"
  ON public.clients FOR UPDATE
  USING (public.has_tenant_access(auth.uid(), tenant_id));

-- =============================================
-- AI RECOMMENDATIONS TABLE
-- =============================================

CREATE TABLE public.client_ai_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  
  -- Recommendation details
  recommendation_type TEXT NOT NULL, -- 'next_offer', 'upsell', 'cross_sell', 'retention'
  recommended_service_id UUID REFERENCES public.services(id),
  recommended_package TEXT,
  reasoning TEXT,
  confidence_score INTEGER, -- 0-100
  expected_revenue_min NUMERIC(12,2),
  expected_revenue_max NUMERIC(12,2),
  
  -- Input signals used
  input_signals JSONB,
  
  -- Status tracking
  status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'ignored', 'expired'
  actioned_at TIMESTAMP WITH TIME ZONE,
  actioned_by UUID REFERENCES public.profiles(id),
  action_notes TEXT,
  
  -- Validity
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (now() + INTERVAL '30 days'),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.client_ai_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view recommendations in their tenant"
  ON public.client_ai_recommendations FOR SELECT
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can insert recommendations in their tenant"
  ON public.client_ai_recommendations FOR INSERT
  WITH CHECK (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can update recommendations in their tenant"
  ON public.client_ai_recommendations FOR UPDATE
  USING (public.has_tenant_access(auth.uid(), tenant_id));

-- =============================================
-- CLIENT CONTACTS TABLE (for relationship graph)
-- =============================================

CREATE TABLE public.client_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  
  -- Contact details
  contact_name TEXT NOT NULL,
  role_title TEXT,
  mobile TEXT,
  email TEXT,
  is_primary BOOLEAN DEFAULT false,
  is_decision_maker BOOLEAN DEFAULT false,
  
  -- Engagement tracking
  last_call_date TIMESTAMP WITH TIME ZONE,
  last_meeting_date TIMESTAMP WITH TIME ZONE,
  total_interactions INTEGER DEFAULT 0,
  
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.client_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view contacts in their tenant"
  ON public.client_contacts FOR SELECT
  USING (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Users can manage contacts in their tenant"
  ON public.client_contacts FOR ALL
  USING (public.has_tenant_access(auth.uid(), tenant_id));

-- =============================================
-- CLIENT MERGE HISTORY
-- =============================================

CREATE TABLE public.client_merge_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT '00000000-0000-0000-0000-000000000001'::UUID,
  
  -- Merge details
  primary_client_id UUID NOT NULL REFERENCES public.clients(id),
  secondary_client_id UUID NOT NULL,
  
  -- Snapshot before merge
  primary_client_snapshot JSONB NOT NULL,
  secondary_client_snapshot JSONB NOT NULL,
  
  -- Merged data
  merged_leads_count INTEGER DEFAULT 0,
  merged_deals_count INTEGER DEFAULT 0,
  merged_calls_count INTEGER DEFAULT 0,
  merged_payments_count INTEGER DEFAULT 0,
  
  -- Audit
  merged_by UUID NOT NULL REFERENCES public.profiles(id),
  merge_reason TEXT,
  merge_method TEXT, -- 'manual', 'ai_suggested'
  
  -- Rollback support
  is_rolled_back BOOLEAN DEFAULT false,
  rolled_back_at TIMESTAMP WITH TIME ZONE,
  rolled_back_by UUID REFERENCES public.profiles(id),
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.client_merge_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can view merge history"
  ON public.client_merge_history FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admins can create merge records"
  ON public.client_merge_history FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- =============================================
-- LINK CLOSURES TO CLIENTS
-- =============================================

ALTER TABLE public.closures 
ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_closures_client_id ON public.closures(client_id);
CREATE INDEX IF NOT EXISTS idx_clients_mobile ON public.clients(mobile);
CREATE INDEX IF NOT EXISTS idx_clients_email ON public.clients(email);
CREATE INDEX IF NOT EXISTS idx_clients_clv ON public.clients(clv_actual DESC);

-- =============================================
-- CLV CALCULATION FUNCTION
-- =============================================

CREATE OR REPLACE FUNCTION public.calculate_client_clv(p_client_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
  v_total_revenue NUMERIC(12,2);
  v_deal_count INTEGER;
  v_avg_deal_size NUMERIC(12,2);
  v_first_purchase TIMESTAMP WITH TIME ZONE;
  v_last_purchase TIMESTAMP WITH TIME ZONE;
  v_client_age_months INTEGER;
  v_purchase_frequency NUMERIC(5,2);
  v_clv NUMERIC(12,2);
  v_prev_clv NUMERIC(12,2);
  v_trend TEXT;
BEGIN
  -- Get current CLV for trend comparison
  SELECT clv_actual INTO v_prev_clv FROM public.clients WHERE id = p_client_id;
  
  -- Calculate metrics from closures
  SELECT 
    COALESCE(SUM(amount), 0),
    COUNT(*),
    COALESCE(AVG(amount), 0),
    MIN(created_at),
    MAX(created_at)
  INTO v_total_revenue, v_deal_count, v_avg_deal_size, v_first_purchase, v_last_purchase
  FROM public.closures
  WHERE client_id = p_client_id
    AND payment_status = 'received';
  
  -- Calculate client age in months
  IF v_first_purchase IS NOT NULL THEN
    v_client_age_months := EXTRACT(MONTH FROM AGE(now(), v_first_purchase)) + 
                          (EXTRACT(YEAR FROM AGE(now(), v_first_purchase)) * 12);
  ELSE
    v_client_age_months := 0;
  END IF;
  
  -- Calculate purchase frequency per year
  IF v_client_age_months > 0 THEN
    v_purchase_frequency := (v_deal_count::NUMERIC / v_client_age_months) * 12;
  ELSE
    v_purchase_frequency := 0;
  END IF;
  
  -- Calculate CLV (simple formula: avg deal * frequency * projected years)
  v_clv := v_avg_deal_size * v_purchase_frequency * 3; -- 3-year projection
  
  -- Determine trend
  IF v_prev_clv IS NULL OR v_prev_clv = 0 THEN
    v_trend := 'stable';
  ELSIF v_clv > v_prev_clv * 1.1 THEN
    v_trend := 'up';
  ELSIF v_clv < v_prev_clv * 0.9 THEN
    v_trend := 'down';
  ELSE
    v_trend := 'stable';
  END IF;
  
  -- Update client record
  UPDATE public.clients
  SET 
    total_revenue_collected = v_total_revenue,
    total_deals_count = v_deal_count,
    average_deal_size = v_avg_deal_size,
    first_purchase_date = v_first_purchase,
    last_purchase_date = v_last_purchase,
    client_age_months = v_client_age_months,
    purchase_frequency_per_year = v_purchase_frequency,
    clv_actual = v_clv,
    clv_trend = v_trend,
    updated_at = now()
  WHERE id = p_client_id;
  
  RETURN jsonb_build_object(
    'total_revenue', v_total_revenue,
    'deal_count', v_deal_count,
    'avg_deal_size', v_avg_deal_size,
    'client_age_months', v_client_age_months,
    'purchase_frequency', v_purchase_frequency,
    'clv_actual', v_clv,
    'clv_trend', v_trend
  );
END;
$$;

-- =============================================
-- DUPLICATE DETECTION FUNCTION
-- =============================================

CREATE OR REPLACE FUNCTION public.detect_duplicate_clients(p_tenant_id UUID DEFAULT NULL)
RETURNS TABLE(
  client_a_id UUID,
  client_a_name TEXT,
  client_b_id UUID,
  client_b_name TEXT,
  match_reason TEXT,
  confidence INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  -- Match by mobile
  SELECT DISTINCT ON (LEAST(c1.id, c2.id), GREATEST(c1.id, c2.id))
    c1.id as client_a_id,
    c1.business_name as client_a_name,
    c2.id as client_b_id,
    c2.business_name as client_b_name,
    'Same mobile number'::TEXT as match_reason,
    95 as confidence
  FROM public.clients c1
  JOIN public.clients c2 ON c1.mobile = c2.mobile AND c1.id < c2.id
  WHERE c1.status = 'active' AND c2.status = 'active'
    AND (p_tenant_id IS NULL OR c1.tenant_id = p_tenant_id)
  
  UNION ALL
  
  -- Match by email
  SELECT DISTINCT ON (LEAST(c1.id, c2.id), GREATEST(c1.id, c2.id))
    c1.id,
    c1.business_name,
    c2.id,
    c2.business_name,
    'Same email address'::TEXT,
    90
  FROM public.clients c1
  JOIN public.clients c2 ON c1.email = c2.email AND c1.id < c2.id
  WHERE c1.email IS NOT NULL 
    AND c1.status = 'active' AND c2.status = 'active'
    AND (p_tenant_id IS NULL OR c1.tenant_id = p_tenant_id)
  
  UNION ALL
  
  -- Match by similar business name
  SELECT DISTINCT ON (LEAST(c1.id, c2.id), GREATEST(c1.id, c2.id))
    c1.id,
    c1.business_name,
    c2.id,
    c2.business_name,
    'Similar business name'::TEXT,
    70
  FROM public.clients c1
  JOIN public.clients c2 ON LOWER(c1.business_name) = LOWER(c2.business_name) AND c1.id < c2.id
  WHERE c1.status = 'active' AND c2.status = 'active'
    AND (p_tenant_id IS NULL OR c1.tenant_id = p_tenant_id);
END;
$$;