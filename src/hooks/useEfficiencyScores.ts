import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { differenceInHours } from 'date-fns';
import { useTenantFilter } from '@/hooks/useTenantFilter';

export interface SalesEfficiencyScore {
  userId: string;
  userName: string;
  avgClosureTimeHours: number;
  conversionRate: number;
  revenueGenerated: number;
  efficiencyScore: number;
  rank: 'Top Performer' | 'Average' | 'Needs Improvement';
}

export interface DeliveryEfficiencyScore {
  userId: string;
  userName: string;
  avgDeliveryTimeHours: number;
  slaOnTimePercent: number;
  delayedCount: number;
  efficiencyScore: number;
  slaCompliancePercent: number;
  rank: 'Top Performer' | 'Average' | 'Needs Improvement';
}

export const useEfficiencyScores = () => {
  const { tenantId } = useTenantFilter();

  // Fetch all required data
  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles-efficiency', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('id, full_name, email').eq('tenant_id', tenantId!);
      if (error) throw error;
      return data;
    },
  });

  const { data: userRoles = [] } = useQuery({
    queryKey: ['user-roles-efficiency', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('user_roles').select('user_id, role');
      if (error) throw error;
      return data;
    },
  });

  const { data: leads = [] } = useQuery({
    queryKey: ['leads-efficiency', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('leads').select('id, sales_executive_id, created_at').eq('tenant_id', tenantId!);
      if (error) throw error;
      return data;
    },
  });

  const { data: closures = [] } = useQuery({
    queryKey: ['closures-efficiency', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('closures').select('id, sales_executive_id, lead_id, amount, created_at, selected_services').eq('tenant_id', tenantId!);
      if (error) throw error;
      return data;
    },
  });

  const { data: slaItems = [], isLoading } = useQuery({
    queryKey: ['sla-efficiency'],
    queryFn: async () => {
      const { data, error } = await supabase.from('delivery_sla').select('*, closures(selected_services)');
      if (error) throw error;
      return data;
    },
  });

  const { data: settings = [] } = useQuery({
    queryKey: ['efficiency-settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('efficiency_settings').select('*');
      if (error) throw error;
      return data;
    },
  });

  // Sales Efficiency Scores
  const salesEfficiencyScores: SalesEfficiencyScore[] = useMemo(() => {
    const salesUserIds = userRoles
      .filter(r => r.role === 'sales_executive')
      .map(r => r.user_id);

    const scores = salesUserIds.map(userId => {
      const profile = profiles.find(p => p.id === userId);
      const userLeads = leads.filter(l => l.sales_executive_id === userId);
      const userClosures = closures.filter(c => c.sales_executive_id === userId);

      // Calculate average closure time
      let totalClosureTimeHours = 0;
      let closuresWithLeads = 0;

      userClosures.forEach(closure => {
        if (closure.lead_id) {
          const lead = leads.find(l => l.id === closure.lead_id);
          if (lead) {
            const hours = differenceInHours(new Date(closure.created_at), new Date(lead.created_at));
            totalClosureTimeHours += Math.max(hours, 0);
            closuresWithLeads++;
          }
        }
      });

      const avgClosureTimeHours = closuresWithLeads > 0 
        ? Math.round(totalClosureTimeHours / closuresWithLeads) 
        : 0;

      const conversionRate = userLeads.length > 0 
        ? (userClosures.length / userLeads.length) * 100 
        : 0;

      const revenueGenerated = userClosures.reduce((sum, c) => sum + (c.amount || 0), 0);

      // Calculate efficiency score (0-100)
      // Faster closure = higher score, higher conversion = higher score
      const closureThreshold = settings.find(s => s.setting_key === 'sales_closure_threshold_hours');
      const thresholdValue = closureThreshold?.setting_value as { fast?: number; slow?: number } | null;
      const fastThreshold = thresholdValue?.fast ?? 24;
      const slowThreshold = thresholdValue?.slow ?? 168;

      let closureScore = 50;
      if (avgClosureTimeHours > 0) {
        if (avgClosureTimeHours <= fastThreshold) {
          closureScore = 100;
        } else if (avgClosureTimeHours >= slowThreshold) {
          closureScore = 0;
        } else {
          closureScore = Math.round(100 - ((avgClosureTimeHours - fastThreshold) / (slowThreshold - fastThreshold)) * 100);
        }
      }

      const conversionScore = Math.min(conversionRate * 2, 100); // 50% conversion = 100 score

      // Weighted average: 40% closure time, 40% conversion, 20% volume bonus
      const volumeBonus = Math.min(userClosures.length * 2, 20);
      const efficiencyScore = Math.round((closureScore * 0.4) + (conversionScore * 0.4) + volumeBonus);

      let rank: SalesEfficiencyScore['rank'] = 'Average';
      if (efficiencyScore >= 70) rank = 'Top Performer';
      else if (efficiencyScore < 40) rank = 'Needs Improvement';

      return {
        userId,
        userName: profile?.full_name || profile?.email || 'Unknown',
        avgClosureTimeHours,
        conversionRate: Math.round(conversionRate),
        revenueGenerated,
        efficiencyScore,
        rank,
      };
    }).filter(s => s.revenueGenerated > 0 || s.conversionRate > 0);

    return scores.sort((a, b) => b.efficiencyScore - a.efficiencyScore);
  }, [profiles, userRoles, leads, closures, settings]);

  // Delivery Efficiency Scores
  const deliveryEfficiencyScores: DeliveryEfficiencyScore[] = useMemo(() => {
    const deliveryUserIds = userRoles
      .filter(r => r.role === 'delivery')
      .map(r => r.user_id);

    // If no individual delivery users, show aggregate
    if (deliveryUserIds.length === 0) {
      const completedItems = slaItems.filter(s => s.website_live_time);
      const onTimeItems = slaItems.filter(s => s.sla_status === 'on_time');
      const delayedItems = slaItems.filter(s => s.sla_status === 'delayed');

      let totalDeliveryTime = 0;
      completedItems.forEach(item => {
        if (item.start_time && item.website_live_time) {
          totalDeliveryTime += differenceInHours(
            new Date(item.website_live_time), 
            new Date(item.start_time)
          );
        }
      });

      const avgDeliveryTimeHours = completedItems.length > 0 
        ? Math.round(totalDeliveryTime / completedItems.length) 
        : 0;

      const totalCompleted = onTimeItems.length + delayedItems.length;
      const slaOnTimePercent = totalCompleted > 0 
        ? Math.round((onTimeItems.length / totalCompleted) * 100) 
        : 0;

      const efficiencyScore = slaOnTimePercent;
      let rank: DeliveryEfficiencyScore['rank'] = 'Average';
      if (efficiencyScore >= 80) rank = 'Top Performer';
      else if (efficiencyScore < 50) rank = 'Needs Improvement';

      return [{
        userId: 'aggregate',
        userName: 'All Delivery Team',
        avgDeliveryTimeHours,
        slaOnTimePercent,
        delayedCount: delayedItems.length,
        efficiencyScore,
        slaCompliancePercent: slaOnTimePercent,
        rank,
      }];
    }

    return deliveryUserIds.map(userId => {
      const profile = profiles.find(p => p.id === userId);
      
      // Filter SLAs assigned to this user
      const userSlaItems = slaItems.filter(s => s.assigned_delivery_user_id === userId);
      const completedItems = userSlaItems.filter(s => s.website_live_time);
      const onTimeItems = userSlaItems.filter(s => s.sla_status === 'on_time');
      const delayedItems = userSlaItems.filter(s => s.sla_status === 'delayed');

      let totalDeliveryTime = 0;
      completedItems.forEach(item => {
        if (item.start_time && item.website_live_time) {
          totalDeliveryTime += differenceInHours(
            new Date(item.website_live_time), 
            new Date(item.start_time)
          );
        }
      });

      const avgDeliveryTimeHours = completedItems.length > 0 
        ? Math.round(totalDeliveryTime / completedItems.length) 
        : 0;

      const totalCompleted = onTimeItems.length + delayedItems.length;
      const slaOnTimePercent = totalCompleted > 0 
        ? Math.round((onTimeItems.length / totalCompleted) * 100) 
        : 0;

      // Efficiency score based on on-time percentage and avg delivery time
      const deliveryThreshold = settings.find(s => s.setting_key === 'delivery_threshold_hours');
      const thresholdValue = deliveryThreshold?.setting_value as { fast?: number; slow?: number } | null;
      const fastThreshold = thresholdValue?.fast ?? 4;
      const slowThreshold = thresholdValue?.slow ?? 12;

      let timeScore = 50;
      if (avgDeliveryTimeHours > 0) {
        if (avgDeliveryTimeHours <= fastThreshold) {
          timeScore = 100;
        } else if (avgDeliveryTimeHours >= slowThreshold) {
          timeScore = 0;
        } else {
          timeScore = Math.round(100 - ((avgDeliveryTimeHours - fastThreshold) / (slowThreshold - fastThreshold)) * 100);
        }
      }

      const efficiencyScore = Math.round((slaOnTimePercent * 0.7) + (timeScore * 0.3));

      let rank: DeliveryEfficiencyScore['rank'] = 'Average';
      if (efficiencyScore >= 80) rank = 'Top Performer';
      else if (efficiencyScore < 50) rank = 'Needs Improvement';

      return {
        userId,
        userName: profile?.full_name || profile?.email || 'Unknown',
        avgDeliveryTimeHours,
        slaOnTimePercent,
        delayedCount: delayedItems.length,
        efficiencyScore,
        slaCompliancePercent: slaOnTimePercent,
        rank,
      };
    }).sort((a, b) => b.efficiencyScore - a.efficiencyScore);
  }, [profiles, userRoles, slaItems, settings]);

  return {
    salesEfficiencyScores,
    deliveryEfficiencyScores,
    isLoading,
  };
};
