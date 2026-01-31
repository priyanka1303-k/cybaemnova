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
  { key: 'lead_assigned', label: 'Lead Assigned', description: 'When a new lead is assigned to you' },
  { key: 'deal_assigned', label: 'Deal Assigned', description: 'When a deal is assigned to you' },
  { key: 'deal_closed', label: 'Deal Closed', description: 'When a deal is marked as closed' },
  { key: 'deal_handover', label: 'Deal Handover', description: 'When a deal is handed to delivery' },
  { key: 'delivery_delayed', label: 'Delivery Delayed', description: 'When delivery is delayed' },
  { key: 'sla_breach', label: 'SLA Breach', description: 'When SLA is breached' },
  { key: 'task_assigned', label: 'Task Assigned', description: 'When a task is assigned to you' },
  { key: 'task_overdue', label: 'Task Overdue', description: 'When your task becomes overdue' },
  { key: 'incentive_approved', label: 'Incentive Approved', description: 'When your incentive is approved' },
  { key: 'incentive_paid', label: 'Incentive Paid', description: 'When your incentive is paid' },
  { key: 'ai_risk_alert', label: 'AI Risk Alert', description: 'AI-generated risk notifications' },
  { key: 'client_activity', label: 'Client Activity', description: 'Updates on client activities' },
  { key: 'target_met', label: 'Target Achieved', description: 'When you meet your targets' },
  { key: 'wrong_commitment', label: 'Wrong Commitment', description: 'Wrong commitment flagged' },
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
