import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { differenceInHours } from 'date-fns';
import { useTenantFilter } from '@/hooks/useTenantFilter';

export interface SalesHeatmapData {
  userId: string;
  userName: string;
  leadToClosureHours: number;
  heatLevel: 'fast' | 'medium' | 'slow';
  dealsCount: number;
}

export interface DeliveryHeatmapData {
  userId: string;
  userName: string;
  avgDeliveryHours: number;
  heatLevel: 'fast' | 'medium' | 'slow';
  delayedCount: number;
  totalProjects: number;
}

export interface ServiceDelayData {
  serviceId: string;
  serviceName: string;
  delayedCount: number;
  totalCount: number;
  delayPercent: number;
  heatLevel: 'low' | 'medium' | 'high';
}

export const useHeatmapData = () => {
  const { tenantId } = useTenantFilter();

  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles-heatmap', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('id, full_name, email').eq('tenant_id', tenantId!);
      if (error) throw error;
      return data;
    },
  });

  const { data: userRoles = [] } = useQuery({
    queryKey: ['user-roles-heatmap', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('user_roles').select('user_id, role');
      if (error) throw error;
      return data;
    },
  });

  const { data: leads = [] } = useQuery({
    queryKey: ['leads-heatmap', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('leads').select('id, sales_executive_id, created_at').eq('tenant_id', tenantId!);
      if (error) throw error;
      return data;
    },
  });

  const { data: closures = [] } = useQuery({
    queryKey: ['closures-heatmap', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.from('closures').select('id, sales_executive_id, lead_id, created_at, selected_services').eq('tenant_id', tenantId!);
      if (error) throw error;
      return data;
    },
  });

  const { data: slaItems = [], isLoading } = useQuery({
    queryKey: ['sla-heatmap'],
    queryFn: async () => {
      const { data, error } = await supabase.from('delivery_sla').select('*, closures(selected_services)');
      if (error) throw error;
      return data;
    },
  });

  const { data: services = [] } = useQuery({
    queryKey: ['services-heatmap'],
    queryFn: async () => {
      const { data, error } = await supabase.from('services').select('id, name');
      if (error) throw error;
      return data;
    },
  });

  const { data: settings = [] } = useQuery({
    queryKey: ['efficiency-settings-heatmap'],
    queryFn: async () => {
      const { data, error } = await supabase.from('efficiency_settings').select('*');
      if (error) throw error;
      return data;
    },
  });

  // Sales Heatmap Data
  const salesHeatmapData: SalesHeatmapData[] = useMemo(() => {
    const salesUserIds = userRoles
      .filter(r => r.role === 'sales_executive')
      .map(r => r.user_id);

    const thresholds = settings.find(s => s.setting_key === 'sales_closure_threshold_hours');
    const thresholdValue = thresholds?.setting_value as { fast?: number; medium?: number } | null;
    const fastThreshold = thresholdValue?.fast ?? 24;
    const mediumThreshold = thresholdValue?.medium ?? 72;

    return salesUserIds.map(userId => {
      const profile = profiles.find(p => p.id === userId);
      const userClosures = closures.filter(c => c.sales_executive_id === userId);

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

      const avgHours = closuresWithLeads > 0 ? totalClosureTimeHours / closuresWithLeads : 0;

      let heatLevel: SalesHeatmapData['heatLevel'] = 'medium';
      if (avgHours > 0 && avgHours <= fastThreshold) heatLevel = 'fast';
      else if (avgHours > mediumThreshold) heatLevel = 'slow';

      return {
        userId,
        userName: profile?.full_name || profile?.email || 'Unknown',
        leadToClosureHours: Math.round(avgHours),
        heatLevel,
        dealsCount: userClosures.length,
      };
    }).filter(d => d.dealsCount > 0);
  }, [profiles, userRoles, leads, closures, settings]);

  // Delivery Heatmap Data
  const deliveryHeatmapData: DeliveryHeatmapData[] = useMemo(() => {
    const deliveryUserIds = userRoles
      .filter(r => r.role === 'delivery')
      .map(r => r.user_id);

    const thresholds = settings.find(s => s.setting_key === 'delivery_threshold_hours');
    const thresholdValue = thresholds?.setting_value as { fast?: number; medium?: number } | null;
    const fastThreshold = thresholdValue?.fast ?? 4;
    const mediumThreshold = thresholdValue?.medium ?? 6;

    // If no individual delivery users, show aggregate
    if (deliveryUserIds.length === 0 && slaItems.length > 0) {
      const completedItems = slaItems.filter(s => s.website_live_time);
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

      const avgHours = completedItems.length > 0 ? totalDeliveryTime / completedItems.length : 0;

      let heatLevel: DeliveryHeatmapData['heatLevel'] = 'medium';
      if (avgHours > 0 && avgHours <= fastThreshold) heatLevel = 'fast';
      else if (avgHours > mediumThreshold) heatLevel = 'slow';

      return [{
        userId: 'aggregate',
        userName: 'All Delivery Team',
        avgDeliveryHours: Math.round(avgHours),
        heatLevel,
        delayedCount: delayedItems.length,
        totalProjects: slaItems.length,
      }];
    }

    return deliveryUserIds.map(userId => {
      const profile = profiles.find(p => p.id === userId);
      const userSlaItems = slaItems.filter(s => s.assigned_delivery_user_id === userId);
      const completedItems = userSlaItems.filter(s => s.website_live_time);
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

      const avgHours = completedItems.length > 0 ? totalDeliveryTime / completedItems.length : 0;

      let heatLevel: DeliveryHeatmapData['heatLevel'] = 'medium';
      if (avgHours > 0 && avgHours <= fastThreshold) heatLevel = 'fast';
      else if (avgHours > mediumThreshold) heatLevel = 'slow';

      return {
        userId,
        userName: profile?.full_name || profile?.email || 'Unknown',
        avgDeliveryHours: Math.round(avgHours),
        heatLevel,
        delayedCount: delayedItems.length,
        totalProjects: userSlaItems.length,
      };
    }).filter(d => d.totalProjects > 0);
  }, [profiles, userRoles, slaItems, settings]);

  // Service Delay Heatmap
  const serviceDelayData: ServiceDelayData[] = useMemo(() => {
    return services.map(service => {
      const serviceSlAs = slaItems.filter(sla => {
        const selectedServices = sla.closures?.selected_services || [];
        return selectedServices.includes(service.id);
      });

      const delayedItems = serviceSlAs.filter(s => s.sla_status === 'delayed');
      const totalCount = serviceSlAs.length;
      const delayPercent = totalCount > 0 
        ? Math.round((delayedItems.length / totalCount) * 100) 
        : 0;

      let heatLevel: ServiceDelayData['heatLevel'] = 'low';
      if (delayPercent >= 30) heatLevel = 'high';
      else if (delayPercent >= 15) heatLevel = 'medium';

      return {
        serviceId: service.id,
        serviceName: service.name,
        delayedCount: delayedItems.length,
        totalCount,
        delayPercent,
        heatLevel,
      };
    }).filter(s => s.totalCount > 0);
  }, [services, slaItems]);

  return {
    salesHeatmapData,
    deliveryHeatmapData,
    serviceDelayData,
    isLoading,
  };
};
