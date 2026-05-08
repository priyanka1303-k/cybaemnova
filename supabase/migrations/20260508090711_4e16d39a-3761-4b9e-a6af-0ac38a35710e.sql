
CREATE TABLE IF NOT EXISTS public.ring_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  strategy TEXT NOT NULL DEFAULT 'ringall',
  ring_seconds INT NOT NULL DEFAULT 20,
  fallback_extension TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.ring_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_all_ring_groups" ON public.ring_groups FOR ALL
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE TABLE IF NOT EXISTS public.ring_group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  ring_group_id UUID NOT NULL REFERENCES public.ring_groups(id) ON DELETE CASCADE,
  extension TEXT NOT NULL,
  ring_order INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.ring_group_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_all_rgm" ON public.ring_group_members FOR ALL
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE TABLE IF NOT EXISTS public.agent_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, name)
);
ALTER TABLE public.agent_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_all_skills" ON public.agent_skills FOR ALL
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE TABLE IF NOT EXISTS public.extension_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  extension TEXT NOT NULL,
  skill_id UUID NOT NULL REFERENCES public.agent_skills(id) ON DELETE CASCADE,
  proficiency INT NOT NULL DEFAULT 5 CHECK (proficiency BETWEEN 1 AND 10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, extension, skill_id)
);
ALTER TABLE public.extension_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_all_ext_skills" ON public.extension_skills FOR ALL
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE TABLE IF NOT EXISTS public.agent_presence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  extension TEXT NOT NULL,
  user_id UUID,
  status TEXT NOT NULL DEFAULT 'offline',
  current_call_id UUID,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, extension)
);
ALTER TABLE public.agent_presence ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_all_presence" ON public.agent_presence FOR ALL
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()))
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE TABLE IF NOT EXISTS public.supervisor_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  supervisor_id UUID NOT NULL,
  action TEXT NOT NULL,
  target_extension TEXT,
  target_call_id UUID,
  payload JSONB,
  result TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.supervisor_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_select_supervisor_actions" ON public.supervisor_actions FOR SELECT
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "tenant_insert_supervisor_actions" ON public.supervisor_actions FOR INSERT
  WITH CHECK (
    tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
    AND supervisor_id = auth.uid()
  );

ALTER TABLE public.call_queues
  ADD COLUMN IF NOT EXISTS required_skill_id UUID REFERENCES public.agent_skills(id),
  ADD COLUMN IF NOT EXISTS overflow_queue_id UUID REFERENCES public.call_queues(id),
  ADD COLUMN IF NOT EXISTS sla_seconds INT NOT NULL DEFAULT 60;

ALTER TABLE public.calls
  ADD COLUMN IF NOT EXISTS queue_id UUID REFERENCES public.call_queues(id),
  ADD COLUMN IF NOT EXISTS current_agent_extension TEXT,
  ADD COLUMN IF NOT EXISTS wait_time_seconds INT,
  ADD COLUMN IF NOT EXISTS sla_breached BOOLEAN NOT NULL DEFAULT false;

ALTER PUBLICATION supabase_realtime ADD TABLE public.agent_presence;

CREATE INDEX IF NOT EXISTS idx_rgm_group ON public.ring_group_members(ring_group_id);
CREATE INDEX IF NOT EXISTS idx_extskills_ext ON public.extension_skills(tenant_id, extension);
CREATE INDEX IF NOT EXISTS idx_presence_tenant ON public.agent_presence(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_calls_queue ON public.calls(queue_id, status);
