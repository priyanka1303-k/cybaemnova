
-- Create entity_comments table for leads and prospects conversations
CREATE TABLE public.entity_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('lead', 'prospect')),
  entity_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_edited BOOLEAN NOT NULL DEFAULT false,
  edited_at TIMESTAMPTZ,
  tenant_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fast lookups
CREATE INDEX idx_entity_comments_entity ON public.entity_comments(entity_type, entity_id);
CREATE INDEX idx_entity_comments_user ON public.entity_comments(user_id);
CREATE INDEX idx_entity_comments_tenant ON public.entity_comments(tenant_id);

-- Enable RLS
ALTER TABLE public.entity_comments ENABLE ROW LEVEL SECURITY;

-- RLS Policies using get_user_tenant_id for tenant isolation
CREATE POLICY "Users can view comments"
  ON public.entity_comments FOR SELECT
  TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "Users can insert own comments"
  ON public.entity_comments FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND tenant_id = public.get_user_tenant_id());

CREATE POLICY "Users can update own comments or admin"
  ON public.entity_comments FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid() 
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Users can delete own comments or admin"
  ON public.entity_comments FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid() 
    OR public.has_role(auth.uid(), 'admin')
  );

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.entity_comments;
