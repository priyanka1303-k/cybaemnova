import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface NotificationPreference {
  id: string;
  user_id: string;
  notification_type: string;
  in_app_enabled: boolean;
  email_enabled: boolean;
  whatsapp_enabled: boolean;
  is_mandatory: boolean;
  tenant_id?: string;
}

export const NOTIFICATION_TYPES = [
  { key: 'task_assigned', label: 'Task Assigned', description: 'When a task is assigned to you' },
  { key: 'task_updated', label: 'Task Updated', description: 'When a task status changes' },
  { key: 'task_overdue', label: 'Task Overdue', description: 'When your task becomes overdue' },
  { key: 'task_deadline', label: 'Deadline Approaching', description: 'When a task deadline is near' },
  { key: 'task_comment', label: 'Task Comment', description: 'When someone comments on your task' },
  { key: 'lead_assigned', label: 'Lead Assigned', description: 'When a new lead is assigned to you' },
  { key: 'deal_updated', label: 'Deal Updated', description: 'When a deal status changes' },
  { key: 'deal_closed', label: 'Deal Closed', description: 'When a deal is marked as closed' },
  { key: 'purchase_approved', label: 'Purchase Update', description: 'When a purchase request is updated' },
  { key: 'hr_update', label: 'HR Update', description: 'When HR activities are updated' },
  { key: 'invoice_update', label: 'Invoice Update', description: 'When invoices or payments change' },
  { key: 'sla_warning', label: 'SLA Warning', description: 'When SLA deadline is approaching' },
  { key: 'sla_breach', label: 'SLA Breach', description: 'When SLA is breached' },
  { key: 'wrong_commitment', label: 'Wrong Commitment', description: 'Wrong commitment flagged' },
  { key: 'target_met', label: 'Target Achieved', description: 'When you meet your targets' },
  { key: 'reminder', label: 'Reminders', description: 'System reminders for follow-ups' },
];

export const useNotificationPreferences = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: preferences = [], isLoading } = useQuery({
    queryKey: ['notification-preferences', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('user_notification_preferences')
        .select('*')
        .eq('user_id', user.id);
      if (error) throw error;
      return data as NotificationPreference[];
    },
    enabled: !!user,
  });

  const getPreference = (notificationType: string): NotificationPreference | undefined => {
    return preferences.find(p => p.notification_type === notificationType);
  };

  const updatePreference = useMutation({
    mutationFn: async ({
      notificationType,
      updates,
    }: {
      notificationType: string;
      updates: Partial<NotificationPreference>;
    }) => {
      const existing = getPreference(notificationType);

      if (existing) {
        const { error } = await supabase
          .from('user_notification_preferences')
          .update(updates)
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_notification_preferences')
          .insert({
            user_id: user?.id,
            notification_type: notificationType,
            ...updates,
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-preferences'] });
      toast({ title: 'Preferences updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update preferences', description: error.message, variant: 'destructive' });
    },
  });

  const bulkUpdatePreferences = useMutation({
    mutationFn: async (updates: { notificationType: string; updates: Partial<NotificationPreference> }[]) => {
      for (const { notificationType, updates: prefUpdates } of updates) {
        const existing = preferences.find(p => p.notification_type === notificationType);
        if (existing) {
          await supabase
            .from('user_notification_preferences')
            .update(prefUpdates)
            .eq('id', existing.id);
        } else {
          await supabase
            .from('user_notification_preferences')
            .insert({
              user_id: user?.id,
              notification_type: notificationType,
              ...prefUpdates,
            });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-preferences'] });
      toast({ title: 'All preferences updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update preferences', description: error.message, variant: 'destructive' });
    },
  });

  return {
    preferences,
    isLoading,
    getPreference,
    updatePreference,
    bulkUpdatePreferences,
    NOTIFICATION_TYPES,
  };
};
