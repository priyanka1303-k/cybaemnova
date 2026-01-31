import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface Document {
  id: string;
  name: string;
  description?: string;
  file_path: string;
  file_url?: string;
  file_type?: string;
  file_size?: number;
  linked_entity_type?: string;
  linked_entity_id?: string;
  version: number;
  is_latest: boolean;
  parent_document_id?: string;
  uploaded_by: string;
  is_shared_with_client: boolean;
  access_level: 'internal' | 'team' | 'client';
  tenant_id?: string;
  created_at: string;
  uploader?: { full_name: string };
}

export const useDocuments = (filters?: {
  linkedEntityType?: string;
  linkedEntityId?: string;
  accessLevel?: string;
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ['documents', filters],
    queryFn: async () => {
      let query = supabase
        .from('documents')
        .select('*')
        .eq('is_latest', true)
        .order('created_at', { ascending: false });

      if (filters?.linkedEntityType) {
        query = query.eq('linked_entity_type', filters.linkedEntityType);
      }
      if (filters?.linkedEntityId) {
        query = query.eq('linked_entity_id', filters.linkedEntityId);
      }
      if (filters?.accessLevel) {
        query = query.eq('access_level', filters.accessLevel);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as Document[];
    },
    enabled: !!user,
  });

  const uploadDocument = useMutation({
    mutationFn: async ({
      file,
      metadata,
    }: {
      file: File;
      metadata: Partial<Document>;
    }) => {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user?.id}/${Date.now()}.${fileExt}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('documents')
        .getPublicUrl(fileName);

      // Create document record
      const { data, error } = await supabase
        .from('documents')
        .insert({
          name: metadata.name || file.name,
          description: metadata.description,
          file_path: fileName,
          file_url: urlData.publicUrl,
          file_type: file.type,
          file_size: file.size,
          linked_entity_type: metadata.linked_entity_type,
          linked_entity_id: metadata.linked_entity_id,
          uploaded_by: user?.id,
          access_level: metadata.access_level || 'internal',
          is_shared_with_client: metadata.is_shared_with_client || false,
        })
        .select()
        .single();

      if (error) throw error;

      // Log access
      await supabase.from('document_access_logs').insert({
        document_id: data.id,
        user_id: user?.id,
        action: 'upload',
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast({ title: 'Document uploaded successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to upload document', description: error.message, variant: 'destructive' });
    },
  });

  const deleteDocument = useMutation({
    mutationFn: async (id: string) => {
      const doc = documents.find(d => d.id === id);
      if (doc?.file_path) {
        await supabase.storage.from('documents').remove([doc.file_path]);
      }
      const { error } = await supabase.from('documents').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast({ title: 'Document deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete document', description: error.message, variant: 'destructive' });
    },
  });

  const downloadDocument = async (doc: Document) => {
    // Log access
    await supabase.from('document_access_logs').insert({
      document_id: doc.id,
      user_id: user?.id,
      action: 'download',
    });

    if (doc.file_url) {
      window.open(doc.file_url, '_blank');
    }
  };

  return {
    documents,
    isLoading,
    uploadDocument,
    deleteDocument,
    downloadDocument,
  };
};
