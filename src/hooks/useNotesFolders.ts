import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface NotesFolder {
  id: string;
  tenant_id: string;
  folder_name: string;
  description: string | null;
  parent_folder_id: string | null;
  workspace_id: string | null;
  is_shared: boolean;
  color: string | null;
  icon: string | null;
  position: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export const useNotesFolders = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const foldersQuery = useQuery({
    queryKey: ['notes-folders'],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await (supabase as any).from('notes_folders').select('*').order('folder_name');
      if (error) throw error;
      return (data || []) as NotesFolder[];
    },
  });

  const createFolder = useMutation({
    mutationFn: async (input: { folder_name: string; description?: string; parent_folder_id?: string | null; workspace_id?: string | null; is_shared?: boolean; color?: string }) => {
      if (!user) throw new Error('Not authenticated');
      const { data: profile } = await (supabase as any).from('profiles').select('tenant_id').eq('id', user.id).maybeSingle();
      const { data, error } = await (supabase as any).from('notes_folders').insert({
        tenant_id: profile?.tenant_id,
        folder_name: input.folder_name,
        description: input.description ?? null,
        parent_folder_id: input.parent_folder_id ?? null,
        workspace_id: input.workspace_id ?? null,
        is_shared: input.is_shared ?? false,
        color: input.color ?? null,
        created_by: user.id,
      }).select('*').single();
      if (error) throw error;
      return data as NotesFolder;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes-folders'] });
      toast({ title: 'Section created' });
    },
    onError: (e: any) => toast({ title: 'Could not create section', description: e.message, variant: 'destructive' }),
  });

  const updateFolder = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<NotesFolder> }) => {
      const { data, error } = await (supabase as any).from('notes_folders').update(patch).eq('id', id).select('*').single();
      if (error) throw error;
      return data as NotesFolder;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notes-folders'] }),
    onError: (e: any) => toast({ title: 'Could not update folder', description: e.message, variant: 'destructive' }),
  });

  const deleteFolder = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('notes_folders').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes-folders'] });
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast({ title: 'Folder deleted' });
    },
    onError: (e: any) => toast({ title: 'Could not delete folder', description: e.message, variant: 'destructive' }),
  });

  return {
    folders: foldersQuery.data || [],
    isLoading: foldersQuery.isLoading,
    createFolder,
    updateFolder,
    deleteFolder,
  };
};
