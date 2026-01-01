import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { differenceInHours } from 'date-fns';
import { useServices } from './useServices';

export interface ServiceSlaData {
  serviceId: string;
  serviceName: string;
  defaultSlaHours: number;
  avgActualDeliveryHours: number;
  totalDeliveries: number;
  onTimeCount: number;
  delayedCount: number;
  slaOnTimePercent: number;
  slaDelayedPercent: number;
}

export const useServiceSlaAnalytics = () => {
  const { services, isLoading: servicesLoading } = useServices();

  const { data: slaItems = [], isLoading: slaLoading } = useQuery({
    queryKey: ['sla-service-analytics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('delivery_sla')
        .select('*, closures(selected_services)');
      if (error) throw error;
      return data;
    },
  });

  const serviceSlaData: ServiceSlaData[] = useMemo(() => {
    return services.map(service => {
      // Find SLAs that include this service
      const serviceSlAs = slaItems.filter(sla => {
        const selectedServices = sla.closures?.selected_services || [];
        return selectedServices.includes(service.id);
      });

      const completedItems = serviceSlAs.filter(s => s.website_live_time);
      const onTimeItems = serviceSlAs.filter(s => s.sla_status === 'on_time');
      const delayedItems = serviceSlAs.filter(s => s.sla_status === 'delayed');

      let totalDeliveryTime = 0;
      completedItems.forEach(item => {
        if (item.start_time && item.website_live_time) {
          totalDeliveryTime += differenceInHours(
            new Date(item.website_live_time),
            new Date(item.start_time)
          );
        }
      });

      const avgActualDeliveryHours = completedItems.length > 0
        ? Math.round(totalDeliveryTime / completedItems.length)
        : 0;

      const totalCompleted = onTimeItems.length + delayedItems.length;
      const slaOnTimePercent = totalCompleted > 0
        ? Math.round((onTimeItems.length / totalCompleted) * 100)
        : 0;

      const slaDelayedPercent = totalCompleted > 0
        ? Math.round((delayedItems.length / totalCompleted) * 100)
        : 0;

      return {
        serviceId: service.id,
        serviceName: service.name,
        defaultSlaHours: service.default_sla_hours,
        avgActualDeliveryHours,
        totalDeliveries: completedItems.length,
        onTimeCount: onTimeItems.length,
        delayedCount: delayedItems.length,
        slaOnTimePercent,
        slaDelayedPercent,
      };
    }).filter(s => s.totalDeliveries > 0);
  }, [services, slaItems]);

  return {
    serviceSlaData,
    isLoading: servicesLoading || slaLoading,
  };
};
