import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface PurchaseRequest {
  id: string;
  tenant_id: string;
  request_number: number;
  requested_by: string;
  department: string | null;
  item_name: string;
  item_description: string | null;
  quantity: number;
  estimated_budget: number;
  currency: string;
  priority: string;
  reason: string | null;
  required_date: string | null;
  status: string;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  vendor_id: string | null;
  attachments: any[];
  notes: string | null;
  created_at: string;
  updated_at: string;
  requester?: { full_name: string };
  approver?: { full_name: string };
  vendor?: { vendor_name: string };
}

export const PR_STATUSES = [
  'requested', 'under_review', 'approved', 'rejected', 'ordered', 'delivered', 'closed',
] as const;

export const PR_STATUS_LABELS: Record<string, string> = {
  requested: 'Requested',
  under_review: 'Under Review',
  approved: 'Approved',
  rejected: 'Rejected',
  ordered: 'Ordered',
  delivered: 'Delivered',
  closed: 'Closed',
};

export const PR_PRIORITY_LABELS: Record<string, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const usePurchaseRequests = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['purchase_requests'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchase_requests')
        .select('*, requester:profiles!purchase_requests_requested_by_fkey(full_name), approver:profiles!purchase_requests_approved_by_fkey(full_name), vendor:vendors!purchase_requests_vendor_id_fkey(vendor_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as PurchaseRequest[]) || [];
    },
    enabled: !!user,
  });

  const createRequest = useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const tenantId = profile?.tenant_id;

      // Insert the purchase request
      const { data: prData, error } = await supabase.from('purchase_requests').insert([{
        ...payload,
        requested_by: user!.id,
        tenant_id: tenantId,
      }] as any).select('id, request_number, item_name, priority, required_date').single();
      if (error) throw error;

      // Determine SLA hours based on priority
      const slaMap: Record<string, number> = { urgent: 8, high: 16, medium: 24, low: 48 };
      const slaHours = slaMap[payload.priority] || 24;

      // Find a purchase_manager to assign the task to
      let assignTo: string | null = null;
      const { data: purchaseManagers } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'purchase_manager')
        .limit(1);
      if (purchaseManagers && purchaseManagers.length > 0) {
        assignTo = purchaseManagers[0].user_id;
      }

      // Auto-create a linked purchase task
      const pr = prData as any;
      await supabase.from('purchase_activities').insert([{
        tenant_id: tenantId,
        title: `Review & Process: PR-${pr.request_number} – ${pr.item_name}`,
        description: `Auto-generated task for Purchase Request PR-${pr.request_number}.\nItem: ${pr.item_name}\nPriority: ${payload.priority}\nBudget: ₹${payload.estimated_budget?.toLocaleString() || '0'}\nDepartment: ${payload.department || 'N/A'}`,
        activity_type: 'general',
        status: 'pending',
        priority: payload.priority || 'medium',
        assigned_to: assignTo,
        created_by: user!.id,
        purchase_request_id: pr.id,
        due_date: pr.required_date || null,
        sla_hours: slaHours,
      }] as any);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['purchase_activities'] });
      toast({ title: 'Purchase request created', description: 'A tracking task has been auto-generated.' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const updateRequest = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Record<string, any>) => {
      const { error } = await supabase.from('purchase_requests').update({ ...payload, updated_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      toast({ title: 'Request updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  return { ...query, requests: query.data || [], createRequest, updateRequest };
};
