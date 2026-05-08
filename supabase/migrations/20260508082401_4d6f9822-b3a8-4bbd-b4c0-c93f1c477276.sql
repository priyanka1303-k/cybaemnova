
-- Queue strategies enum
DO $$ BEGIN
  CREATE TYPE public.queue_strategy AS ENUM ('ringall','rrmemory','leastrecent','fewestcalls','random','linear');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ===== call_queues =====
CREATE TABLE IF NOT EXISTS public.call_queues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  strategy public.queue_strategy NOT NULL DEFAULT 'rrmemory',
  timeout INT NOT NULL DEFAULT 20,
  retry INT NOT NULL DEFAULT 2,
  wrapuptime INT NOT NULL DEFAULT 5,
  max_wait_seconds INT NOT NULL DEFAULT 300,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, name)
);
ALTER TABLE public.call_queues ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant read queues" ON public.call_queues FOR SELECT
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "admin manage queues" ON public.call_queues FOR ALL
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
         AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'tenant_admin') OR public.has_role(auth.uid(),'founder')))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- ===== call_queue_members =====
CREATE TABLE IF NOT EXISTS public.call_queue_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_id UUID NOT NULL REFERENCES public.call_queues(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  extension TEXT NOT NULL,
  priority INT NOT NULL DEFAULT 1,
  is_paused BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(queue_id, extension)
);
ALTER TABLE public.call_queue_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant read queue members" ON public.call_queue_members FOR SELECT
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "admin manage queue members" ON public.call_queue_members FOR ALL
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
         AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'tenant_admin') OR public.has_role(auth.uid(),'founder')))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- ===== ivr_flows =====
CREATE TABLE IF NOT EXISTS public.ivr_flows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  flow_data JSONB NOT NULL DEFAULT '{"nodes":[],"edges":[]}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.ivr_flows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant read ivr" ON public.ivr_flows FOR SELECT
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "admin manage ivr" ON public.ivr_flows FOR ALL
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
         AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'tenant_admin') OR public.has_role(auth.uid(),'founder')))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- Only one default per tenant
CREATE UNIQUE INDEX IF NOT EXISTS ivr_flows_one_default_per_tenant
  ON public.ivr_flows(tenant_id) WHERE is_default = true;

-- ===== voicemails =====
CREATE TABLE IF NOT EXISTS public.voicemails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  extension TEXT NOT NULL,
  caller_number TEXT,
  caller_name TEXT,
  duration_seconds INT NOT NULL DEFAULT 0,
  audio_path TEXT,
  transcription TEXT,
  is_listened BOOLEAN NOT NULL DEFAULT false,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  lead_id UUID,
  call_id UUID,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.voicemails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "agent read own voicemails" ON public.voicemails FOR SELECT
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
         AND (extension IN (SELECT extension FROM public.sip_extensions WHERE user_id = auth.uid())
              OR public.has_role(auth.uid(),'admin')
              OR public.has_role(auth.uid(),'tenant_admin')
              OR public.has_role(auth.uid(),'founder')));

CREATE POLICY "agent update own voicemails" ON public.voicemails FOR UPDATE
  USING (tenant_id = public.get_user_tenant_id(auth.uid())
         AND extension IN (SELECT extension FROM public.sip_extensions WHERE user_id = auth.uid()));

CREATE POLICY "service insert voicemails" ON public.voicemails FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE INDEX IF NOT EXISTS voicemails_ext_received_idx
  ON public.voicemails(tenant_id, extension, received_at DESC);

-- updated_at triggers
CREATE TRIGGER trg_call_queues_updated BEFORE UPDATE ON public.call_queues
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_ivr_flows_updated BEFORE UPDATE ON public.ivr_flows
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
