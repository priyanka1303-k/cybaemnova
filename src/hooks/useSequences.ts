import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type SequenceType = 'cold_outreach' | 'warm_followup' | 'hot_acceleration' | 'reengagement';

export interface SequenceStep {
  step_number: number;
  channel: 'email' | 'whatsapp' | 'linkedin' | 'call';
  delay_days: number;
  delay_hours: number;
  template_id?: string;
  subject?: string;
  message_template: string;
  ai_personalize: boolean;
}

export interface OutreachSequence {
  id: string;
  sequence_name: string;
  sequence_type: SequenceType;
  description: string | null;
  steps: SequenceStep[];
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SequenceEnrollment {
  id: string;
  sequence_id: string;
  prospect_id: string;
  current_step: number;
  status: 'active' | 'paused' | 'completed' | 'stopped';
  next_action_at: string | null;
  paused_at: string | null;
  completed_at: string | null;
  reply_detected_at: string | null;
  created_at: string;
}

export const SEQUENCE_TYPE_LABELS: Record<SequenceType, { label: string; description: string }> = {
  cold_outreach: { label: 'Cold Outreach', description: 'Initial contact with new prospects' },
  warm_followup: { label: 'Warm Follow-up', description: 'Follow up with engaged prospects' },
  hot_acceleration: { label: 'HOT Lead Acceleration', description: 'Fast-track high-intent leads' },
  reengagement: { label: 'Re-engagement', description: 'Revive dormant prospects' },
};

export const useSequences = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all sequences
  const { data: sequences, isLoading } = useQuery({
    queryKey: ['sequences'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_outreach_sequences')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(seq => ({
        ...seq,
        sequence_type: seq.sequence_type as SequenceType,
        steps: (seq.steps || []) as unknown as SequenceStep[],
      })) as OutreachSequence[];
    },
  });

  // Create sequence
  const createSequence = useMutation({
    mutationFn: async (sequence: Partial<OutreachSequence>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Cast to any to bypass strict Json typing for JSONB fields
      const { data, error } = await (supabase
        .from('ai_outreach_sequences') as any)
        .insert([{
          sequence_name: sequence.sequence_name || 'Untitled',
          sequence_type: sequence.sequence_type,
          description: sequence.description,
          steps: sequence.steps,
          is_active: sequence.is_active ?? true,
          created_by: user.id,
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sequences'] });
      toast({ title: 'Sequence created' });
    },
  });

  // Update sequence
  const updateSequence = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<OutreachSequence> & { id: string }) => {
      const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (updates.sequence_name) updateData.sequence_name = updates.sequence_name;
      if (updates.sequence_type) updateData.sequence_type = updates.sequence_type;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.steps) updateData.steps = updates.steps as unknown as Record<string, unknown>[];
      if (updates.is_active !== undefined) updateData.is_active = updates.is_active;
      
      const { data, error } = await supabase
        .from('ai_outreach_sequences')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sequences'] });
      toast({ title: 'Sequence updated' });
    },
  });

  // Delete sequence
  const deleteSequence = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('ai_outreach_sequences')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sequences'] });
      toast({ title: 'Sequence deleted' });
    },
  });

  return {
    sequences: sequences || [],
    isLoading,
    createSequence: createSequence.mutate,
    updateSequence: updateSequence.mutate,
    deleteSequence: deleteSequence.mutate,
  };
};

// Enrollment management hook
export const useSequenceEnrollments = (prospectId?: string) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: enrollments, isLoading } = useQuery({
    queryKey: ['sequence-enrollments', prospectId],
    queryFn: async () => {
      let query = supabase
        .from('ai_sequence_enrollments')
        .select(`
          *,
          sequence:ai_outreach_sequences(id, sequence_name, sequence_type)
        `);

      if (prospectId) {
        query = query.eq('prospect_id', prospectId);
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Enroll prospect in sequence
  const enrollProspect = useMutation({
    mutationFn: async ({ sequenceId, prospectId }: { sequenceId: string; prospectId: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Get sequence to calculate first action time
      const { data: sequence } = await supabase
        .from('ai_outreach_sequences')
        .select('steps')
        .eq('id', sequenceId)
        .single();

      const steps = (sequence?.steps || []) as unknown as SequenceStep[];
      const firstStep = steps[0];
      const nextActionAt = firstStep
        ? new Date(Date.now() + (firstStep.delay_days * 24 + firstStep.delay_hours) * 60 * 60 * 1000)
        : new Date();

      const { data, error } = await supabase
        .from('ai_sequence_enrollments')
        .insert({
          sequence_id: sequenceId,
          prospect_id: prospectId,
          enrolled_by: user.id,
          next_action_at: nextActionAt.toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sequence-enrollments'] });
      toast({ title: 'Prospect enrolled in sequence' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to enroll', description: error.message, variant: 'destructive' });
    },
  });

  // Pause/resume enrollment
  const toggleEnrollment = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'active' | 'paused' }) => {
      const { data, error } = await supabase
        .from('ai_sequence_enrollments')
        .update({
          status,
          paused_at: status === 'paused' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sequence-enrollments'] });
    },
  });

  // Stop enrollment
  const stopEnrollment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('ai_sequence_enrollments')
        .update({
          status: 'stopped',
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sequence-enrollments'] });
      toast({ title: 'Enrollment stopped' });
    },
  });

  return {
    enrollments: enrollments || [],
    isLoading,
    enrollProspect: enrollProspect.mutate,
    toggleEnrollment: toggleEnrollment.mutate,
    stopEnrollment: stopEnrollment.mutate,
    isEnrolling: enrollProspect.isPending,
  };
};
