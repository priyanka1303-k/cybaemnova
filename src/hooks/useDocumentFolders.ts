import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface DocumentFolder {
  id: string;
  tenant_id: string;
  folder_name: string;
  parent_folder_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const useDocumentFolders = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, tenantId } = useAuth();

  const { data: folders = [], isLoading } = useQuery({
    queryKey: ['document-folders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('document_folders')
        .select('*')
        .order('folder_name');
      if (error) throw error;
      return data as DocumentFolder[];
    },
    enabled: !!user,
  });

  const createFolder = useMutation({
    mutationFn: async ({ name, parentId }: { name: string; parentId?: string | null }) => {
      const { error } = await supabase.from('document_folders').insert({
        tenant_id: tenantId,
        folder_name: name,
        parent_folder_id: parentId || null,
        created_by: user?.id,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document-folders'] });
      toast({ title: 'Folder created' });
    },
    onError: (err: any) => {
      toast({ title: 'Failed to create folder', description: err.message, variant: 'destructive' });
    },
  });

  const deleteFolder = useMutation({
    mutationFn: async (folderId: string) => {
      const { error } = await supabase.from('document_folders').delete().eq('id', folderId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document-folders'] });
      toast({ title: 'Folder deleted' });
    },
    onError: (err: any) => {
      toast({ title: 'Failed to delete folder', description: err.message, variant: 'destructive' });
    },
  });

  const moveDocument = useMutation({
    mutationFn: async ({ documentId, folderId }: { documentId: string; folderId: string | null }) => {
      const { error } = await supabase.from('documentation')
        .update({ folder_id: folderId } as any)
        .eq('id', documentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentation'] });
      toast({ title: 'Document moved' });
    },
  });

  const getRootFolders = () => folders.filter(f => !f.parent_folder_id);
  const getSubfolders = (parentId: string) => folders.filter(f => f.parent_folder_id === parentId);

  return { folders, isLoading, createFolder, deleteFolder, moveDocument, getRootFolders, getSubfolders };
};
