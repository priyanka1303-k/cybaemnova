import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface DocumentationItem {
  id: string;
  tenant_id: string;
  document_name: string;
  document_link: string | null;
  file_path: string | null;
  file_type: string | null;
  file_size: number | null;
  category: string | null;
  department: string | null;
  uploaded_by: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  uploader_name?: string;
}

export const useDocumentation = (filters?: {
  search?: string;
  category?: string;
  department?: string;
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, profile } = useAuth();

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ['documentation', filters],
    queryFn: async () => {
      let query = supabase
        .from('documentation')
        .select('*, profiles:uploaded_by(full_name)')
        .eq('is_active', true)
        .order('updated_at', { ascending: false });

      if (filters?.category && filters.category !== 'all') {
        query = query.eq('category', filters.category);
      }
      if (filters?.department && filters.department !== 'all') {
        query = query.eq('department', filters.department);
      }

      const { data, error } = await query;
      if (error) throw error;

      return (data || []).map((doc: any) => ({
        ...doc,
        uploader_name: doc.profiles?.full_name || 'Unknown',
      })) as DocumentationItem[];
    },
    enabled: !!user,
  });

  const filteredDocs = filters?.search
    ? documents.filter(d =>
        d.document_name.toLowerCase().includes(filters.search!.toLowerCase())
      )
    : documents;

  const logAction = async (documentId: string | null, action: string, details?: any) => {
    try {
      await supabase.from('documentation_logs').insert({
        tenant_id: profile?.tenant_id,
        document_id: documentId,
        action,
        user_id: user?.id,
        details: details || null,
      } as any);
    } catch (e) {
      console.error('Failed to log action:', e);
    }
  };

  const uploadDocument = useMutation({
    mutationFn: async ({ file, name, category, department }: {
      file: File;
      name: string;
      category: string;
      department: string;
    }) => {
      const fileExt = file.name.split('.').pop();
      const fileName = `${profile?.tenant_id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('documentation')
        .upload(fileName, file);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('documentation')
        .getPublicUrl(fileName);

      const { data, error } = await supabase.from('documentation').insert({
        tenant_id: profile?.tenant_id,
        document_name: name,
        document_link: urlData.publicUrl,
        file_path: fileName,
        file_type: file.type,
        file_size: file.size,
        category,
        department,
        uploaded_by: user?.id,
      } as any).select().single();

      if (error) throw error;
      await logAction(data.id, 'created', { document_name: name });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentation'] });
      toast({ title: 'Document uploaded successfully' });
    },
    onError: (err: any) => {
      toast({ title: 'Upload failed', description: err.message, variant: 'destructive' });
    },
  });

  const replaceDocument = useMutation({
    mutationFn: async ({ documentId, file }: { documentId: string; file: File }) => {
      const fileExt = file.name.split('.').pop();
      const fileName = `${profile?.tenant_id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('documentation')
        .upload(fileName, file);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('documentation')
        .getPublicUrl(fileName);

      const { error } = await supabase.from('documentation').update({
        document_link: urlData.publicUrl,
        file_path: fileName,
        file_type: file.type,
        file_size: file.size,
        updated_at: new Date().toISOString(),
      } as any).eq('id', documentId);

      if (error) throw error;
      await logAction(documentId, 'updated', { new_file: fileName });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentation'] });
      toast({ title: 'Document replaced successfully' });
    },
    onError: (err: any) => {
      toast({ title: 'Replace failed', description: err.message, variant: 'destructive' });
    },
  });

  const deleteDocument = useMutation({
    mutationFn: async (doc: DocumentationItem) => {
      if (doc.file_path) {
        await supabase.storage.from('documentation').remove([doc.file_path]);
      }
      const { error } = await supabase.from('documentation')
        .update({ is_active: false } as any)
        .eq('id', doc.id);
      if (error) throw error;
      await logAction(doc.id, 'deleted', { document_name: doc.document_name });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentation'] });
      toast({ title: 'Document deleted' });
    },
    onError: (err: any) => {
      toast({ title: 'Delete failed', description: err.message, variant: 'destructive' });
    },
  });

  const downloadDocument = async (doc: DocumentationItem) => {
    if (doc.document_link) {
      window.open(doc.document_link, '_blank');
      await logAction(doc.id, 'downloaded', { document_name: doc.document_name });
    }
  };

  return {
    documents: filteredDocs,
    isLoading,
    uploadDocument,
    replaceDocument,
    deleteDocument,
    downloadDocument,
  };
};
