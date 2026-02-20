import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { PhoneCall, Mail, MessageSquare, Activity, Loader2 } from 'lucide-react';
import { useReportData } from '@/hooks/useReportData';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface Props { filters: Record<string, string>; }

const CommunicationReports: React.FC<Props> = ({ filters }) => {
  const { commsSummary, activityLogs, callCount, emailCount, meetingCount, noteCount, isLoading } = useReportData(filters);

  // Fetch recent call logs
  const { data: recentCallLogs } = useQuery({
    queryKey: ['report-call-logs-detail'],
    queryFn: async () => {
      const { data } = await supabase
        .from('call_logs')
        .select('id, call_status, call_outcome, duration_seconds, created_at, lead_id, notes, profiles(full_name)')
        .order('created_at', { ascending: false })
        .limit(10);
      return data ?? [];
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground text-sm">Loading live data…</span>
      </div>
    );
  }

  const cs = commsSummary as any;
  const totalCalls = cs.total_calls ?? 0;
  const connectedCalls = cs.connected_calls ?? 0;
  const answerRate = totalCalls > 0 ? Math.round((connectedCalls / totalCalls) * 100) : 0;
  const avgDuration = cs.avg_duration_mins ?? 0;

  const totalActivities = activityLogs.length;

  // Activity type breakdown for chart
  const activityBreakdown = [
    { type: 'Calls', count: callCount },
    { type: 'Emails', count: emailCount },
    { type: 'Meetings', count: meetingCount },
    { type: 'Notes', count: noteCount },
    { type: 'Other', count: totalActivities - callCount - emailCount - meetingCount - noteCount },
  ].filter(a => a.count > 0);

  // Daily activity trend (last 7 days from activity_logs)
  const dailyActivity: Record<string, number> = {};
  activityLogs.forEach(a => {
    const day = new Date(a.created_at ?? '').toLocaleDateString('en-IN', { weekday: 'short' });
    dailyActivity[day] = (dailyActivity[day] ?? 0) + 1;
  });
  const dailyChartData = Object.entries(dailyActivity).map(([day, count]) => ({ day, count })).slice(0, 7);

  const callLogs = recentCallLogs ?? [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPICard label="Total Calls (30d)" value={String(totalCalls)} icon={PhoneCall} />
        <KPICard label="Call Answer Rate" value={`${answerRate}%`} positive={answerRate >= 50} icon={PhoneCall} />
        <KPICard label="Total Activities (30d)" value={String(totalActivities)} positive icon={Activity} />
        <KPICard label="Avg Call Duration" value={avgDuration > 0 ? `${avgDuration}m` : 'N/A'} positive icon={MessageSquare} />
      </div>

      {/* Activity Type Breakdown */}
      <ReportCard title="Activity Breakdown (Last 30 Days)" subtitle="All CRM activities by type" badge="Live">
        {activityBreakdown.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">No activity data in this period</div>
        ) : (
          <div className="space-y-3">
            {activityBreakdown.map(a => {
              const pct = totalActivities > 0 ? Math.round((a.count / totalActivities) * 100) : 0;
              return (
                <div key={a.type}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium">{a.type}</span>
                    <span className="text-muted-foreground">{a.count} activities · {pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ReportCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Daily Activity Chart */}
        <ReportCard title="Daily Activity Trend" subtitle="Activities logged per day">
          {dailyChartData.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">No activity data</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={dailyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} strokeOpacity={0.5} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" name="Activities" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ReportCard>

        {/* Call Summary */}
        <ReportCard title="Call Summary (30 Days)" subtitle="Connected vs total calls">
          <div className="space-y-4">
            {[
              { label: 'Total Calls Made', value: totalCalls, color: 'bg-primary' },
              { label: 'Calls Connected', value: connectedCalls, color: 'bg-success' },
              { label: 'Not Connected', value: totalCalls - connectedCalls, color: 'bg-muted-foreground' },
            ].map(c => (
              <div key={c.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium">{c.label}</span>
                  <span className="text-foreground font-semibold">{c.value}</span>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${c.color}`} style={{ width: totalCalls > 0 ? `${Math.round((c.value / totalCalls) * 100)}%` : '0%' }} />
                </div>
              </div>
            ))}
            <div className="text-xs text-muted-foreground pt-2 border-t border-border/50">
              Answer Rate: <span className="font-semibold text-foreground">{answerRate}%</span>
              {avgDuration > 0 && <span className="ml-3">Avg Duration: <span className="font-semibold text-foreground">{avgDuration} min</span></span>}
            </div>
          </div>
        </ReportCard>
      </div>

      {/* Recent Call Logs */}
      <ReportCard title="Recent Call Log" subtitle="Latest call activity" badge="Live">
        {callLogs.length === 0 ? (
          <div className="flex items-center justify-center h-16 text-muted-foreground text-sm">No call logs found</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Rep</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs text-right">Duration</TableHead>
                  <TableHead className="text-xs">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {callLogs.map(c => (
                  <TableRow key={c.id}>
                    <TableCell className="text-xs font-medium">{(c.profiles as any)?.full_name ?? 'Unknown'}</TableCell>
                    <TableCell>
                      <Badge variant={c.call_outcome === 'connected' || c.call_status === 'connected' ? 'default' : 'secondary'} className="text-[10px] capitalize">
                        {c.call_outcome ?? c.call_status ?? 'unknown'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-right text-muted-foreground">
                      {c.duration_seconds ? `${Math.round(c.duration_seconds / 60)}m ${c.duration_seconds % 60}s` : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(c.created_at ?? '').toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </ReportCard>
    </div>
  );
};

export default CommunicationReports;
