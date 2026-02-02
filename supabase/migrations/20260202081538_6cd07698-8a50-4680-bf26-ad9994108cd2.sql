-- Cloud Backup Configuration
CREATE TABLE public.cloud_backup_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  provider TEXT NOT NULL CHECK (provider IN ('aws_s3', 'azure_blob', 'none')),
  bucket_name TEXT,
  region TEXT,
  path_prefix TEXT DEFAULT 'backups/',
  is_enabled BOOLEAN DEFAULT false,
  encrypt_before_upload BOOLEAN DEFAULT true,
  keep_local_copy BOOLEAN DEFAULT true,
  last_sync_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(tenant_id)
);

-- Environment Configuration
CREATE TABLE public.environment_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  environment_label TEXT NOT NULL CHECK (environment_label IN ('production', 'staging', 'demo', 'development')),
  is_current BOOLEAN DEFAULT true,
  allow_restore_from TEXT[] DEFAULT '{}',
  allow_restore_to TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(tenant_id)
);

-- Demo Reset Logs
CREATE TABLE public.demo_reset_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  reset_by UUID REFERENCES public.profiles(id) NOT NULL,
  reset_type TEXT NOT NULL CHECK (reset_type IN ('demo_reset', 'full_reset', 'anonymization')),
  modules_cleared JSONB NOT NULL DEFAULT '[]',
  records_deleted JSONB,
  backup_created_before BOOLEAN DEFAULT false,
  backup_id UUID REFERENCES public.backup_jobs(id),
  sample_data_loaded BOOLEAN DEFAULT false,
  duration_seconds INTEGER,
  status TEXT NOT NULL DEFAULT 'completed',
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Data Anonymization Logs
CREATE TABLE public.anonymization_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  anonymized_by UUID REFERENCES public.profiles(id) NOT NULL,
  anonymization_scope TEXT NOT NULL CHECK (anonymization_scope IN ('clients', 'contacts', 'full')),
  tables_processed JSONB NOT NULL,
  records_anonymized JSONB,
  preserve_structure BOOLEAN DEFAULT true,
  preserve_relationships BOOLEAN DEFAULT true,
  mask_financials BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'completed',
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Cross-Environment Restore Logs
CREATE TABLE public.cross_env_restore_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  restored_by UUID REFERENCES public.profiles(id) NOT NULL,
  source_environment TEXT NOT NULL,
  target_environment TEXT NOT NULL,
  backup_id UUID REFERENCES public.backup_jobs(id),
  restore_mode TEXT NOT NULL CHECK (restore_mode IN ('full', 'partial')),
  modules_restored JSONB,
  pre_restore_backup_id UUID REFERENCES public.backup_jobs(id),
  status TEXT NOT NULL DEFAULT 'pending',
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.cloud_backup_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.environment_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_reset_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anonymization_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cross_env_restore_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins can manage cloud backup config"
  ON public.cloud_backup_config FOR ALL
  USING (tenant_id IS NULL OR public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Admins can manage environment config"
  ON public.environment_config FOR ALL
  USING (tenant_id IS NULL OR public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Admins can view demo reset logs"
  ON public.demo_reset_logs FOR SELECT
  USING (tenant_id IS NULL OR public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Admins can insert demo reset logs"
  ON public.demo_reset_logs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can view anonymization logs"
  ON public.anonymization_logs FOR SELECT
  USING (tenant_id IS NULL OR public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Admins can insert anonymization logs"
  ON public.anonymization_logs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can view cross env restore logs"
  ON public.cross_env_restore_logs FOR SELECT
  USING (tenant_id IS NULL OR public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Admins can insert cross env restore logs"
  ON public.cross_env_restore_logs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Indexes
CREATE INDEX idx_demo_reset_logs_tenant ON public.demo_reset_logs(tenant_id);
CREATE INDEX idx_anonymization_logs_tenant ON public.anonymization_logs(tenant_id);
CREATE INDEX idx_cross_env_restore_logs_tenant ON public.cross_env_restore_logs(tenant_id);