import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface AdminNotificationSetting {
  id: string;
  tenant_id: string;
  event_type: string;
  email_enabled: boolean;
  in_app_enabled: boolean;
  whatsapp_enabled: boolean;
  is_mandatory: boolean;
  notify_all_users: boolean;
  notify_roles: string[];
  module: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export const ADMIN_NOTIFICATION_CATALOG = [
  // Sales
  { key: 'lead_created', label: 'Lead Created', description: 'When a new lead is created', module: 'Sales', defaultRoles: ['admin', 'sales_manager', 'branch_manager'] },
  { key: 'lead_assigned', label: 'Lead Assigned', description: 'When a lead is assigned to a user', module: 'Sales', defaultRoles: ['admin', 'sales_manager', 'sales_executive'] },
  { key: 'lead_updated', label: 'Lead Updated', description: 'When lead details are modified', module: 'Sales', defaultRoles: ['admin', 'sales_manager'] },
  { key: 'deal_updated', label: 'Deal Updated', description: 'When deal status or stage changes', module: 'Sales', defaultRoles: ['admin', 'sales_manager', 'branch_manager'] },
  { key: 'deal_closed', label: 'Deal Closed', description: 'When a deal is closed (won/lost)', module: 'Sales', defaultRoles: ['admin', 'sales_manager', 'branch_manager', 'founder'] },
  { key: 'quotation_created', label: 'Quotation Created', description: 'When a new quotation is generated', module: 'Sales', defaultRoles: ['admin', 'sales_manager'] },
  { key: 'quotation_updated', label: 'Quotation Updated', description: 'When a quotation is modified', module: 'Sales', defaultRoles: ['admin', 'sales_manager'] },
  // Prospects
  { key: 'prospect_added', label: 'Prospect Added', description: 'When a new prospect is discovered', module: 'Prospects', defaultRoles: ['admin', 'sales_manager', 'branch_manager'] },
  { key: 'prospect_updated', label: 'Prospect Updated', description: 'When prospect details change', module: 'Prospects', defaultRoles: ['admin', 'sales_manager'] },
  { key: 'prospect_converted', label: 'Prospect Converted', description: 'When a prospect is converted to a lead', module: 'Prospects', defaultRoles: ['admin', 'sales_manager', 'branch_manager'] },
  // Tasks
  { key: 'task_assigned', label: 'Task Assigned', description: 'When a task is assigned to someone', module: 'Tasks', defaultRoles: ['admin'] },
  { key: 'task_updated', label: 'Task Updated', description: 'When task status changes', module: 'Tasks', defaultRoles: ['admin'] },
  { key: 'task_overdue', label: 'Task Overdue', description: 'When a task passes its deadline', module: 'Tasks', defaultRoles: ['admin', 'sales_manager', 'delivery_manager'] },
  // HR
  { key: 'job_opening_posted', label: 'Job Opening Posted', description: 'When a new job opening is posted', module: 'HR', defaultRoles: ['admin', 'tenant_admin', 'hr_executive'] },
  { key: 'candidate_added', label: 'Candidate Added', description: 'When a new candidate is added', module: 'HR', defaultRoles: ['admin', 'hr_executive'] },
  { key: 'interview_scheduled', label: 'Interview Scheduled', description: 'When an interview is scheduled', module: 'HR', defaultRoles: ['admin', 'hr_executive'] },
  { key: 'employee_onboarded', label: 'Employee Onboarded', description: 'When a new employee is onboarded', module: 'HR', defaultRoles: ['admin', 'hr_executive'] },
  // Marketing
  { key: 'campaign_created', label: 'Campaign Created', description: 'When a new marketing campaign is created', module: 'Marketing', defaultRoles: ['admin', 'marketing_manager', 'digital_marketing'] },
  { key: 'campaign_updated', label: 'Campaign Updated', description: 'When a campaign is modified', module: 'Marketing', defaultRoles: ['admin', 'marketing_manager'] },
  // Delivery
  { key: 'project_created', label: 'Project Created', description: 'When a new project is created', module: 'Delivery', defaultRoles: ['admin', 'delivery_manager', 'branch_manager'] },
  { key: 'project_updated', label: 'Project Updated', description: 'When a project status changes', module: 'Delivery', defaultRoles: ['admin', 'delivery_manager'] },
  // Purchase
  { key: 'pr_created', label: 'Purchase Request Created', description: 'When a new purchase request is submitted', module: 'Purchase', defaultRoles: ['admin', 'purchase_manager'] },
  { key: 'pr_status_changed', label: 'PR Status Changed', description: 'When a purchase request is approved/rejected', module: 'Purchase', defaultRoles: ['admin', 'purchase_manager', 'purchase_executive'] },
  { key: 'po_created', label: 'Purchase Order Created', description: 'When a purchase order is generated', module: 'Purchase', defaultRoles: ['admin', 'purchase_manager'] },
  { key: 'po_updated', label: 'Purchase Order Updated', description: 'When a purchase order is modified', module: 'Purchase', defaultRoles: ['admin', 'purchase_manager'] },
  // IT Ops
  { key: 'it_alert_acknowledged', label: 'IT Alert Acknowledged', description: 'When an IT alert is acknowledged', module: 'IT Operations', defaultRoles: ['admin', 'support_itsm'] },
  { key: 'it_alert_resolved', label: 'IT Alert Resolved', description: 'When an IT alert is resolved', module: 'IT Operations', defaultRoles: ['admin', 'support_itsm'] },
  { key: 'device_added', label: 'Device Added', description: 'When a new monitored device is added', module: 'IT Operations', defaultRoles: ['admin', 'support_itsm'] },
  // System
  { key: 'sla_warning', label: 'SLA Warning', description: 'When SLA deadline is approaching', module: 'System', defaultRoles: ['admin', 'sales_manager', 'delivery_manager'] },
  { key: 'sla_breach', label: 'SLA Breach', description: 'When SLA is breached', module: 'System', defaultRoles: ['admin', 'sales_manager', 'delivery_manager', 'founder'] },
  { key: 'wrong_commitment', label: 'Wrong Commitment', description: 'When a wrong commitment is flagged', module: 'System', defaultRoles: ['admin', 'sales_manager'] },
  { key: 'reminder', label: 'Reminders', description: 'System reminders for follow-ups', module: 'System', defaultRoles: [] },
];

export const ALL_ROLES = [
  { key: 'admin', label: 'Admin' },
  { key: 'tenant_admin', label: 'Tenant Admin' },
  { key: 'founder', label: 'Founder' },
  { key: 'sales_manager', label: 'Sales Manager' },
  { key: 'sales_executive', label: 'Sales Executive' },
  { key: 'branch_manager', label: 'Branch Manager' },
  { key: 'delivery_manager', label: 'Delivery Manager' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'project_manager', label: 'Project Manager' },
  { key: 'hr_executive', label: 'HR Executive' },
  { key: 'purchase_manager', label: 'Purchase Manager' },
  { key: 'purchase_executive', label: 'Purchase Executive' },
  { key: 'finance_manager', label: 'Finance Manager' },
  { key: 'finance', label: 'Finance' },
  { key: 'accounts', label: 'Accounts' },
  { key: 'accounts_executive', label: 'Accounts Executive' },
  { key: 'operations_manager', label: 'Operations Manager' },
  { key: 'operations_executive', label: 'Operations Executive' },
  { key: 'marketing_manager', label: 'Marketing Manager' },
  { key: 'digital_marketing', label: 'Digital Marketing' },
  { key: 'support_itsm', label: 'Support / ITSM' },
  { key: 'technical_engineer', label: 'Technical Engineer' },
  { key: 'lead_generator', label: 'Lead Generator' },
  { key: 'lead_partner', label: 'Lead Partner' },
];

export const useAdminNotificationSettings = (tenantId: string | null) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: settings = [], isLoading } = useQuery({
    queryKey: ['admin-notification-settings', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from('crm_notification_settings')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('event_type');
      if (error) throw error;
      return data as AdminNotificationSetting[];
    },
    enabled: !!tenantId,
  });

  const getSetting = (eventType: string): AdminNotificationSetting | undefined => {
    return settings.find(s => s.event_type === eventType);
  };

  const upsertSetting = useMutation({
    mutationFn: async (payload: {
      event_type: string;
      updates: Partial<AdminNotificationSetting>;
    }) => {
      if (!tenantId) throw new Error('No tenant');
      const existing = getSetting(payload.event_type);
      if (existing) {
        const { error } = await supabase
          .from('crm_notification_settings')
          .update({ ...payload.updates, updated_at: new Date().toISOString() })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('crm_notification_settings')
          .insert({
            tenant_id: tenantId,
            event_type: payload.event_type,
            ...payload.updates,
          } as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notification-settings'] });
      toast({ title: 'Notification setting updated' });
    },
    onError: (err: Error) => {
      toast({ title: 'Update failed', description: err.message, variant: 'destructive' });
    },
  });

  const sendTestNotification = useMutation({
    mutationFn: async (payload: {
      event_type: string;
      recipient_email: string;
      recipient_name: string;
      recipient_user_id: string;
      module: string;
      title: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('send-notification-email', {
        body: {
          event_type: payload.event_type,
          user_id: payload.recipient_user_id,
          user_email: payload.recipient_email,
          user_name: payload.recipient_name,
          title: `[TEST] ${payload.title}`,
          message: `This is a test notification for "${payload.title}". If you received this, the notification system is working correctly.`,
          module: payload.module,
          priority: 'normal',
        },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      if (data?.email_sent) {
        toast({ title: '✅ Test email sent successfully' });
      } else {
        toast({ title: 'Test notification created (in-app only)', description: data?.reason || 'Email may be disabled for this user' });
      }
    },
    onError: (err: Error) => {
      toast({ title: 'Test failed', description: err.message, variant: 'destructive' });
    },
  });

  return { settings, isLoading, getSetting, upsertSetting, sendTestNotification };
};
