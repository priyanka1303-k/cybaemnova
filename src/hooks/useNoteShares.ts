import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import type { NotePermission } from './useNotes';

export interface NoteShare {
  id: string;
  tenant_id: string;
  note_id: string;
  shared_with_user_id: string | null;
  shared_with_role: string | null;
  permission: NotePermission;
  shared_by: string;
  created_at: string;
}

export const useNoteShares = (noteId: string | null) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const sharesQuery = useQuery({
    queryKey: ['note-shares', noteId],
    enabled: !!user && !!noteId,
    queryFn: async () => {
      const { data, error } = await (supabase as any).from('note_shares').select('*').eq('note_id', noteId);
      if (error) throw error;
      return (data || []) as NoteShare[];
    },
  });

  const addShare = useMutation({
    mutationFn: async (input: { user_id?: string; role?: string; permission: NotePermission }) => {
      if (!user || !noteId) throw new Error('Missing context');
      const { data: profile } = await (supabase as any).from('profiles').select('tenant_id').eq('id', user.id).maybeSingle();
      const { error: shareErr } = await (supabase as any).from('note_shares').insert({
        tenant_id: profile?.tenant_id,
        note_id: noteId,
        shared_with_user_id: input.user_id ?? null,
        shared_with_role: input.role ?? null,
        permission: input.permission,
        shared_by: user.id,
      });
      if (shareErr) throw shareErr;
      // Mark note as shared
      await (supabase as any).from('notes').update({ is_shared: true }).eq('id', noteId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['note-shares', noteId] });
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast({ title: 'Note shared' });
    },
    onError: (e: any) => toast({ title: 'Could not share note', description: e.message, variant: 'destructive' }),
  });

  const removeShare = useMutation({
    mutationFn: async (shareId: string) => {
      const { error } = await (supabase as any).from('note_shares').delete().eq('id', shareId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['note-shares', noteId] });
      toast({ title: 'Share removed' });
    },
    onError: (e: any) => toast({ title: 'Could not remove share', description: e.message, variant: 'destructive' }),
  });

  return { shares: sharesQuery.data || [], isLoading: sharesQuery.isLoading, addShare, removeShare };
};
