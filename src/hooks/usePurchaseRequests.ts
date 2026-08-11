import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { notifyByRoles } from '@/lib/moduleNotifications';

/**
 * Insert in-app notifications into the shared `notifications` table for every
 * user in the target roles + any explicit additional user IDs. Best-effort — never throws.
 */
async function insertPurchaseInAppNotifications(params: {
  roles: string[];
  additionalUserIds?: (string | null | undefined)[];
  tenantId: string | null;
  title: string;
  message: string;
  notificationType?: string;
  priority?: 'low' | 'medium' | 'high';
  entityId?: string;
  entityType?: string;
}) {
  try {
    if (!params.tenantId) return;
    const userIds = new Set<string>();
    (params.additionalUserIds || []).forEach(id => { if (id) userIds.add(id); });

    if (params.roles.length > 0) {
      const { data: roleUsers } = await supabase
        .from('user_roles')
        .select('user_id')
        .in('role', params.roles as any);
      (roleUsers || []).forEach(r => userIds.add(r.user_id));
    }
    if (userIds.size === 0) return;

    // Only notify users that actually belong to this tenant
    const { data: profs } = await supabase
      .from('profiles')
      .select('id')
      .in('id', [...userIds])
      .eq('tenant_id', params.tenantId);
    const tenantUserIds = (profs || []).map(p => p.id);
    if (tenantUserIds.length === 0) return;

    const rows = tenantUserIds.map(uid => ({
      user_id: uid,
      tenant_id: params.tenantId!,
      notification_type: (params.notificationType || 'general') as any,
      title: params.title,
      message: params.message,
      module_source: 'purchase',
      related_entity_type: params.entityType || 'purchase_request',
      related_entity_id: params.entityId || null,
      priority: params.priority || 'medium',
    }));
    await supabase.from('notifications').insert(rows as any);
  } catch (err) {
    console.warn('[purchase] in-app notification insert failed:', err);
  }
}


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

export interface PurchaseApprovalEntry {
  id: string;
  purchase_request_id: string;
  action: string;
  from_status: string | null;
  to_status: string;
  performed_by: string;
  comments: string | null;
  created_at: string;
  performer?: { full_name: string } | null;
}

export const PR_STATUSES = [
  'draft', 'requested', 'under_review', 'approved', 'rejected', 'ordered', 'delivered', 'closed',
] as const;

export const PR_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  requested: 'Requested',
  under_review: 'Under Review',
  approved: 'Approved',
  rejected: 'Rejected',
  ordered: 'Ordered',
  delivered: 'Delivered',
  closed: 'Closed',
};

export const PR_STATUS_COLORS: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800/40 dark:text-slate-300',
  requested: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  under_review: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  approved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  ordered: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  delivered: 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300',
  closed: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
};

export const PR_PRIORITY_LABELS: Record<string, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

// Allowed transitions per status
export const PR_ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ['requested'],
  requested: ['under_review', 'rejected'],
  under_review: ['approved', 'rejected'],
  approved: ['ordered', 'rejected'],
  rejected: ['requested'], // can resubmit
  ordered: ['delivered'],
  delivered: ['closed'],
  closed: [],
};

// Workflow tasks to auto-generate
const WORKFLOW_TASKS = [
  { activity_type: 'general', title: 'Review Purchase Request', sla_hours_key: 'review' },
  { activity_type: 'vendor_evaluation', title: 'Vendor Quotation Collection', sla_hours_key: 'quotation' },
  { activity_type: 'vendor_evaluation', title: 'Vendor Selection', sla_hours_key: 'selection' },
  { activity_type: 'general', title: 'Purchase Order Creation', sla_hours_key: 'po_creation' },
  { activity_type: 'delivery_inspection', title: 'Delivery Confirmation', sla_hours_key: 'delivery' },
];

const SLA_HOURS: Record<string, Record<string, number>> = {
  urgent: { review: 4, quotation: 8, selection: 4, po_creation: 4, delivery: 8 },
  high:   { review: 8, quotation: 16, selection: 8, po_creation: 8, delivery: 16 },
  medium: { review: 16, quotation: 24, selection: 16, po_creation: 16, delivery: 24 },
  low:    { review: 24, quotation: 48, selection: 24, po_creation: 24, delivery: 48 },
};

