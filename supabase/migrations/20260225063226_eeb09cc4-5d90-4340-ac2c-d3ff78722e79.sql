
-- Add 'crm_lead' to the prospect_data_source enum
ALTER TYPE public.prospect_data_source ADD VALUE IF NOT EXISTS 'crm_lead';
