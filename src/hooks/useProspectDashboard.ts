import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';

export interface ProspectDashboardData {
  // Status summary
  statusCounts: Record<string, number>;
  totalProspects: number;
  // Score breakdown
  hotCount: number;
  warmCount: number;
  coldCount: number;
  unscored: number;
  // Source distribution
  sourceCounts: Record<string, number>;
  // Conversion funnel
  totalCreated: number;
  contacted: number;
  interested: number;
  meetingScheduled: number;
  proposalSent: number;
  converted: number;
  conversionRate: number;
}

const MANAGER_ROLES = ['admin', 'tenant_admin', 'founder', 'branch_manager', 'sales_manager', 'delivery_manager', 'operations_manager', 'super_admin'];

export const useProspectDashboard = () => {
  const { user, role } = useAuth();
  const { tenantId } = useTenantFilter();
  const isManagerRole = MANAGER_ROLES.includes(role || '');

  return useQuery({
    queryKey: ['prospect-dashboard', tenantId, user?.id, isManagerRole ? 'all' : 'my'],
    queryFn: async (): Promise<ProspectDashboardData> => {
      let junctionProspectIds: string[] = [];

      if (!isManagerRole && user?.id && role !== 'lead_partner') {
        const { data: assignments, error: assignmentsError } = await supabase
          .from('prospect_assignments')
          .select('prospect_id')
          .eq('user_id', user.id);

        if (assignmentsError) throw assignmentsError;
        junctionProspectIds = (assignments || []).map((assignment) => assignment.prospect_id);
      }

      let query = supabase
        .from('prospects')
        .select('id, status, source, ai_score, is_converted, created_at, assigned_to, created_by_user_id')
        .eq('tenant_id', tenantId!)
        .is('deleted_at', null);

      if (!isManagerRole && user?.id) {
        if (role === 'lead_partner') {
          query = query.eq('created_by_user_id', user.id);
        } else if (junctionProspectIds.length > 0) {
          query = query.or(`assigned_to.eq.${user.id},created_by_user_id.eq.${user.id},id.in.(${junctionProspectIds.join(',')})`);
        } else {
          query = query.or(`assigned_to.eq.${user.id},created_by_user_id.eq.${user.id}`);
        }
      }

      const { data: prospects, error } = await query;
      if (error) throw error;

      const safeProspects = prospects || [];

      const totalProspects = safeProspects.length;

      // Status counts
      const statusCounts: Record<string, number> = {};
      safeProspects.forEach(p => {
        const s = p.status || 'not_called';
        statusCounts[s] = (statusCounts[s] || 0) + 1;
      });

      // Score breakdown (Hot >= 70, Warm 40-69, Cold < 40)
      let hotCount = 0, warmCount = 0, coldCount = 0, unscored = 0;
      safeProspects.forEach(p => {
        if (p.ai_score == null) { unscored++; return; }
        if (p.ai_score >= 70) hotCount++;
        else if (p.ai_score >= 40) warmCount++;
        else coldCount++;
      });

      // Source distribution
      const sourceCounts: Record<string, number> = {};
      safeProspects.forEach(p => {
        const src = p.source || 'unknown';
        sourceCounts[src] = (sourceCounts[src] || 0) + 1;
      });

      // Conversion funnel
      const contacted = safeProspects.filter(p => !['not_called'].includes(p.status)).length;
      const interested = safeProspects.filter(p => ['interested', 'meeting_scheduled', 'proposal_sent', 'converted_to_lead'].includes(p.status)).length;
      const meetingScheduled = safeProspects.filter(p => ['meeting_scheduled', 'proposal_sent', 'converted_to_lead'].includes(p.status)).length;
      const proposalSent = safeProspects.filter(p => ['proposal_sent', 'converted_to_lead'].includes(p.status)).length;
      const converted = safeProspects.filter(p => p.status === 'converted_to_lead' || p.is_converted).length;
      const conversionRate = totalProspects > 0 ? Math.round((converted / totalProspects) * 100) : 0;

      return {
        statusCounts,
        totalProspects,
        hotCount,
        warmCount,
        coldCount,
        unscored,
        sourceCounts,
        totalCreated: totalProspects,
        contacted,
        interested,
        meetingScheduled,
        proposalSent,
        converted,
        conversionRate,
      };
    },
    enabled: !!user && !!tenantId,
    refetchInterval: 60000,
  });
};
