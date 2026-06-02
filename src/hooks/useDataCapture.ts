import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';
import type { DocType, ExtractedFields } from '@/lib/dataCapture/extractors';
import { compressImage } from '@/lib/dataCapture/compressImage';

export interface DataCaptureUpload {
  id: string;
  tenant_id: string;
  uploaded_by: string;
  file_name: string;
  file_path: string;
  file_url: string | null;
  file_type: string | null;
  file_size: number | null;
  doc_type: DocType;
  status:
    | 'pending'
    | 'processing'
    | 'extracted'
    | 'verified'
    | 'approved'
    | 'rejected'
    | 'failed';
  ocr_text: string | null;
  ocr_confidence: number | null;
  ocr_engine: string | null;
  extracted_fields: ExtractedFields;
  missing_fields: string[] | null;
  geo_lat: number | null;
  geo_lng: number | null;
  geo_address: string | null;
  captured_at: string | null;
  notes: string | null;
  requires_approval: boolean;
  approval_status: 'pending' | 'approved' | 'rejected' | null;
  approval_notes: string | null;
  approved_by: string | null;
  approved_at: string | null;
  is_archived?: boolean;
  archived_at?: string | null;
  created_at: string;
  updated_at: string;
}


export const useDataCaptureUploads = (filters?: { docType?: DocType; status?: string; archived?: boolean }) => {
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();

  return useQuery({
    queryKey: ['data-capture-uploads', tenantId, filters],
    enabled: !!tenantId && !!user,
    queryFn: async () => {
      let q = (supabase as any)
        .from('data_capture_uploads')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false })
        .limit(200);
      if (filters?.docType) q = q.eq('doc_type', filters.docType);
      if (filters?.status) q = q.eq('status', filters.status);
      if (filters?.archived === true) q = q.eq('is_archived', true);
      else q = q.or('is_archived.is.null,is_archived.eq.false');
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as DataCaptureUpload[];
    },
  });
};

interface UploadFileArgs {
  file: File;
  docType: DocType;
  geo?: { lat: number; lng: number; address?: string };
}

export const useUploadCaptureFile = () => {
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ file: rawFile, docType, geo }: UploadFileArgs) => {
      if (!tenantId || !user) throw new Error('No tenant context');
      // Compress images before upload to keep storage in KB range while preserving OCR legibility.
      const file = await compressImage(rawFile).catch(() => rawFile);
      const ext = file.name.split('.').pop() || 'bin';
      const path = `${tenantId}/${user.id}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from('data-capture')
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;

      const { data: signed } = await supabase.storage
        .from('data-capture')
        .createSignedUrl(path, 60 * 60 * 24 * 7);

      const { data, error } = await (supabase as any)
        .from('data_capture_uploads')
        .insert({
          tenant_id: tenantId,
          uploaded_by: user.id,
          file_name: file.name,
          file_path: path,
          file_url: signed?.signedUrl || null,
          file_type: file.type,
          file_size: file.size,
          doc_type: docType,
          status: 'pending',
          requires_approval: true,
          approval_status: 'pending',
          geo_lat: geo?.lat ?? null,
          geo_lng: geo?.lng ?? null,
          geo_address: geo?.address ?? null,
          captured_at: geo ? new Date().toISOString() : null,
        })
        .select('*')
        .single();
      if (error) throw error;
      return data as DataCaptureUpload;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['data-capture-uploads'] });
    },
    onError: (e: Error) => {
      toast({ title: 'Upload failed', description: e.message, variant: 'destructive' });
    },
  });
};

export const useUpdateCaptureUpload = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<DataCaptureUpload>;
    }) => {
      const { error } = await (supabase as any)
        .from('data_capture_uploads')
        .update(patch)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['data-capture-uploads'] }),
    onError: (e: Error) =>
      toast({ title: 'Update failed', description: e.message, variant: 'destructive' }),
  });
};

export const useDeleteCaptureUpload = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (upload: DataCaptureUpload) => {
      if (upload.file_path) {
        await supabase.storage.from('data-capture').remove([upload.file_path]);
      }
      const { error } = await (supabase as any)
        .from('data_capture_uploads')
        .delete()
        .eq('id', upload.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['data-capture-uploads'] });
    },
    onError: (e: Error) =>
      toast({ title: 'Delete failed', description: e.message, variant: 'destructive' }),
  });
};

export const useBulkApproveCaptureUploads = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (input: { ids: string[]; approve: boolean; notes?: string }) => {
      const patch: any = input.approve
        ? {
            approval_status: 'approved',
            status: 'approved',
            approved_by: user?.id,
            approved_at: new Date().toISOString(),
            approval_notes: input.notes ?? null,
          }
        : {
            approval_status: 'rejected',
            status: 'rejected',
            approved_by: user?.id,
            approved_at: new Date().toISOString(),
            approval_notes: input.notes ?? null,
          };
      const { error } = await (supabase as any)
        .from('data_capture_uploads')
        .update(patch)
        .in('id', input.ids);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['data-capture-uploads'] });
      toast({
        title: `${vars.ids.length} upload(s) ${vars.approve ? 'approved' : 'rejected'}`,
      });
    },
    onError: (e: Error) =>
      toast({ title: 'Bulk action failed', description: e.message, variant: 'destructive' }),
  });
};
