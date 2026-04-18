import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useEffect } from 'react';

export interface NoteComment {
  id: string;
  tenant_id: string;
  note_id: string;
  parent_comment_id: string | null;
  body: string;
  mentioned_user_ids: string[];
  created_by: string;
  created_at: string;
  updated_at: string;
  author?: { id: string; full_name: string | null; email: string | null; avatar_url: string | null };
}

export const useNoteComments = (noteId: string | null) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ['note_comments', noteId],
    enabled: !!noteId && !!user,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('note_comments')
        .select('*')
        .eq('note_id', noteId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      const rows = (data || []) as NoteComment[];

      // Hydrate author profiles in batch
      const ids = Array.from(new Set(rows.map(r => r.created_by)));
      if (ids.length === 0) return rows;
      const { data: profiles } = await (supabase as any)
        .from('profiles')
        .select('id, full_name, email, avatar_url')
        .in('id', ids);
      const map = new Map((profiles || []).map((p: any) => [p.id, p]));
      return rows.map(r => ({ ...r, author: map.get(r.created_by) as any }));
    },
  });

  // Realtime
  useEffect(() => {
    if (!noteId) return;
    const ch = supabase
      .channel(`note_comments:${noteId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'note_comments', filter: `note_id=eq.${noteId}` }, () => {
        qc.invalidateQueries({ queryKey: ['note_comments', noteId] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [noteId, qc]);

  const addComment = useMutation({
    mutationFn: async (input: { body: string; mentioned_user_ids?: string[]; parent_comment_id?: string | null }) => {
      if (!user || !noteId) throw new Error('Not authenticated');
      const mentions = input.mentioned_user_ids || [];
      const { data, error } = await (supabase as any)
        .from('note_comments')
        .insert({
          note_id: noteId,
          body: input.body,
          mentioned_user_ids: mentions,
          parent_comment_id: input.parent_comment_id ?? null,
        })
        .select('*')
        .single();
      if (error) throw error;

      // Create per-user mention rows
      if (mentions.length > 0) {
        const rows = mentions.map((uid) => ({
          note_id: noteId,
          comment_id: data.id,
          mentioned_user_id: uid,
        }));
        await (supabase as any).from('note_mentions').insert(rows);
      }
      return data as NoteComment;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['note_comments', noteId] }),
    onError: (e: any) => toast({ title: 'Could not post comment', description: e.message, variant: 'destructive' }),
  });

  const deleteComment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('note_comments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['note_comments', noteId] }),
  });

  return {
    comments: query.data || [],
    isLoading: query.isLoading,
    addComment,
    deleteComment,
  };
};
