import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export type NotePermission = 'view' | 'edit' | 'full';

export interface Note {
  id: string;
  tenant_id: string;
  title: string;
  content: string | null;
  folder_id: string | null;
  is_shared: boolean;
  is_pinned: boolean;
  is_favorite: boolean;
  tags: string[];
  attachments: any[];
  entity_type: string | null;
  entity_id: string | null;
  created_by: string;
  last_edited_by: string | null;
  last_edited_at: string | null;
  created_at: string;
  updated_at: string;
}

export type NotesScope = 'mine' | 'shared_with_me' | 'shared_by_me' | 'all';

export const useNotes = (opts: { scope?: NotesScope; folderId?: string | null; search?: string } = {}) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { scope = 'all', folderId, search } = opts;

  const notesQuery = useQuery({
    queryKey: ['notes', scope, folderId ?? null, search ?? ''],
    enabled: !!user,
    queryFn: async () => {
      // Base query — RLS handles permissions
      let q = (supabase as any).from('notes').select('*').order('is_pinned', { ascending: false }).order('updated_at', { ascending: false });
      if (folderId !== undefined) {
        if (folderId === null) q = q.is('folder_id', null);
        else q = q.eq('folder_id', folderId);
      }
      if (search) q = q.ilike('title', `%${search}%`);
      const { data, error } = await q;
      if (error) throw error;
      let rows = (data || []) as Note[];

      // Client-side scope filter
      if (scope === 'mine') rows = rows.filter(n => n.created_by === user?.id);
      else if (scope === 'shared_with_me') rows = rows.filter(n => n.created_by !== user?.id);
      else if (scope === 'shared_by_me') rows = rows.filter(n => n.created_by === user?.id && n.is_shared);
      return rows;
    },
  });

  const createNote = useMutation({
    mutationFn: async (input: Partial<Note>) => {
      if (!user) throw new Error('Not authenticated');
      const { data: profile } = await (supabase as any).from('profiles').select('tenant_id').eq('id', user.id).maybeSingle();
      const { data, error } = await (supabase as any).from('notes').insert({
        tenant_id: profile?.tenant_id,
        title: input.title || 'Untitled note',
        content: input.content ?? '',
        folder_id: input.folder_id ?? null,
        is_shared: false,
        is_pinned: input.is_pinned ?? false,
        is_favorite: input.is_favorite ?? false,
        tags: input.tags ?? [],
        attachments: input.attachments ?? [],
        entity_type: input.entity_type ?? null,
        entity_id: input.entity_id ?? null,
        created_by: user.id,
      }).select('*').single();
      if (error) throw error;
      return data as Note;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notes'] }),
    onError: (e: any) => toast({ title: 'Could not create note', description: e.message, variant: 'destructive' }),
  });

  const updateNote = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Note> }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await (supabase as any).from('notes').update({
        ...patch,
        last_edited_by: user.id,
        last_edited_at: new Date().toISOString(),
      }).eq('id', id).select('*').single();
      if (error) throw error;
      return data as Note;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notes'] }),
    onError: (e: any) => toast({ title: 'Could not save note', description: e.message, variant: 'destructive' }),
  });

  const deleteNote = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('notes').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast({ title: 'Note deleted' });
    },
    onError: (e: any) => toast({ title: 'Could not delete note', description: e.message, variant: 'destructive' }),
  });

  return {
    notes: notesQuery.data || [],
    isLoading: notesQuery.isLoading,
    createNote,
    updateNote,
    deleteNote,
  };
};
