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
      const { error } = await supabase.from('purchase_requests').insert([{
        ...payload,
        requested_by: user!.id,
        tenant_id: profile?.tenant_id,
      }] as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      toast({ title: 'Purchase request created' });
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
