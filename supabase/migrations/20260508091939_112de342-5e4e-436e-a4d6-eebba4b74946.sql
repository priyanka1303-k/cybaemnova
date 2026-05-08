
ALTER TABLE public.call_recordings
  ADD COLUMN IF NOT EXISTS action_items jsonb,
  ADD COLUMN IF NOT EXISTS follow_up_text text,
  ADD COLUMN IF NOT EXISTS quality_score integer,
  ADD COLUMN IF NOT EXISTS agent_score integer,
  ADD COLUMN IF NOT EXISTS csat_score integer,
  ADD COLUMN IF NOT EXISTS transcript_segments jsonb,
  ADD COLUMN IF NOT EXISTS language text,
  ADD COLUMN IF NOT EXISTS analyzed_at timestamptz,
  ADD COLUMN IF NOT EXISTS search_tsv tsvector
    GENERATED ALWAYS AS (to_tsvector('simple', coalesce(transcription,'') || ' ' || coalesce(summary,''))) STORED;

CREATE INDEX IF NOT EXISTS idx_recordings_fts ON public.call_recordings USING gin (search_tsv);
CREATE INDEX IF NOT EXISTS idx_recordings_quality ON public.call_recordings(quality_score);
CREATE INDEX IF NOT EXISTS idx_recordings_sentiment ON public.call_recordings(sentiment);

CREATE TABLE IF NOT EXISTS public.call_ai_automations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  call_id uuid NOT NULL REFERENCES public.calls(id) ON DELETE CASCADE,
  recording_id uuid REFERENCES public.call_recordings(id) ON DELETE SET NULL,
  automation_type text NOT NULL,
  target_table text,
  target_id uuid,
  payload jsonb,
  status text NOT NULL DEFAULT 'created',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_automations_call ON public.call_ai_automations(call_id);
CREATE INDEX IF NOT EXISTS idx_ai_automations_tenant ON public.call_ai_automations(tenant_id);

ALTER TABLE public.call_ai_automations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ai_automations_tenant_select" ON public.call_ai_automations;
CREATE POLICY "ai_automations_tenant_select" ON public.call_ai_automations
  FOR SELECT TO authenticated
  USING (tenant_id = get_current_tenant_id() AND EXISTS (
    SELECT 1 FROM public.calls c WHERE c.id = call_ai_automations.call_id
      AND (c.agent_user_id = auth.uid()
        OR has_role(auth.uid(),'admin'::app_role)
        OR has_role(auth.uid(),'tenant_admin'::app_role)
        OR has_role(auth.uid(),'founder'::app_role)
        OR has_role(auth.uid(),'sales_manager'::app_role)
        OR has_role(auth.uid(),'operations_manager'::app_role))
  ));

DROP POLICY IF EXISTS "ai_automations_service_insert" ON public.call_ai_automations;
CREATE POLICY "ai_automations_service_insert" ON public.call_ai_automations
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_current_tenant_id());
