import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export type MilestoneStatus = 'pending' | 'invoiced' | 'received' | 'overdue' | 'cancelled';

export interface PaymentMilestone {
  id: string;
  closure_id: string;
  project_id: string | null;
  milestone_order: number;
  title: string;
  description: string | null;
  percentage: number;
  amount: number;
  due_date: string | null;
  status: MilestoneStatus;
  received_amount: number;
  received_date: string | null;
  task_id: string | null;
  created_by: string | null;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}

export interface MilestoneTemplate {
  label: string;
  splits: { title: string; percentage: number }[];
}

export const MILESTONE_TEMPLATES: MilestoneTemplate[] = [
  {
    label: '50% Advance + 50% Final',
    splits: [
      { title: 'Advance Payment (50%)', percentage: 50 },
      { title: 'Final Payment (50%)', percentage: 50 },
    ],
  },
  {
    label: '30% + 40% + 30%',
    splits: [
      { title: 'Advance Payment (30%)', percentage: 30 },
      { title: 'Mid-Project Payment (40%)', percentage: 40 },
      { title: 'Final Payment (30%)', percentage: 30 },
    ],
  },
  {
    label: '20% + 40% + 40%',
    splits: [
      { title: 'Advance Payment (20%)', percentage: 20 },
      { title: 'Mid-Project Payment (40%)', percentage: 40 },
      { title: 'Final Payment (40%)', percentage: 40 },
    ],
  },
  {
    label: '100% Upfront',
    splits: [
      { title: 'Full Payment (100%)', percentage: 100 },
    ],
  },
  {
    label: '25% × 4 Quarters',
    splits: [
      { title: 'Q1 Payment (25%)', percentage: 25 },
      { title: 'Q2 Payment (25%)', percentage: 25 },
      { title: 'Q3 Payment (25%)', percentage: 25 },
      { title: 'Q4 Payment (25%)', percentage: 25 },
    ],
  },
];

export const usePaymentMilestones = (closureId: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryKey = ['payment_milestones', closureId];

  const { data: milestones = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payment_milestones')
        .select('*')
        .eq('closure_id', closureId)
        .order('milestone_order', { ascending: true });

      if (error) throw error;
      return (data || []) as unknown as PaymentMilestone[];
    },
    enabled: !!closureId,
  });

  const createMilestones = useMutation({
    mutationFn: async (params: {
      splits: { title: string; percentage: number; description?: string; due_date?: string }[];
      dealAmount: number;
      projectId?: string;
      autoCreateTasks?: boolean;
    }) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user!.id)
        .single();

      if (!profile?.tenant_id) throw new Error('No tenant found');

      const milestonesData = params.splits.map((split, idx) => ({
        closure_id: closureId,
        project_id: params.projectId || null,
        milestone_order: idx + 1,
        title: split.title,
        description: split.description || null,
        percentage: split.percentage,
        amount: Math.round((params.dealAmount * split.percentage / 100) * 100) / 100,
        due_date: split.due_date || null,
        status: 'pending' as const,
        created_by: user!.id,
        tenant_id: profile.tenant_id,
      }));

      const { data, error } = await supabase
        .from('payment_milestones')
        .insert(milestonesData)
        .select();

      if (error) throw error;

      // Auto-create tasks for each milestone
      if (params.autoCreateTasks && data) {
        const taskInserts = data.map((m: any) => ({
          title: `Payment: ${m.title}`,
          description: `Collect payment of ₹${Number(m.amount).toLocaleString()} (${m.percentage}%) for Deal`,
          linked_entity_type: 'closure',
          linked_entity_id: closureId,
          owner_id: user!.id,
          assigned_by: user!.id,
          due_date: m.due_date || null,
          priority: 'high' as const,
          status: 'open' as const,
          project_id: params.projectId || null,
          is_billable: true,
        }));

        const { data: tasks, error: taskError } = await supabase
          .from('tasks')
          .insert(taskInserts)
          .select();

        if (!taskError && tasks) {
          // Link tasks back to milestones
          const updates = tasks.map((task: any, idx: number) => 
            supabase
              .from('payment_milestones')
              .update({ task_id: task.id })
              .eq('id', (data as any[])[idx].id)
          );
          await Promise.all(updates);
        }
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast({ title: 'Payment milestones created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create milestones', description: error.message, variant: 'destructive' });
    },
  });

  const updateMilestone = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<PaymentMilestone> & { id: string }) => {
      const { data, error } = await supabase
        .from('payment_milestones')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: 'Milestone updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update milestone', description: error.message, variant: 'destructive' });
    },
  });

  const deleteMilestones = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('payment_milestones')
        .delete()
        .eq('closure_id', closureId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast({ title: 'Payment milestones removed' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete milestones', description: error.message, variant: 'destructive' });
    },
  });

  // Computed stats
  const stats = {
    totalAmount: milestones.reduce((sum, m) => sum + Number(m.amount), 0),
    receivedAmount: milestones.reduce((sum, m) => sum + Number(m.received_amount), 0),
    pendingAmount: milestones.reduce((sum, m) => sum + (Number(m.amount) - Number(m.received_amount)), 0),
    totalMilestones: milestones.length,
    completedMilestones: milestones.filter(m => m.status === 'received').length,
    overdueMilestones: milestones.filter(m => m.status === 'overdue' || (m.status === 'pending' && m.due_date && new Date(m.due_date) < new Date())).length,
    progressPercent: milestones.length > 0
      ? Math.round((milestones.filter(m => m.status === 'received').length / milestones.length) * 100)
      : 0,
  };

  return {
    milestones,
    isLoading,
    createMilestones,
    updateMilestone,
    deleteMilestones,
    stats,
  };
};
