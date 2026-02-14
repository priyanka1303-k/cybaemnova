import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface Tag {
  id: string;
  name: string;
  color: string;
  description: string | null;
  is_global: boolean;
  created_by: string | null;
  created_at: string;
}

export interface EntityTag {
  id: string;
  entity_type: string;
  entity_id: string;
  tag_id: string;
  tagged_by: string | null;
  created_at: string;
  tag?: Tag;
}

export const useTags = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tags = [], isLoading } = useQuery({
    queryKey: ['tags'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tags')
        .select('*')
        .order('name');
      if (error) throw error;
      return data as Tag[];
    },
  });

  const createTag = useMutation({
    mutationFn: async (tag: { name: string; color: string; description?: string }) => {
      const { data, error } = await supabase
        .from('tags')
        .insert({ ...tag, created_by: user?.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      toast({ title: 'Tag created' });
    },
    onError: (e: Error) => {
      toast({ title: 'Failed to create tag', description: e.message, variant: 'destructive' });
    },
  });

  const deleteTag = useMutation({
    mutationFn: async (tagId: string) => {
      const { error } = await supabase.from('tags').delete().eq('id', tagId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      queryClient.invalidateQueries({ queryKey: ['entity-tags'] });
      toast({ title: 'Tag deleted' });
    },
  });

  return { tags, isLoading, createTag, deleteTag };
};

export const useEntityTags = (entityType: string, entityId?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: entityTags = [], isLoading } = useQuery({
    queryKey: ['entity-tags', entityType, entityId],
    queryFn: async () => {
      let query = supabase
        .from('entity_tags')
        .select('*, tag:tags(*)')
        .eq('entity_type', entityType);
      
      if (entityId) {
        query = query.eq('entity_id', entityId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as (EntityTag & { tag: Tag })[];
    },
    enabled: !!entityType,
  });

  const addTag = useMutation({
    mutationFn: async ({ entityId: eid, tagId }: { entityId: string; tagId: string }) => {
      const { error } = await supabase.from('entity_tags').insert({
        entity_type: entityType,
        entity_id: eid,
        tag_id: tagId,
        tagged_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity-tags', entityType] });
    },
  });

  const removeTag = useMutation({
    mutationFn: async ({ entityId: eid, tagId }: { entityId: string; tagId: string }) => {
      const { error } = await supabase
        .from('entity_tags')
        .delete()
        .eq('entity_type', entityType)
        .eq('entity_id', eid)
        .eq('tag_id', tagId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entity-tags', entityType] });
    },
  });

  const bulkAddTag = useMutation({
    mutationFn: async ({ entityIds, tagId }: { entityIds: string[]; tagId: string }) => {
      const rows = entityIds.map(eid => ({
        entity_type: entityType,
        entity_id: eid,
        tag_id: tagId,
        tagged_by: user?.id,
      }));
      const { error } = await supabase.from('entity_tags').upsert(rows, { onConflict: 'entity_type,entity_id,tag_id' });
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['entity-tags', entityType] });
      toast({ title: `Tag added to ${vars.entityIds.length} records` });
    },
  });

  const bulkRemoveTag = useMutation({
    mutationFn: async ({ entityIds, tagId }: { entityIds: string[]; tagId: string }) => {
      const { error } = await supabase
        .from('entity_tags')
        .delete()
        .eq('entity_type', entityType)
        .eq('tag_id', tagId)
        .in('entity_id', entityIds);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['entity-tags', entityType] });
      toast({ title: `Tag removed from ${vars.entityIds.length} records` });
    },
  });

  // Group tags by entity
  const tagsByEntity = entityTags.reduce<Record<string, Tag[]>>((acc, et) => {
    if (!acc[et.entity_id]) acc[et.entity_id] = [];
    if (et.tag) acc[et.entity_id].push(et.tag);
    return acc;
  }, {});

  return {
    entityTags,
    tagsByEntity,
    isLoading,
    addTag,
    removeTag,
    bulkAddTag,
    bulkRemoveTag,
  };
};
