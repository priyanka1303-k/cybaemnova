import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useVisitApprovals = () => {
  const qc = useQueryClient();

  const approve = useMutation({
    mutationFn: async (input: { visitId: string; approve: boolean; notes?: string }) => {
      const { data, error } = await supabase.rpc('approve_visit' as any, {
        p_visit_id: input.visitId,
        p_approve: input.approve,
        p_notes: input.notes ?? null,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['field-service-visits'] });
      qc.invalidateQueries({ queryKey: ['visit-approvals-history'] });
      toast.success(vars.approve ? 'Visit approved' : 'Visit rejected');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { approve };
};
