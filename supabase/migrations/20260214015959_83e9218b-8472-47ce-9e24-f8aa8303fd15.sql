
-- Tags table for universal tagging system
CREATE TABLE public.tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#6366f1',
  description TEXT,
  tenant_id TEXT DEFAULT '00000000-0000-0000-0000-000000000001',
  created_by UUID REFERENCES auth.users(id),
  is_global BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(name, tenant_id)
);

-- Entity tags junction table
CREATE TABLE public.entity_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  tagged_by UUID REFERENCES auth.users(id),
  tenant_id TEXT DEFAULT '00000000-0000-0000-0000-000000000001',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(entity_type, entity_id, tag_id)
);

-- Bulk edit audit log
CREATE TABLE public.bulk_edit_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  entity_type TEXT NOT NULL,
  entity_ids UUID[] NOT NULL,
  field_changed TEXT NOT NULL,
  old_values JSONB,
  new_value TEXT NOT NULL,
  record_count INT NOT NULL,
  tenant_id TEXT DEFAULT '00000000-0000-0000-0000-000000000001',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_entity_tags_entity ON public.entity_tags(entity_type, entity_id);
CREATE INDEX idx_entity_tags_tag ON public.entity_tags(tag_id);
CREATE INDEX idx_tags_tenant ON public.tags(tenant_id);
CREATE INDEX idx_bulk_edit_audit_user ON public.bulk_edit_audit(user_id);

-- Enable RLS
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entity_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bulk_edit_audit ENABLE ROW LEVEL SECURITY;

-- Tags policies
CREATE POLICY "Authenticated users can view tags" ON public.tags
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can create tags" ON public.tags
FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Tag creators and admins can update tags" ON public.tags
FOR UPDATE TO authenticated USING (
  auth.uid() = created_by OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Admins can delete tags" ON public.tags
FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Entity tags policies
CREATE POLICY "Authenticated users can view entity tags" ON public.entity_tags
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can add entity tags" ON public.entity_tags
FOR INSERT TO authenticated WITH CHECK (auth.uid() = tagged_by);

CREATE POLICY "Tag adders and admins can remove entity tags" ON public.entity_tags
FOR DELETE TO authenticated USING (
  auth.uid() = tagged_by OR public.has_role(auth.uid(), 'admin')
);

-- Bulk edit audit policies
CREATE POLICY "Authenticated users can view bulk edit audit" ON public.bulk_edit_audit
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert bulk edit audit" ON public.bulk_edit_audit
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Trigger for tags updated_at
CREATE TRIGGER update_tags_updated_at
BEFORE UPDATE ON public.tags
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
