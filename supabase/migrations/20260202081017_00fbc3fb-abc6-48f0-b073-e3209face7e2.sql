-- Backup Job Status Enum
CREATE TYPE public.backup_status AS ENUM ('pending', 'in_progress', 'completed', 'failed');
CREATE TYPE public.backup_type AS ENUM ('manual', 'scheduled');
CREATE TYPE public.clear_scope AS ENUM ('transactional', 'full_reset');
CREATE TYPE public.restore_mode AS ENUM ('full', 'partial');

-- Backup Jobs Table
CREATE TABLE public.backup_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  created_by UUID REFERENCES public.profiles(id),
  backup_type backup_type NOT NULL DEFAULT 'manual',
  status backup_status NOT NULL DEFAULT 'pending',
  file_name TEXT,
  file_size_bytes BIGINT,
  file_url TEXT,
  modules_included JSONB DEFAULT '[]'::jsonb,
  include_audit_logs BOOLEAN DEFAULT false,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Backup Schedule Configuration
CREATE TABLE public.backup_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  created_by UUID REFERENCES public.profiles(id),
  schedule_type TEXT NOT NULL CHECK (schedule_type IN ('daily', 'weekly', 'monthly')),
  is_enabled BOOLEAN DEFAULT true,
  include_audit_logs BOOLEAN DEFAULT false,
  retention_days INTEGER DEFAULT 30,
  last_run_at TIMESTAMP WITH TIME ZONE,
  next_run_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Data Clear Logs (Audit for dangerous operations)
CREATE TABLE public.data_clear_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  cleared_by UUID REFERENCES public.profiles(id) NOT NULL,
  clear_scope clear_scope NOT NULL,
  modules_cleared JSONB NOT NULL,
  records_deleted JSONB, -- Count per table
  backup_id UUID REFERENCES public.backup_jobs(id), -- Optional pre-clear backup
  confirmation_phrase TEXT,
  ip_address TEXT,
  status TEXT NOT NULL DEFAULT 'completed',
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Restore Logs
CREATE TABLE public.restore_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  restored_by UUID REFERENCES public.profiles(id) NOT NULL,
  backup_id UUID REFERENCES public.backup_jobs(id) NOT NULL,
  restore_mode restore_mode NOT NULL,
  modules_restored JSONB,
  records_restored JSONB,
  status TEXT NOT NULL DEFAULT 'pending',
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.backup_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_clear_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restore_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for backup_jobs
CREATE POLICY "Admins can manage backup jobs for their tenant"
  ON public.backup_jobs
  FOR ALL
  USING (
    tenant_id IS NULL OR 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

-- RLS Policies for backup_schedules
CREATE POLICY "Admins can manage backup schedules for their tenant"
  ON public.backup_schedules
  FOR ALL
  USING (
    tenant_id IS NULL OR 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

-- RLS Policies for data_clear_logs
CREATE POLICY "Admins can view data clear logs for their tenant"
  ON public.data_clear_logs
  FOR SELECT
  USING (
    tenant_id IS NULL OR 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

CREATE POLICY "Admins can insert data clear logs"
  ON public.data_clear_logs
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- RLS Policies for restore_logs
CREATE POLICY "Admins can view restore logs for their tenant"
  ON public.restore_logs
  FOR SELECT
  USING (
    tenant_id IS NULL OR 
    public.has_tenant_access(auth.uid(), tenant_id)
  );

CREATE POLICY "Admins can insert restore logs"
  ON public.restore_logs
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Indexes
CREATE INDEX idx_backup_jobs_tenant ON public.backup_jobs(tenant_id);
CREATE INDEX idx_backup_jobs_status ON public.backup_jobs(status);
CREATE INDEX idx_backup_schedules_tenant ON public.backup_schedules(tenant_id);
CREATE INDEX idx_data_clear_logs_tenant ON public.data_clear_logs(tenant_id);
CREATE INDEX idx_restore_logs_tenant ON public.restore_logs(tenant_id);

-- Function to get backup-able tables for a tenant
CREATE OR REPLACE FUNCTION public.get_tenant_data_counts(p_tenant_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_counts JSONB := '{}'::jsonb;
  v_tenant_filter TEXT;
BEGIN
  -- Build tenant filter
  IF p_tenant_id IS NOT NULL THEN
    v_tenant_filter := ' WHERE tenant_id = ' || quote_literal(p_tenant_id);
  ELSE
    v_tenant_filter := ' WHERE tenant_id IS NULL';
  END IF;
  
  -- Count major tables (simplified - actual counts)
  SELECT jsonb_build_object(
    'clients', (SELECT COUNT(*) FROM public.clients),
    'leads', (SELECT COUNT(*) FROM public.leads),
    'closures', (SELECT COUNT(*) FROM public.closures),
    'ai_prospects', (SELECT COUNT(*) FROM public.ai_prospects),
    'service_work_items', (SELECT COUNT(*) FROM public.service_work_items),
    'tasks', (SELECT COUNT(*) FROM public.tasks),
    'chat_messages', (SELECT COUNT(*) FROM public.chat_messages),
    'profiles', (SELECT COUNT(*) FROM public.profiles)
  ) INTO v_counts;
  
  RETURN v_counts;
END;
$$;