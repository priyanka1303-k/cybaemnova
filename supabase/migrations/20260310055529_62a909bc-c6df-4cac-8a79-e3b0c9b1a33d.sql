
-- 1. Add new prospect statuses
ALTER TYPE public.prospect_status ADD VALUE IF NOT EXISTS 'requirement_received';
ALTER TYPE public.prospect_status ADD VALUE IF NOT EXISTS 'nurturing';

-- 2. Add new lead (call_status) statuses
ALTER TYPE public.call_status ADD VALUE IF NOT EXISTS 'requirement_discussion';
ALTER TYPE public.call_status ADD VALUE IF NOT EXISTS 'proposal_required';
ALTER TYPE public.call_status ADD VALUE IF NOT EXISTS 'converted_to_deal';

-- 3. Add new target types for lead generation / digital marketing
ALTER TYPE public.target_type ADD VALUE IF NOT EXISTS 'lead_generation';
ALTER TYPE public.target_type ADD VALUE IF NOT EXISTS 'mql';
ALTER TYPE public.target_type ADD VALUE IF NOT EXISTS 'conversion_rate';
ALTER TYPE public.target_type ADD VALUE IF NOT EXISTS 'campaign_leads';
ALTER TYPE public.target_type ADD VALUE IF NOT EXISTS 'cost_per_lead';

-- 4. Add lead_source tracking column to performance_targets
ALTER TABLE public.performance_targets ADD COLUMN IF NOT EXISTS lead_source text;
