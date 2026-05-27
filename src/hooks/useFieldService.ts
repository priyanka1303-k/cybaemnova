import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { isAdminRole, isManagerRole } from '@/types/crm';

export type VisitType = 'installation' | 'support' | 'maintenance' | 'demo' | 'inspection';
export type VisitPriority = 'low' | 'medium' | 'high' | 'critical';
export type VisitStatus = 'scheduled' | 'assigned' | 'in_transit' | 'on_site' | 'completed' | 'cancelled' | 'rescheduled';

export interface FieldServiceVisit {
  id: string;
  tenant_id: string;
  visit_title: string | null;
  visit_type: string;
  priority: string;
  work_order_id: string | null;
  client_id: string | null;
  client_location_id: string | null;
  deal_id: string | null;
  lead_id: string | null;
  amc_contract_id: string | null;
  project_id: string | null;
  ticket_id: string | null;
  candidate_id: string | null;
  vendor_id: string | null;
  module_type: string | null;
  reference_id: string | null;
  reference_label: string | null;
  approval_status: 'pending' | 'approved' | 'rejected' | 'escalated';
  approved_by: string | null;
  approved_at: string | null;
  approval_notes: string | null;
  requires_approval: boolean;
  assigned_user_id: string | null;
  assigned_by: string | null;
  created_by: string | null;
  asset_id: string | null;
  visit_date: string;
  scheduled_time: string | null;
  expected_duration: string | null;
  check_in_time: string | null;
  check_out_time: string | null;
  check_in_lat: number | null;
  check_in_lng: number | null;
  check_out_lat: number | null;
  check_out_lng: number | null;
  distance_km: number | null;
  location: string | null;
  status: string;
  problem_description: string | null;
  instructions: string | null;
  report_notes: string | null;
  work_done_summary: string | null;
  issue_resolved: boolean | null;
  parts_used: string | null;
  client_feedback: string | null;
  customer_signature: boolean;
  customer_signature_url: string | null;
  visit_images: string[] | null;
  issues_found: string | null;
  resolution: string | null;
  created_at: string;
  // Joined fields
  client_name?: string;
  engineer_name?: string;
  deal_title?: string;
  lead_title?: string;
  amc_title?: string;
  assigned_by_name?: string;
  assigned_engineers?: { id: string; name: string }[];
  location_name?: string;
  approver_name?: string;
}


