import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { Shield, Lock, Download, UserCheck, Loader2, AlertTriangle } from 'lucide-react';
import { useReportData } from '@/hooks/useReportData';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface Props { filters: Record<string, string>; }

const SecurityReports: React.FC<Props> = ({ filters }) => {
  const { securitySummary, securityLogEntries, isLoading } = useReportData(filters);

  // Fetch real access control audit entries
  const { data: accessAuditLogs } = useQuery({
    queryKey: ['report-access-audit'],
    queryFn: async () => {
      const { data } = await supabase
        .from('access_control_audit')
        .select('id, action_type, entity_type, changed_by, created_at, change_reason')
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

  const ss = securitySummary as any;
  const failedLogins = ss.failed_logins ?? 0;
  const totalExports = ss.total_exports ?? 0;
  const permissionChanges = ss.permission_changes ?? 0;
  const totalEvents = ss.total_events_30d ?? 0;

  const logs = securityLogEntries ?? [];
  const auditLogs = accessAuditLogs ?? [];

  const loginLogs = logs.filter(l => l.event_type?.includes('login'));
  const exportLogs = logs.filter(l => l.event_type?.includes('export'));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPICard label="Failed Logins (30d)" value={String(failedLogins)} positive={failedLogins === 0} icon={Lock} />
        <KPICard label="Total Events (30d)" value={String(totalEvents)} icon={UserCheck} />
        <KPICard label="Data Exports" value={String(totalExports)} icon={Download} />
        <KPICard label="Permission Changes" value={String(permissionChanges)} positive={permissionChanges < 5} icon={Shield} />
      </div>

      {/* Security Audit Log */}
      <ReportCard title="Security Audit Log (Last 30 Days)" subtitle="All security-relevant events" badge="Live">
        {logs.length === 0 ? (
          <div className="flex items-center justify-center h-16 text-muted-foreground text-sm">No security events in this period</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Event</TableHead>
                  <TableHead className="text-xs hidden md:table-cell">User</TableHead>
                  <TableHead className="text-xs hidden md:table-cell">IP Address</TableHead>
                  <TableHead className="text-xs">Time</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.slice(0, 10).map(l => (
                  <TableRow key={l.id}>
                    <TableCell className="text-xs font-medium capitalize">{(l.event_type ?? '').replace(/_/g, ' ')}</TableCell>
                    <TableCell className="text-xs text-muted-foreground hidden md:table-cell">{l.user_email ?? '—'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono hidden md:table-cell">{l.ip_address ?? '—'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(l.created_at ?? '').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </TableCell>
                    <TableCell>
                      <Badge variant={l.success ? 'default' : 'destructive'} className="text-[10px]">
                        {l.success ? 'Success' : 'Failed'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </ReportCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Access Control Audit */}
        <ReportCard title="Access Control Changes" subtitle="Permission and role change audit" badge="Live">
          {auditLogs.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">No access changes recorded</div>
          ) : (
            <div className="space-y-2.5">
              {auditLogs.map(a => (
                <div key={a.id} className="flex items-start gap-2.5 py-2 border-b last:border-0">
                  <Shield className="h-3.5 w-3.5 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium capitalize">{(a.action_type ?? '').replace(/_/g, ' ')}</div>
                    <div className="text-[10px] text-muted-foreground">{a.entity_type} · {a.change_reason ?? 'No reason given'}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      {new Date(a.created_at ?? '').toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ReportCard>

        {/* Security Summary */}
        <ReportCard title="Security Health Summary" subtitle="Key security metrics for last 30 days">
          <div className="space-y-3">
            {[
              { label: 'Failed Login Attempts', count: failedLogins, risk: failedLogins > 20 ? 'high' : failedLogins > 5 ? 'medium' : 'low' },
              { label: 'Data Export Events', count: totalExports, risk: totalExports > 10 ? 'medium' : 'low' },
              { label: 'Permission Changes', count: permissionChanges, risk: permissionChanges > 10 ? 'medium' : 'low' },
              { label: 'Total Security Events', count: totalEvents, risk: 'low' },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between py-2 border-b last:border-0">
                <div className="flex items-center gap-2">
                  {item.risk === 'high' ? (
                    <span className="text-base">🔴</span>
                  ) : item.risk === 'medium' ? (
                    <span className="text-base">🟡</span>
                  ) : (
                    <span className="text-base">🟢</span>
                  )}
                  <span className="text-xs font-medium">{item.label}</span>
                </div>
                <Badge
                  variant={item.risk === 'high' ? 'destructive' : item.risk === 'medium' ? 'secondary' : 'outline'}
                  className="text-[10px]"
                >
                  {item.count}
                </Badge>
              </div>
            ))}
          </div>
        </ReportCard>
      </div>
    </div>
  );
};

export default SecurityReports;
