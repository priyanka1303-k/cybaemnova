
ALTER TABLE public.leads 
ADD COLUMN IF NOT EXISTS quotation_workflow_status text DEFAULT 'not_started',
ADD COLUMN IF NOT EXISTS quotation_workflow_updated_at timestamptz,
ADD COLUMN IF NOT EXISTS quotation_workflow_updated_by uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS quotation_workflow_notes text;