export const useFieldService = () => {
  const queryClient = useQueryClient();
  const { tenant } = useTenant();
  const { user, role, roles } = useAuth();
  const effectiveRoles = (roles?.length ? roles : (role ? [role] : [])) as string[];
  const canViewTeamVisits = effectiveRoles.some(r => isAdminRole(r) || isManagerRole(r));

  const { data: visits = [], isLoading } = useQuery({
    queryKey: ['field-service-visits', tenant?.id, user?.id, canViewTeamVisits],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('field_service_visits')
        .select('*')
        .eq('tenant_id', tenant!.id)
        .order('visit_date', { ascending: false });
      if (error) throw error;

      const clientIds = [...new Set((data || []).filter(v => v.client_id).map(v => v.client_id!))];
      const userIds = [...new Set([
        ...(data || []).filter(v => v.assigned_user_id).map(v => v.assigned_user_id!),
        ...(data || []).filter(v => (v as any).assigned_by).map(v => (v as any).assigned_by!),
      ])];
      const dealIds = [...new Set((data || []).filter(v => (v as any).deal_id).map(v => (v as any).deal_id!))];
      const leadIds = [...new Set((data || []).filter(v => (v as any).lead_id).map(v => (v as any).lead_id!))];
      const amcIds = [...new Set((data || []).filter(v => (v as any).amc_contract_id).map(v => (v as any).amc_contract_id!))];
      const locationIds = [...new Set((data || []).filter(v => (v as any).client_location_id).map(v => (v as any).client_location_id!))];
      const visitIds = (data || []).map(v => v.id);

      const [clients, users, deals, leads, amcs, assignments, locations] = await Promise.all([
        clientIds.length ? supabase.from('clients').select('id, business_name').in('id', clientIds).then(r => r.data || []) : [],
        userIds.length ? supabase.from('profiles').select('id, full_name').in('id', userIds).then(r => r.data || []) : [],
        dealIds.length ? supabase.from('closures').select('id, business_name').in('id', dealIds).then(r => r.data || []) : [],
        leadIds.length ? supabase.from('leads').select('id, business_name').in('id', leadIds).then(r => r.data || []) : [],
        amcIds.length ? supabase.from('amc_contracts').select('id, contract_number').in('id', amcIds).then(r => r.data || []) : [],
        visitIds.length ? supabase.from('visit_engineer_assignments' as any).select('visit_id, engineer_id').in('visit_id', visitIds).then(r => r.data || []) : [],
        locationIds.length ? supabase.from('client_locations' as any).select('id, location_name').in('id', locationIds).then(r => r.data || []) : [],
      ]);

      // Fetch engineer names for assignments
      const assignmentEngineerIds = [...new Set((assignments as any[]).map((a: any) => a.engineer_id))];
      let assignmentEngineers: any[] = [];
      if (assignmentEngineerIds.length) {
        const { data: engData } = await supabase.from('profiles').select('id, full_name').in('id', assignmentEngineerIds);
        assignmentEngineers = engData || [];
      }

      const clientMap = new Map(clients.map(c => [c.id, c.business_name] as [string, string]));
      const userMap = new Map(users.map(u => [u.id, u.full_name] as [string, string]));
      const dealMap = new Map(deals.map((d: any) => [d.id, d.business_name] as [string, string]));
      const leadMap = new Map(leads.map((l: any) => [l.id, l.business_name] as [string, string]));
      const amcMap = new Map(amcs.map(a => [a.id, a.contract_number] as [string, string]));
      const engMap = new Map(assignmentEngineers.map((e: any) => [e.id, e.full_name] as [string, string]));
      const locationMap = new Map((locations as any[]).map((l: any) => [l.id, l.location_name] as [string, string]));

      // Build assignment map: visit_id -> engineer list
      const assignmentMap = new Map<string, { id: string; name: string }[]>();
      (assignments as any[]).forEach((a: any) => {
        const list = assignmentMap.get(a.visit_id) || [];
        list.push({ id: a.engineer_id, name: engMap.get(a.engineer_id) || 'Unknown' });
        assignmentMap.set(a.visit_id, list);
      });

      const enriched = (data || []).map(v => ({
        ...v,
        client_name: v.client_id ? clientMap.get(v.client_id) : undefined,
        engineer_name: v.assigned_user_id ? userMap.get(v.assigned_user_id) : undefined,
        deal_title: (v as any).deal_id ? dealMap.get((v as any).deal_id) : undefined,
        lead_title: (v as any).lead_id ? leadMap.get((v as any).lead_id) : undefined,
        amc_title: (v as any).amc_contract_id ? amcMap.get((v as any).amc_contract_id) : undefined,
        assigned_by_name: (v as any).assigned_by ? userMap.get((v as any).assigned_by) : undefined,
        assigned_engineers: assignmentMap.get(v.id) || [],
        location_name: (v as any).client_location_id ? locationMap.get((v as any).client_location_id) : undefined,
      })) as unknown as FieldServiceVisit[];

      if (canViewTeamVisits) return enriched;
      return enriched.filter(v =>
        v.assigned_user_id === user?.id ||
        (v.assigned_engineers || []).some(e => e.id === user?.id)
      );
    },
    enabled: !!tenant && !!user,
  });

  // Helper: log visit history
  const logHistory = async (visitId: string, action: string, fieldName?: string, oldValue?: string, newValue?: string) => {
    try {
      await supabase.from('visit_history' as any).insert({
        visit_id: visitId,
        user_id: user!.id,
        tenant_id: tenant!.id,
        action,
        field_name: fieldName || null,
        old_value: oldValue || null,
        new_value: newValue || null,
      });
    } catch { /* non-blocking */ }
  };

  const createVisit = useMutation({
    mutationFn: async (visit: Partial<FieldServiceVisit> & { engineer_ids?: string[] }) => {
      const { engineer_ids, ...visitData } = visit;
      const { data, error } = await supabase
        .from('field_service_visits')
        .insert({
          ...visitData,
          tenant_id: tenant!.id,
          created_by: user?.id,
          assigned_by: visitData.assigned_user_id ? user?.id : null,
        } as any)
        .select()
        .single();
      if (error) throw error;

      // Insert multi-engineer assignments
      if (engineer_ids && engineer_ids.length > 0 && data) {
        const assignments = engineer_ids.map(eid => ({
          visit_id: data.id,
          engineer_id: eid,
          assigned_by: user?.id,
          tenant_id: tenant!.id,
        }));
        await supabase.from('visit_engineer_assignments' as any).insert(assignments);
      }

      // Log creation
      if (data) await logHistory(data.id, 'created');

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['field-service-visits'] });
      toast.success('Visit scheduled');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateVisit = useMutation({
    mutationFn: async ({ id, engineer_ids, ...updates }: Partial<FieldServiceVisit> & { id: string; engineer_ids?: string[] }) => {
      // Fetch old record for diff
      const oldVisit = visits.find(v => v.id === id);

      const { error } = await supabase
        .from('field_service_visits')
        .update({ ...updates, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;

      // Log field-level changes
      if (oldVisit) {
        const trackFields = ['status', 'visit_date', 'scheduled_time', 'priority', 'visit_type', 'assigned_user_id', 'client_id', 'visit_title', 'problem_description', 'work_done_summary', 'issue_resolved', 'parts_used', 'issues_found', 'resolution', 'report_notes', 'client_feedback'];
        const historyPromises: Promise<void>[] = [];
        for (const field of trackFields) {
          const oldVal = (oldVisit as any)[field];
          const newVal = (updates as any)[field];
          if (newVal !== undefined && String(newVal ?? '') !== String(oldVal ?? '')) {
            const action = field === 'status' ? 'status_change' : 'updated';
            historyPromises.push(logHistory(id, action, field, String(oldVal ?? ''), String(newVal ?? '')));
          }
        }
        await Promise.all(historyPromises);
      }

      // Update multi-engineer assignments if provided
      if (engineer_ids !== undefined) {
        await supabase.from('visit_engineer_assignments' as any).delete().eq('visit_id', id);
        if (engineer_ids.length > 0) {
          const assignments = engineer_ids.map(eid => ({
            visit_id: id,
            engineer_id: eid,
            assigned_by: user?.id,
            tenant_id: tenant!.id,
          }));
          await supabase.from('visit_engineer_assignments' as any).insert(assignments);
          await logHistory(id, 'engineer_assigned', 'engineers', undefined, `${engineer_ids.length} engineer(s)`);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['field-service-visits'] });
      queryClient.invalidateQueries({ queryKey: ['visit-history'] });
      toast.success('Visit updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return { visits, isLoading, createVisit, updateVisit };
};
