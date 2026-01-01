import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, TrendingUp, Users } from 'lucide-react';
import { differenceInHours, differenceInDays } from 'date-fns';

interface SalesPerformance {
  userId: string;
  userName: string;
  totalLeads: number;
  dealsCreated: number;
  totalDealValue: number;
  avgClosureTimeHours: number;
  conversionRate: number;
}

export const SalesPerformanceTable: React.FC = () => {
  // Fetch profiles (sales executives)
  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles-sales'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email');
      if (error) throw error;
      return data;
    },
  });

  // Fetch user roles to identify sales executives
  const { data: userRoles = [] } = useQuery({
    queryKey: ['user-roles-sales'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['sales_executive', 'admin']);
      if (error) throw error;
      return data;
    },
  });

  // Fetch all leads
  const { data: leads = [], isLoading: leadsLoading } = useQuery({
    queryKey: ['leads-performance'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('leads')
        .select('id, sales_executive_id, created_at, call_status');
      if (error) throw error;
      return data;
    },
  });

  // Fetch all closures
  const { data: closures = [], isLoading: closuresLoading } = useQuery({
    queryKey: ['closures-performance'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('closures')
        .select('id, sales_executive_id, lead_id, amount, created_at');
      if (error) throw error;
      return data;
    },
  });

  const salesPerformance: SalesPerformance[] = useMemo(() => {
    const salesUserIds = userRoles
      .filter(r => r.role === 'sales_executive' || r.role === 'admin')
      .map(r => r.user_id);

    return salesUserIds.map(userId => {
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
            totalClosureTimeHours += hours;
            closuresWithLeads++;
          }
        }
      });

      const avgClosureTimeHours = closuresWithLeads > 0 
        ? Math.round(totalClosureTimeHours / closuresWithLeads) 
        : 0;

      const conversionRate = userLeads.length > 0 
        ? Math.round((userClosures.length / userLeads.length) * 100) 
        : 0;

      return {
        userId,
        userName: profile?.full_name || profile?.email || 'Unknown',
        totalLeads: userLeads.length,
        dealsCreated: userClosures.length,
        totalDealValue: userClosures.reduce((sum, c) => sum + (c.amount || 0), 0),
        avgClosureTimeHours,
        conversionRate,
      };
    }).filter(p => p.totalLeads > 0 || p.dealsCreated > 0);
  }, [profiles, userRoles, leads, closures]);

  const isLoading = leadsLoading || closuresLoading;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Sales Performance by User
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
          <TrendingUp className="h-5 w-5" />
          Sales Performance by User
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sales Executive</TableHead>
              <TableHead className="text-right">Leads Assigned</TableHead>
              <TableHead className="text-right">Deals Created</TableHead>
              <TableHead className="text-right">Total Deal Value</TableHead>
              <TableHead className="text-right">Avg Closure Time</TableHead>
              <TableHead className="text-right">Conversion Rate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {salesPerformance.map((perf) => (
              <TableRow key={perf.userId}>
                <TableCell className="font-medium">{perf.userName}</TableCell>
                <TableCell className="text-right">{perf.totalLeads}</TableCell>
                <TableCell className="text-right">{perf.dealsCreated}</TableCell>
                <TableCell className="text-right">₹{perf.totalDealValue.toLocaleString()}</TableCell>
                <TableCell className="text-right">
                  {perf.avgClosureTimeHours > 0 ? (
                    perf.avgClosureTimeHours > 24 
                      ? `${Math.round(perf.avgClosureTimeHours / 24)}d` 
                      : `${perf.avgClosureTimeHours}h`
                  ) : '-'}
                </TableCell>
                <TableCell className="text-right">
                  <Badge variant={perf.conversionRate >= 20 ? 'default' : 'secondary'}>
                    {perf.conversionRate}%
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
            {salesPerformance.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No sales data available
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