export const usePurchaseRequests = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  useRealtimeSync([
    { table: 'purchase_requests', queryKeys: [['purchase_requests']] },
    { table: 'purchase_approval_history', queryKeys: [['purchase_approval_history']] },
  ]);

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

  // Fetch approval history for a specific PR
  const useApprovalHistory = (prId: string | null) => useQuery({
    queryKey: ['purchase_approval_history', prId],
    queryFn: async () => {
      if (!prId) return [];
      const { data, error } = await supabase
        .from('purchase_approval_history')
        .select('*, performer:profiles!purchase_approval_history_performed_by_fkey(full_name)')
        .eq('purchase_request_id', prId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data as unknown as PurchaseApprovalEntry[]) || [];
    },
    enabled: !!user && !!prId,
  });

  const createRequest = useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const tenantId = profile?.tenant_id;

      const { data: prData, error } = await supabase.from('purchase_requests').insert([{
        ...payload,
        status: 'requested',
        requested_by: user!.id,
        tenant_id: tenantId,
      }] as any).select('id, request_number, item_name, priority, required_date').single();
      if (error) throw error;

      const pr = prData as any;
      const priority = payload.priority || 'medium';
      const slaConfig = SLA_HOURS[priority] || SLA_HOURS.medium;

      // Find purchase_manager for assignment
      let assignTo: string | null = null;
      const { data: purchaseManagers } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'purchase_manager')
        .limit(1);
      if (purchaseManagers && purchaseManagers.length > 0) {
        assignTo = purchaseManagers[0].user_id;
      }

      // Auto-create all workflow tasks
      const tasks = WORKFLOW_TASKS.map((wt, idx) => ({
        tenant_id: tenantId,
        title: `${wt.title}: PR-${pr.request_number} – ${pr.item_name}`,
        description: `Auto-generated workflow task for PR-${pr.request_number}.\nStep ${idx + 1} of ${WORKFLOW_TASKS.length}: ${wt.title}`,
        activity_type: wt.activity_type,
        status: idx === 0 ? 'pending' : 'pending', // all start as pending
        priority,
        assigned_to: assignTo,
        created_by: user!.id,
        purchase_request_id: pr.id,
        due_date: pr.required_date || null,
        sla_hours: slaConfig[wt.sla_hours_key],
      }));

      await supabase.from('purchase_activities').insert(tasks as any);

      // Record approval history entry
      await supabase.from('purchase_approval_history').insert([{
        tenant_id: tenantId,
        purchase_request_id: pr.id,
        action: 'submitted',
        from_status: null,
        to_status: 'requested',
        performed_by: user!.id,
        comments: `Purchase request submitted for ${pr.item_name}`,
      }] as any);

      return { id: pr.id, tenantId, assignTo, requestNumber: pr.request_number, itemName: pr.item_name };
    },
    onSuccess: (ctx) => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['purchase_activities'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
      toast({ title: 'Purchase request created', description: '5 workflow tasks have been auto-generated.' });
      notifyByRoles({
        roles: ['admin', 'tenant_admin', 'purchase_manager'],
        additionalUserIds: [user?.id],
        eventType: 'purchase_request_created',
        title: 'New Purchase Request',
        message: `PR-${ctx?.requestNumber} for "${ctx?.itemName}" has been submitted.`,
        module: 'purchase',
        entityId: ctx?.id,
        entityType: 'purchase_request',
        tenantId: ctx?.tenantId || undefined,
      });
      // In-app notifications for Purchase team + assignee
      insertPurchaseInAppNotifications({
        roles: ['admin', 'tenant_admin', 'purchase_manager', 'purchase_executive'],
        additionalUserIds: [ctx?.assignTo],
        tenantId: ctx?.tenantId || null,
        title: 'New Purchase Request',
        message: `PR-${ctx?.requestNumber} — ${ctx?.itemName} needs review.`,
        notificationType: 'general',
        priority: 'medium',
        entityId: ctx?.id,
        entityType: 'purchase_request',
      });
      if (ctx?.assignTo) {
        insertPurchaseInAppNotifications({
          roles: [],
          additionalUserIds: [ctx.assignTo],
          tenantId: ctx.tenantId || null,
          title: 'Purchase Request Assigned',
          message: `PR-${ctx.requestNumber} — ${ctx.itemName} has been assigned to you.`,
          notificationType: 'task_assigned',
          priority: 'high',
          entityId: ctx.id,
          entityType: 'purchase_request',
        });
      }
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });


  // Approval action mutation
  const approvalAction = useMutation({
    mutationFn: async ({ id, action, toStatus, comments }: {
      id: string; action: string; toStatus: string; comments?: string;
    }) => {
      // Get current request
      const { data: current } = await supabase.from('purchase_requests').select('status, tenant_id, requested_by, request_number, item_name').eq('id', id).single() as any;
      const fromStatus = current?.status;


      // Update request status
      const updatePayload: Record<string, any> = {
        status: toStatus,
        updated_at: new Date().toISOString(),
      };
      if (toStatus === 'approved') {
        updatePayload.approved_by = user!.id;
        updatePayload.approved_at = new Date().toISOString();
      }
      if (toStatus === 'rejected') {
        updatePayload.rejection_reason = comments || null;
      }

      const { error } = await supabase.from('purchase_requests').update(updatePayload as any).eq('id', id);
      if (error) throw error;

      // Record approval history
      await supabase.from('purchase_approval_history').insert([{
        tenant_id: current?.tenant_id,
        purchase_request_id: id,
        action,
        from_status: fromStatus,
        to_status: toStatus,
        performed_by: user!.id,
        comments: comments || null,
      }] as any);

      // Auto-update related tasks based on status transitions
      if (toStatus === 'under_review') {
        // Mark "Review Purchase Request" task as in_progress
        const { data: reviewTasks } = await supabase.from('purchase_activities')
          .select('id')
          .eq('purchase_request_id', id)
          .like('title', '%Review Purchase Request%')
          .eq('status', 'pending');
        if (reviewTasks?.length) {
          await supabase.from('purchase_activities').update({
            status: 'in_progress', started_at: new Date().toISOString(), updated_at: new Date().toISOString(),
          } as any).eq('id', reviewTasks[0].id);
        }
      }
      if (toStatus === 'approved') {
        // Complete review task, start vendor quotation
        const { data: tasks } = await supabase.from('purchase_activities')
          .select('id, title')
          .eq('purchase_request_id', id)
          .in('status', ['pending', 'in_progress']);
        for (const t of (tasks || [])) {
          if (t.title.includes('Review Purchase Request')) {
            await supabase.from('purchase_activities').update({
              status: 'completed', completed_at: new Date().toISOString(), updated_at: new Date().toISOString(),
            } as any).eq('id', t.id);
          }
          if (t.title.includes('Vendor Quotation')) {
            await supabase.from('purchase_activities').update({
              status: 'in_progress', started_at: new Date().toISOString(), updated_at: new Date().toISOString(),
            } as any).eq('id', t.id);
          }
        }
      }
      if (toStatus === 'ordered') {
        // Complete vendor tasks, start PO creation
        const { data: tasks } = await supabase.from('purchase_activities')
          .select('id, title')
          .eq('purchase_request_id', id)
          .in('status', ['pending', 'in_progress']);
        for (const t of (tasks || [])) {
          if (t.title.includes('Vendor Quotation') || t.title.includes('Vendor Selection') || t.title.includes('Purchase Order')) {
            await supabase.from('purchase_activities').update({
              status: 'completed', completed_at: new Date().toISOString(), updated_at: new Date().toISOString(),
            } as any).eq('id', t.id);
          }
        }
        // Start delivery task
        const { data: deliveryTasks } = await supabase.from('purchase_activities')
          .select('id')
          .eq('purchase_request_id', id)
          .like('title', '%Delivery Confirmation%')
          .eq('status', 'pending');
        if (deliveryTasks?.length) {
          await supabase.from('purchase_activities').update({
            status: 'in_progress', started_at: new Date().toISOString(), updated_at: new Date().toISOString(),
          } as any).eq('id', deliveryTasks[0].id);
        }
      }
      if (toStatus === 'delivered' || toStatus === 'closed') {
        // Complete all remaining tasks
        await supabase.from('purchase_activities').update({
          status: 'completed', completed_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        } as any).eq('purchase_request_id', id).neq('status', 'completed');
      }
      if (toStatus === 'rejected') {
        // Put all tasks on hold
        await supabase.from('purchase_activities').update({
          status: 'on_hold', updated_at: new Date().toISOString(),
        } as any).eq('purchase_request_id', id).neq('status', 'completed');
      }
      return {
        tenantId: current?.tenant_id ?? null,
        requestedBy: current?.requested_by ?? null,
        requestNumber: current?.request_number ?? null,
        itemName: current?.item_name ?? '',
      };
    },
    onSuccess: (ctx, variables: { id: string; action: string; toStatus: string; comments?: string }) => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['purchase_activities'] });
      qc.invalidateQueries({ queryKey: ['purchase_approval_history'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
      toast({ title: 'Status updated successfully' });
      const statusLabel = PR_STATUS_LABELS[variables.toStatus] || variables.toStatus;
      notifyByRoles({
        roles: ['admin', 'purchase_manager', 'purchase_executive'],
        additionalUserIds: [user?.id, ctx?.requestedBy],
        eventType: `purchase_request_${variables.toStatus}`,
        title: `Purchase Request ${statusLabel}`,
        message: `PR-${ctx?.requestNumber} — ${ctx?.itemName} has been ${variables.action}.`,
        module: 'purchase',
        entityId: variables.id,
        entityType: 'purchase_request',
        tenantId: ctx?.tenantId || undefined,
      });
      insertPurchaseInAppNotifications({
        roles: ['admin', 'purchase_manager', 'purchase_executive'],
        additionalUserIds: [ctx?.requestedBy],
        tenantId: ctx?.tenantId || null,
        title: `PR ${statusLabel}`,
        message: `PR-${ctx?.requestNumber} — ${ctx?.itemName} has been ${variables.action}.`,
        notificationType: 'general',
        priority: variables.toStatus === 'rejected' ? 'high' : 'medium',
        entityId: variables.id,
        entityType: 'purchase_request',
      });
    },
    onError: (e: Error) => toast({ title: 'Action failed', description: e.message, variant: 'destructive' }),
  });

  const updateRequest = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Record<string, any>) => {
      const { error } = await supabase.from('purchase_requests').update({ ...payload, updated_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
      const { data: pr } = await supabase.from('purchase_requests')
        .select('tenant_id, requested_by, request_number, item_name')
        .eq('id', id).maybeSingle() as any;
      return { id, tenantId: pr?.tenant_id ?? null, requestedBy: pr?.requested_by ?? null, requestNumber: pr?.request_number, itemName: pr?.item_name };
    },
    onSuccess: (ctx) => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
      toast({ title: 'Request updated' });
      insertPurchaseInAppNotifications({
        roles: ['admin', 'purchase_manager', 'purchase_executive'],
        additionalUserIds: [ctx?.requestedBy],
        tenantId: ctx?.tenantId || null,
        title: 'Purchase Request Updated',
        message: `PR-${ctx?.requestNumber} — ${ctx?.itemName} was updated.`,
        notificationType: 'general',
        priority: 'low',
        entityId: ctx?.id,
        entityType: 'purchase_request',
      });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const deleteRequest = useMutation({
    mutationFn: async (id: string) => {
      // Check for linked POs
      const { count } = await supabase
        .from('purchase_orders')
        .select('id', { count: 'exact', head: false })
        .eq('purchase_request_id', id);
      if (count && count > 0) {
        throw new Error(`Cannot delete: request has ${count} linked purchase order(s).`);
      }
      // Delete linked tasks
      await supabase.from('purchase_activities').delete().eq('purchase_request_id', id);
      // Delete approval history
      await supabase.from('purchase_approval_history').delete().eq('purchase_request_id', id);
      const { error } = await supabase.from('purchase_requests').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['purchase_activities'] });
      toast({ title: 'Purchase request deleted' });
    },
    onError: (e: Error) => toast({ title: 'Delete failed', description: e.message, variant: 'destructive' }),
  });

  const bulkDeleteRequests = useMutation({
    mutationFn: async (ids: string[]) => {
      await supabase.from('purchase_activities').delete().in('purchase_request_id', ids);
      await supabase.from('purchase_approval_history').delete().in('purchase_request_id', ids);
      const { error } = await supabase.from('purchase_requests').delete().in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['purchase_activities'] });
      toast({ title: 'Purchase requests deleted' });
    },
    onError: (e: Error) => toast({ title: 'Bulk delete failed', description: e.message, variant: 'destructive' }),
  });

  return { ...query, requests: query.data || [], createRequest, updateRequest, approvalAction, useApprovalHistory, deleteRequest, bulkDeleteRequests };
};
