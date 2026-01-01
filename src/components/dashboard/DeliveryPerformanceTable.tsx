import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, Clock, CheckCircle2 } from 'lucide-react';
import { differenceInHours } from 'date-fns';

interface DeliveryPerformance {
  userId: string;
  userName: string;
  totalAssigned: number;
  completed: number;
  avgDeliveryTimeHours: number;
  onTimeCount: number;
  delayedCount: number;
}

export const DeliveryPerformanceTable: React.FC = () => {
  // Fetch profiles
  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles-delivery'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email');
      if (error) throw error;
      return data;
    },
  });

  // Fetch delivery team user roles
  const { data: userRoles = [] } = useQuery({
    queryKey: ['user-roles-delivery'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['delivery', 'admin']);
      if (error) throw error;
      return data;
    },
  });

  // Fetch all SLA items
  const { data: slaItems = [], isLoading } = useQuery({
    queryKey: ['sla-performance'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('delivery_sla')
        .select('*, closures(sales_executive_id)');
      if (error) throw error;
      return data;
    },
  });

  const deliveryPerformance: DeliveryPerformance[] = useMemo(() => {
    // For now, we'll aggregate by the delivery team (all delivery users see all SLAs)
    // In a more complex system, you'd have assignment tracking
    const deliveryUserIds = userRoles
      .filter(r => r.role === 'delivery')
      .map(r => r.user_id);

    // If no delivery users, show aggregate stats
    if (deliveryUserIds.length === 0) {
      // Show one row with aggregate data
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

      return [{
        userId: 'aggregate',
        userName: 'All Delivery Team',
        totalAssigned: slaItems.length,
        completed: completedItems.length,
        avgDeliveryTimeHours: completedItems.length > 0 
          ? Math.round(totalDeliveryTime / completedItems.length) 
          : 0,
        onTimeCount: onTimeItems.length,
        delayedCount: delayedItems.length,
      }];
    }

    // Calculate per-user stats (simplified - all delivery users share the workload)
    return deliveryUserIds.map(userId => {
      const profile = profiles.find(p => p.id === userId);
      
      // For now, each delivery user sees all items (adjust based on your assignment logic)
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

      return {
        userId,
        userName: profile?.full_name || profile?.email || 'Unknown',
        totalAssigned: slaItems.length,
        completed: completedItems.length,
        avgDeliveryTimeHours: completedItems.length > 0 
          ? Math.round(totalDeliveryTime / completedItems.length) 
          : 0,
        onTimeCount: onTimeItems.length,
        delayedCount: delayedItems.length,
      };
    });
  }, [profiles, userRoles, slaItems]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Delivery Performance by User
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Delivery Performance by User
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Delivery User</TableHead>
              <TableHead className="text-right">Total Assigned</TableHead>
              <TableHead className="text-right">Completed</TableHead>
              <TableHead className="text-right">Avg Delivery Time</TableHead>
              <TableHead className="text-right">On-Time</TableHead>
              <TableHead className="text-right">Delayed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deliveryPerformance.map((perf) => (
              <TableRow key={perf.userId}>
                <TableCell className="font-medium">{perf.userName}</TableCell>
                <TableCell className="text-right">{perf.totalAssigned}</TableCell>
                <TableCell className="text-right">{perf.completed}</TableCell>
                <TableCell className="text-right">
                  {perf.avgDeliveryTimeHours > 0 ? (
                    perf.avgDeliveryTimeHours > 24 
                      ? `${Math.round(perf.avgDeliveryTimeHours / 24)}d` 
                      : `${perf.avgDeliveryTimeHours}h`
                  ) : '-'}
                </TableCell>
                <TableCell className="text-right">
                  <Badge variant="default" className="bg-green-600">
                    {perf.onTimeCount}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Badge variant="destructive">
                    {perf.delayedCount}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
            {deliveryPerformance.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No delivery data available
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
