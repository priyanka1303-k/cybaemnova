import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Activity, History } from 'lucide-react';
import { useTeamPerformance } from '@/hooks/useTeamPerformance';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/lib/formatters';
import { getDate, getDaysInMonth } from 'date-fns';
import PerformanceHistoryPanel from './PerformanceHistoryPanel';

const MANAGER_ROLES = ['admin', 'tenant_admin', 'founder', 'branch_manager'];

const PerformanceForecast: React.FC = () => {
  const { data = [], isLoading } = useTeamPerformance();
  const { roles, role } = useAuth();
  const isManager = useMemo(() => {
    const all = roles?.length ? roles : (role ? [role] : []);
    return all.some(r => MANAGER_ROLES.includes(r as string));
  }, [roles, role]);

  const rows = useMemo(() => {
    const today = new Date();
    const dayOfMonth = getDate(today);
    const totalDays = getDaysInMonth(today);
    const progress = (dayOfMonth / totalDays) * 100;

    // Forecast is computed server-side by the unified Performance Engine (single source of truth).
    return data.map(r => {
      const revenue = Number(r.monthly_revenue || 0);
      const target = Number(r.target_value || 0);
      const forecast = Number(r.forecast_revenue || 0);
      const gap = target > 0 ? Math.max(target - forecast, 0) : 0;
      const onPace = target > 0 ? forecast >= target : null;
      return { ...r, revenue, target, forecast, gap, onPace, progress };
    });
  }, [data]);

  const monthProgress = rows[0]?.progress ?? 0;

  const current = (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Activity className="h-4 w-4" />
          Forecast — Current Month
        </CardTitle>
        <CardDescription>
          Month progress: {monthProgress.toFixed(0)}% · Forecast = (current revenue ÷ days passed) × total days
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-sm text-muted-foreground">Loading…</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">User</TableHead>
                <TableHead className="text-xs text-right">Revenue (MTD)</TableHead>
                <TableHead className="text-xs text-right">Target</TableHead>
                <TableHead className="text-xs text-right">Projected (EOM)</TableHead>
                <TableHead className="text-xs text-right">Gap</TableHead>
                <TableHead className="text-xs text-right">Outlook</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(r => (
                <TableRow key={r.user_id}>
                  <TableCell className="font-medium text-sm">{r.name || '—'}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">{formatCurrency(r.revenue)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">
                    {r.target > 0 ? formatCurrency(r.target) : <span className="text-xs text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-sm font-medium">{formatCurrency(r.forecast)}</TableCell>
                  <TableCell className="text-right tabular-nums text-sm">
                    {r.target > 0 ? (
                      r.gap > 0 ? <span className="text-warning">{formatCurrency(r.gap)}</span> : <span className="text-success">✓</span>
                    ) : <span className="text-xs text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.onPace === null ? (
                      <Badge variant="outline" className="text-muted-foreground">No Target</Badge>
                    ) : r.onPace ? (
                      <Badge variant="outline" className="bg-success/15 text-success border-success/30">On Pace</Badge>
                    ) : (
                      <Badge variant="outline" className="bg-warning/15 text-warning border-warning/30">Behind</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground text-xs">No data.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );

  if (!isManager) return current;

  return (
    <Tabs defaultValue="current" className="space-y-3">
      <TabsList>
        <TabsTrigger value="current" className="gap-1.5"><Activity className="h-3.5 w-3.5" />Current</TabsTrigger>
        <TabsTrigger value="history" className="gap-1.5"><History className="h-3.5 w-3.5" />History</TabsTrigger>
      </TabsList>
      <TabsContent value="current">{current}</TabsContent>
      <TabsContent value="history"><PerformanceHistoryPanel variant="forecast" /></TabsContent>
    </Tabs>
  );
};

export default PerformanceForecast;
