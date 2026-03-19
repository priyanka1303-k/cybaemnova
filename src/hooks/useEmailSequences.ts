import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export interface EmailSequence {
  id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  trigger_config: Record<string, any>;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
}

export interface SequenceStep {
  id: string;
  sequence_id: string;
  step_order: number;
  delay_days: number;
  delay_hours: number;
  subject: string;
  body_template: string;
  channel: string;
  is_active: boolean;
}

export interface SequenceEnrollment {
  id: string;
  sequence_id: string;
  entity_type: string;
  entity_id: string;
  current_step: number;
  status: string;
  enrolled_at: string;
}

export const useEmailSequences = () => {
  const { tenant } = useTenant();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: sequences = [], isLoading } = useQuery({
    queryKey: ['email-sequences', tenant?.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('email_sequences')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as EmailSequence[];
    },
    enabled: !!tenant,
  });

  const createSequence = useMutation({
    mutationFn: async (seq: { name: string; description?: string; trigger_type: string; trigger_config?: Record<string, any> }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user || !tenant) throw new Error('Not authenticated');
      const { data, error } = await (supabase as any)
        .from('email_sequences')
        .insert({ ...seq, tenant_id: tenant.id, created_by: userData.user.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-sequences'] });
      toast({ title: 'Sequence created' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const toggleSequence = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await (supabase as any)
        .from('email_sequences')
        .update({ is_active })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['email-sequences'] }),
  });

  const deleteSequence = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('email_sequences').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-sequences'] });
      toast({ title: 'Sequence deleted' });
    },
  });

  return { sequences, isLoading, createSequence, toggleSequence, deleteSequence };
};

export const useSequenceSteps = (sequenceId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: steps = [], isLoading } = useQuery({
    queryKey: ['sequence-steps', sequenceId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('email_sequence_steps')
        .select('*')
        .eq('sequence_id', sequenceId!)
        .order('step_order');
      if (error) throw error;
      return data as unknown as SequenceStep[];
    },
    enabled: !!sequenceId,
  });

  const addStep = useMutation({
    mutationFn: async (step: Omit<SequenceStep, 'id' | 'is_active'>) => {
      const { data, error } = await (supabase as any)
        .from('email_sequence_steps')
        .insert(step)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sequence-steps'] });
      toast({ title: 'Step added' });
    },
  });

  const deleteStep = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('email_sequence_steps').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sequence-steps'] }),
  });

  return { steps, isLoading, addStep, deleteStep };
};
