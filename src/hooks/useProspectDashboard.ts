import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';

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

export const useProspectDashboard = () => {
  const { user } = useAuth();
  const { currentTenant } = useTenant();
  const tenantId = currentTenant?.id;

  return useQuery({
    queryKey: ['prospect-dashboard', tenantId],
    queryFn: async (): Promise<ProspectDashboardData> => {
      const { data: prospects = [] } = await supabase
        .from('prospects')
        .select('id, status, source, ai_score, is_converted, created_at')
        .eq('tenant_id', tenantId!)
        .is('deleted_at', null);

      const totalProspects = prospects.length;

      // Status counts
      const statusCounts: Record<string, number> = {};
      prospects.forEach(p => {
        const s = p.status || 'not_called';
        statusCounts[s] = (statusCounts[s] || 0) + 1;
      });

      // Score breakdown (Hot >= 70, Warm 40-69, Cold < 40)
      let hotCount = 0, warmCount = 0, coldCount = 0, unscored = 0;
      prospects.forEach(p => {
        if (p.ai_score == null) { unscored++; return; }
        if (p.ai_score >= 70) hotCount++;
        else if (p.ai_score >= 40) warmCount++;
        else coldCount++;
      });

      // Source distribution
      const sourceCounts: Record<string, number> = {};
      prospects.forEach(p => {
        const src = p.source || 'unknown';
        sourceCounts[src] = (sourceCounts[src] || 0) + 1;
      });

      // Conversion funnel
      const contacted = prospects.filter(p => !['not_called'].includes(p.status)).length;
      const interested = prospects.filter(p => ['interested', 'meeting_scheduled', 'proposal_sent', 'converted_to_lead'].includes(p.status)).length;
      const meetingScheduled = prospects.filter(p => ['meeting_scheduled', 'proposal_sent', 'converted_to_lead'].includes(p.status)).length;
      const proposalSent = prospects.filter(p => ['proposal_sent', 'converted_to_lead'].includes(p.status)).length;
      const converted = prospects.filter(p => p.status === 'converted_to_lead' || p.is_converted).length;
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
