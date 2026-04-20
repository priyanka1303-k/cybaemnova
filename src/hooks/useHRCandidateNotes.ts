import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export interface HRCandidateNote {
  id: string;
  tenant_id: string;
  candidate_id: string;
  note: string;
  note_type: string;
  created_by: string | null;
  created_at: string;
}

export const useHRCandidateNotes = (candidateId?: string) => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const tenantId = tenant?.id;

  const query = useQuery({
    queryKey: ['hr_candidate_notes', tenantId, candidateId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_candidate_notes' as any)
        .select('*')
        .eq('candidate_id', candidateId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as HRCandidateNote[];
    },
    enabled: !!tenantId && !!candidateId,
  });

  const create = useMutation({
    mutationFn: async (values: { candidate_id: string; note: string; note_type: string }) => {
      const { error } = await supabase
        .from('hr_candidate_notes' as any)
        .insert([{ ...values, tenant_id: tenantId, created_by: user?.id }] as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_candidate_notes'] });
      toast({ title: 'Note added' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async (values: { id: string; note: string; note_type?: string }) => {
      const patch: any = { note: values.note };
      if (values.note_type) patch.note_type = values.note_type;
      const { error } = await supabase
        .from('hr_candidate_notes' as any)
        .update(patch)
        .eq('id', values.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_candidate_notes'] });
      toast({ title: 'Note updated' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('hr_candidate_notes' as any)
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hr_candidate_notes'] });
      toast({ title: 'Note deleted' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  return { ...query, create, update, remove };
};
