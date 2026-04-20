import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useEffect } from 'react';

export interface NoteBlock {
  id: string;
  tenant_id: string;
  note_id: string;
  block_type: 'text' | 'image' | 'embed' | 'sticky';
  content: any;
  x: number;
  y: number;
  width: number;
  height: number;
  z_index: number;
  rotation: number;
  color: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export const useNoteBlocks = (noteId: string | null) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ['note_blocks', noteId],
    enabled: !!noteId && !!user,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('note_blocks')
        .select('*')
        .eq('note_id', noteId)
        .order('z_index', { ascending: true });
      if (error) throw error;
      return (data || []) as NoteBlock[];
    },
  });

  // Realtime sync
  useEffect(() => {
    if (!noteId) return;
    const ch = supabase
      .channel(`note_blocks:${noteId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'note_blocks', filter: `note_id=eq.${noteId}` }, () => {
        qc.invalidateQueries({ queryKey: ['note_blocks', noteId] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [noteId, qc]);

  const createBlock = useMutation({
    mutationFn: async (input: Partial<NoteBlock>) => {
      if (!user || !noteId) throw new Error('Not authenticated');
      const { data: profile } = await (supabase as any).from('profiles').select('tenant_id').eq('id', user.id).maybeSingle();
      const { data, error } = await (supabase as any).from('note_blocks').insert({
        note_id: noteId,
        tenant_id: profile?.tenant_id,
        block_type: input.block_type ?? 'text',
        content: input.content ?? { html: '' },
        x: input.x ?? 60,
        y: input.y ?? 60,
        width: input.width ?? 320,
        height: input.height ?? 180,
        z_index: input.z_index ?? 1,
        color: input.color ?? null,
        created_by: user.id,
      }).select('*').single();
      if (error) throw error;
      return data as NoteBlock;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['note_blocks', noteId] }),
    onError: (e: any) => toast({ title: 'Could not add block', description: e.message, variant: 'destructive' }),
  });

  const updateBlock = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<NoteBlock> }) => {
      const { error } = await (supabase as any).from('note_blocks').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['note_blocks', noteId] }),
  });

  const deleteBlock = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('note_blocks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['note_blocks', noteId] }),
  });

  return {
    blocks: query.data || [],
    isLoading: query.isLoading,
    createBlock,
    updateBlock,
    deleteBlock,
  };
};
