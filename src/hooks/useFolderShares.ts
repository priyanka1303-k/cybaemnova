import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import type { NotePermission } from './useNotes';

export interface FolderShare {
  id: string;
  tenant_id: string;
  folder_id: string;
  shared_with_user_id: string | null;
  shared_with_role: string | null;
  permission: NotePermission;
  shared_by: string;
  created_at: string;
}

export const useFolderShares = (folderId: string | null) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const sharesQuery = useQuery({
    queryKey: ['folder-shares', folderId],
    enabled: !!user && !!folderId,
    queryFn: async () => {
      const { data, error } = await (supabase as any).from('folder_shares').select('*').eq('folder_id', folderId);
      if (error) throw error;
      return (data || []) as FolderShare[];
    },
  });

  const addShare = useMutation({
    mutationFn: async (input: { user_id?: string; role?: string; permission: NotePermission }) => {
      if (!user || !folderId) throw new Error('Missing context');
      const { data: profile } = await (supabase as any).from('profiles').select('tenant_id').eq('id', user.id).maybeSingle();
      const { error: shareErr } = await (supabase as any).from('folder_shares').insert({
        tenant_id: profile?.tenant_id,
        folder_id: folderId,
        shared_with_user_id: input.user_id ?? null,
        shared_with_role: input.role ?? null,
        permission: input.permission,
        shared_by: user.id,
      });
      if (shareErr) throw shareErr;
      await (supabase as any).from('notes_folders').update({ is_shared: true }).eq('id', folderId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folder-shares', folderId] });
      queryClient.invalidateQueries({ queryKey: ['notes-folders'] });
      toast({ title: 'Folder shared' });
    },
    onError: (e: any) => toast({ title: 'Could not share folder', description: e.message, variant: 'destructive' }),
  });

  const removeShare = useMutation({
    mutationFn: async (shareId: string) => {
      const { error } = await (supabase as any).from('folder_shares').delete().eq('id', shareId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['folder-shares', folderId] });
      toast({ title: 'Share removed' });
    },
    onError: (e: any) => toast({ title: 'Could not remove share', description: e.message, variant: 'destructive' }),
  });

  return { shares: sharesQuery.data || [], isLoading: sharesQuery.isLoading, addShare, removeShare };
};
