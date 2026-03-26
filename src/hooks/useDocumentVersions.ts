import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface DocumentVersion {
  id: string;
  document_id: string;
  version_number: number;
  file_path: string;
  file_url: string | null;
  file_type: string | null;
  file_size: number | null;
  uploaded_by: string | null;
  change_notes: string | null;
  created_at: string;
  uploader_name?: string;
}

export const useDocumentVersions = (documentId: string | null) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, tenantId } = useAuth();

  const { data: versions = [], isLoading } = useQuery({
    queryKey: ['document-versions', documentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('document_versions')
        .select('*, profiles:uploaded_by(full_name)')
        .eq('document_id', documentId!)
        .order('version_number', { ascending: false });
      if (error) throw error;
      return (data || []).map((v: any) => ({
        ...v,
        uploader_name: v.profiles?.full_name || 'Unknown',
      })) as DocumentVersion[];
    },
    enabled: !!documentId && !!user,
  });

  const createVersion = useMutation({
    mutationFn: async ({ documentId, file, changeNotes }: {
      documentId: string;
      file: File;
      changeNotes?: string;
    }) => {
      // Get current max version
      const { data: existing } = await supabase
        .from('document_versions')
        .select('version_number')
        .eq('document_id', documentId)
        .order('version_number', { ascending: false })
        .limit(1);

      const nextVersion = (existing?.[0]?.version_number || 0) + 1;
      const fileExt = file.name.split('.').pop();
      const fileName = `${tenantId}/versions/${documentId}/${nextVersion}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('documentation')
        .upload(fileName, file);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('documentation')
        .getPublicUrl(fileName);

      const { error } = await supabase.from('document_versions').insert({
        tenant_id: tenantId,
        document_id: documentId,
        version_number: nextVersion,
        file_path: fileName,
        file_url: urlData.publicUrl,
        file_type: file.type,
        file_size: file.size,
        uploaded_by: user?.id,
        change_notes: changeNotes || null,
      } as any);

      if (error) throw error;

      // Also update the main document
      await supabase.from('documentation').update({
        document_link: urlData.publicUrl,
        file_path: fileName,
        file_type: file.type,
        file_size: file.size,
        updated_at: new Date().toISOString(),
      } as any).eq('id', documentId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document-versions'] });
      queryClient.invalidateQueries({ queryKey: ['documentation'] });
      toast({ title: 'New version uploaded' });
    },
    onError: (err: any) => {
      toast({ title: 'Version upload failed', description: err.message, variant: 'destructive' });
    },
  });

  const restoreVersion = useMutation({
    mutationFn: async (version: DocumentVersion) => {
      await supabase.from('documentation').update({
        document_link: version.file_url,
        file_path: version.file_path,
        file_type: version.file_type,
        file_size: version.file_size,
        updated_at: new Date().toISOString(),
      } as any).eq('id', version.document_id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentation'] });
      toast({ title: 'Version restored' });
    },
    onError: (err: any) => {
      toast({ title: 'Restore failed', description: err.message, variant: 'destructive' });
    },
  });

  return { versions, isLoading, createVersion, restoreVersion };
};
