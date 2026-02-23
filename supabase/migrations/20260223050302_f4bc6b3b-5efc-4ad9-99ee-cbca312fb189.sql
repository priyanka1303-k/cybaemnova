
ALTER TABLE public.leads DROP CONSTRAINT leads_lead_priority_check;
ALTER TABLE public.leads ADD CONSTRAINT leads_lead_priority_check CHECK (lead_priority = ANY (ARRAY['high', 'medium', 'low', 'hot', 'warm', 'cold']));
