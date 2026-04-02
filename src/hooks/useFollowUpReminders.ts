import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from './useTenantFilter';
import { useToast } from '@/hooks/use-toast';

export interface FollowUpReminder {
  id: string;
  tenant_id: string;
  user_id: string;
  entity_type: string;
  entity_id: string;
  reminder_date: string;
  reminder_time: string | null;
  title: string;
  notes: string | null;
  is_completed: boolean;
  is_snoozed: boolean;
  snoozed_until: string | null;
  completed_at: string | null;
  created_at: string;
}

export const useFollowUpReminders = (entityType?: string, entityId?: string) => {
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: reminders = [], isLoading } = useQuery({
    queryKey: ['follow-up-reminders', user?.id, entityType, entityId, tenantId],
    enabled: !!user && !!tenantId,
    queryFn: async () => {
      let query = supabase
        .from('follow_up_reminders')
        .select('*')
        .eq('tenant_id', tenantId!)
        .order('reminder_date', { ascending: true });

      if (entityType && entityId) {
        query = query.eq('entity_type', entityType).eq('entity_id', entityId);
      }

      const { data, error } = await query.limit(200);
      if (error) throw error;
      return data as FollowUpReminder[];
    },
  });

  // Today's reminders (for daily agenda)
  const todaysReminders = reminders.filter(r => {
    const today = new Date().toISOString().split('T')[0];
    return r.reminder_date === today && !r.is_completed;
  });

  const overdueReminders = reminders.filter(r => {
    const today = new Date().toISOString().split('T')[0];
    return r.reminder_date < today && !r.is_completed;
  });

  const createReminder = useMutation({
    mutationFn: async (data: {
      entity_type: string;
      entity_id: string;
      reminder_date: string;
      reminder_time?: string;
      title: string;
      notes?: string;
    }) => {
      if (!user || !tenantId) throw new Error('Not authenticated');
      const { error } = await supabase.from('follow_up_reminders').insert({
        tenant_id: tenantId,
        user_id: user.id,
        ...data,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-up-reminders'] });
      toast({ title: 'Reminder set' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to create reminder', description: err.message, variant: 'destructive' });
    },
  });

  const snoozeReminder = useMutation({
    mutationFn: async ({ id, snoozeDays }: { id: string; snoozeDays: number }) => {
      const snoozeDate = new Date();
      snoozeDate.setDate(snoozeDate.getDate() + snoozeDays);
      const { error } = await supabase
        .from('follow_up_reminders')
        .update({
          is_snoozed: true,
          snoozed_until: snoozeDate.toISOString(),
          reminder_date: snoozeDate.toISOString().split('T')[0],
        } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-up-reminders'] });
      toast({ title: 'Reminder snoozed' });
    },
  });

  const completeReminder = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('follow_up_reminders')
        .update({ is_completed: true, completed_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-up-reminders'] });
      toast({ title: 'Reminder completed' });
    },
  });

  return {
    reminders,
    todaysReminders,
    overdueReminders,
    isLoading,
    createReminder,
    snoozeReminder,
    completeReminder,
  };
};
