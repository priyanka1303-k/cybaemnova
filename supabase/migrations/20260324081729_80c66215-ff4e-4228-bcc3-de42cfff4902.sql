
-- Add new fields to amc_contracts
ALTER TABLE public.amc_contracts 
  ADD COLUMN IF NOT EXISTS support_type text DEFAULT 'remote',
  ADD COLUMN IF NOT EXISTS visit_frequency text DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS contract_type text DEFAULT 'amc';

-- Add AMC-linked fields to assets
ALTER TABLE public.assets
  ADD COLUMN IF NOT EXISTS amc_contract_id uuid REFERENCES public.amc_contracts(id),
  ADD COLUMN IF NOT EXISTS last_service_date date,
  ADD COLUMN IF NOT EXISTS next_visit_date date,
  ADD COLUMN IF NOT EXISTS health_status text DEFAULT 'healthy';

-- Add asset_id to amc_service_visits for linking visits to specific assets
ALTER TABLE public.amc_service_visits
  ADD COLUMN IF NOT EXISTS asset_id uuid REFERENCES public.assets(id);
