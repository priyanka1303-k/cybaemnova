
-- Add soft delete columns to core business tables
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS deleted_by uuid DEFAULT NULL;

ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS deleted_by uuid DEFAULT NULL;

ALTER TABLE public.closures ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;
ALTER TABLE public.closures ADD COLUMN IF NOT EXISTS deleted_by uuid DEFAULT NULL;

ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS deleted_by uuid DEFAULT NULL;

ALTER TABLE public.ai_prospects ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;
ALTER TABLE public.ai_prospects ADD COLUMN IF NOT EXISTS deleted_by uuid DEFAULT NULL;

ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS deleted_by uuid DEFAULT NULL;

ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS deleted_by uuid DEFAULT NULL;

-- Create deletion_audit_logs table
CREATE TABLE IF NOT EXISTS public.deletion_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  entity_name text,
  deletion_type text NOT NULL DEFAULT 'soft', -- 'soft' or 'hard'
  action text NOT NULL DEFAULT 'delete', -- 'delete', 'restore', 'bulk_delete'
  record_count int DEFAULT 1,
  metadata jsonb DEFAULT '{}',
  tenant_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.deletion_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own tenant deletion logs"
  ON public.deletion_audit_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert deletion logs"
  ON public.deletion_audit_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for soft delete filtering
CREATE INDEX IF NOT EXISTS idx_clients_deleted_at ON public.clients (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_leads_deleted_at ON public.leads (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_closures_deleted_at ON public.closures (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_prospects_deleted_at ON public.prospects (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_ai_prospects_deleted_at ON public.ai_prospects (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_deleted_at ON public.tasks (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_projects_deleted_at ON public.projects (deleted_at) WHERE deleted_at IS NULL;
