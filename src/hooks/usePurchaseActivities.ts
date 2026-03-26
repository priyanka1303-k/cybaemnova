import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';

export const PURCHASE_ACTIVITY_STATUSES = ['pending', 'in_progress', 'completed', 'on_hold'] as const;
export type PurchaseActivityStatus = typeof PURCHASE_ACTIVITY_STATUSES[number];

export const PURCHASE_ACTIVITY_STATUS_LABELS: Record<PurchaseActivityStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  on_hold: 'On Hold',
};

export const PURCHASE_ACTIVITY_STATUS_COLORS: Record<PurchaseActivityStatus, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  on_hold: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
};

export const PURCHASE_ACTIVITY_TYPES = [
  { value: 'general', label: 'General' },
  { value: 'vendor_evaluation', label: 'Vendor Evaluation' },
  { value: 'price_negotiation', label: 'Price Negotiation' },
  { value: 'order_followup', label: 'Order Follow-up' },
  { value: 'delivery_inspection', label: 'Delivery Inspection' },
  { value: 'invoice_verification', label: 'Invoice Verification' },
  { value: 'contract_review', label: 'Contract Review' },
  { value: 'vendor_onboarding', label: 'Vendor Onboarding' },
] as const;

export const PURCHASE_PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
] as const;

export interface PurchaseActivity {
  id: string;
  tenant_id: string;
  title: string;
  description: string | null;
  activity_type: string;
  status: PurchaseActivityStatus;
  priority: string;
  assigned_to: string | null;
  created_by: string | null;
  purchase_request_id: string | null;
  purchase_order_id: string | null;
  vendor_id: string | null;
  due_date: string | null;
  started_at: string | null;
  completed_at: string | null;
  sla_hours: number;
  sla_breached: boolean;
  time_spent_minutes: number;
  is_timer_running: boolean;
  timer_started_at: string | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
  assigned_user?: { full_name: string } | null;
  creator?: { full_name: string } | null;
  purchase_request?: { item_name: string } | null;
  purchase_order?: { po_number: number } | null;
  vendor?: { vendor_name: string } | null;
}

export const useTeamMembers = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['purchase_team_members'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name')
        .order('full_name');
      if (error) throw error;
      return (data || []) as { id: string; full_name: string }[];
    },
    enabled: !!user,
  });
};

export const usePurchaseActivities = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  useRealtimeSync({ table: 'purchase_activities', queryKeys: [['purchase_activities']] });

  const query = useQuery({
    queryKey: ['purchase_activities'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchase_activities')
        .select('*, assigned_user:profiles!purchase_activities_assigned_to_fkey(full_name), creator:profiles!purchase_activities_created_by_fkey(full_name), purchase_request:purchase_requests!purchase_activities_purchase_request_id_fkey(item_name), purchase_order:purchase_orders!purchase_activities_purchase_order_id_fkey(po_number), vendor:vendors!purchase_activities_vendor_id_fkey(vendor_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as PurchaseActivity[]) || [];
    },
    enabled: !!user,
  });

  const create = useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const { error } = await supabase.from('purchase_activities').insert([{
        ...payload,
        created_by: user!.id,
        tenant_id: profile?.tenant_id,
      }] as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_activities'] });
      toast({ title: 'Purchase task created' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Record<string, any>) => {
      const { error } = await supabase.from('purchase_activities').update({
        ...payload,
        updated_at: new Date().toISOString(),
      } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_activities'] });
      toast({ title: 'Task updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  return { ...query, activities: (query.data || []) as PurchaseActivity[], create, update };
};
