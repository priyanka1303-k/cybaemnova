import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ReportCard from './ReportCard';
import KPICard from './KPICard';
import { Heart, Star, AlertTriangle, Users, Loader2 } from 'lucide-react';
import { useReportData } from '@/hooks/useReportData';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface Props { filters: Record<string, string>; }

const CustomerSuccessReports: React.FC<Props> = ({ filters }) => {
  const { clientHealthSummary, clients, isLoading } = useReportData(filters);

  // Fetch real account health data
  const { data: healthRecords } = useQuery({
    queryKey: ['report-account-health'],
    queryFn: async () => {
      const { data } = await supabase
        .from('account_health')
        .select('id, client_id, health_score, risk_level, last_reviewed, clients(business_name, company_name)')
        .order('health_score', { ascending: true })
        .limit(20);
      return data ?? [];
    },
  });

  // Fetch renewals (closures with payment pending and future dates)
  const { data: upcomingRenewals } = useQuery({
    queryKey: ['report-renewals'],
    queryFn: async () => {
      const { data } = await supabase
        .from('closures')
        .select('id, business_name, amount, payment_status, payment_due_date, currency')
        .is('deleted_at', null)
        .in('payment_status', ['pending', 'partial'])
        .order('payment_due_date', { ascending: true })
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

  const hs = clientHealthSummary as any;
  const avgScore = hs.avg_health_score ?? 0;
  const atRiskCount = (hs.at_risk ?? 0) + (hs.critical ?? 0);
  const totalHealthRecords = hs.total ?? 0;
  const healthyPct = totalHealthRecords > 0 ? Math.round(((hs.healthy ?? 0) / totalHealthRecords) * 100) : 0;

  const healthDistribution = [
    { label: 'Healthy (80–100)', count: hs.healthy ?? 0, pct: totalHealthRecords > 0 ? Math.round(((hs.healthy ?? 0) / totalHealthRecords) * 100) : 0 },
    { label: 'Good (60–79)', count: hs.good ?? 0, pct: totalHealthRecords > 0 ? Math.round(((hs.good ?? 0) / totalHealthRecords) * 100) : 0 },
    { label: 'At Risk (40–59)', count: hs.at_risk ?? 0, pct: totalHealthRecords > 0 ? Math.round(((hs.at_risk ?? 0) / totalHealthRecords) * 100) : 0 },
    { label: 'Critical (<40)', count: hs.critical ?? 0, pct: totalHealthRecords > 0 ? Math.round(((hs.critical ?? 0) / totalHealthRecords) * 100) : 0 },
  ];

  const fmtL = (n: number) => n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : `₹${(n / 1000).toFixed(0)}K`;

  const getRiskVariant = (risk: string | null) => {
    if (risk === 'high') return 'destructive';
    if (risk === 'medium') return 'secondary';
    return 'default';
  };

  const renewals = upcomingRenewals ?? [];
  const atRiskRenewals = renewals.filter(r => !r.payment_due_date || new Date(r.payment_due_date) < new Date(Date.now() + 7 * 86400000));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KPICard label="Avg Health Score" value={avgScore > 0 ? `${avgScore}/100` : 'N/A'} positive={avgScore >= 60} icon={Heart} />
        <KPICard label="Total Clients" value={String(clients.length)} positive icon={Users} />
        <KPICard label="At-Risk Accounts" value={String(atRiskCount)} positive={atRiskCount === 0} icon={AlertTriangle} />
        <KPICard label="Healthy Accounts" value={healthyPct > 0 ? `${healthyPct}%` : 'N/A'} positive={healthyPct >= 60} icon={Star} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Health Distribution */}
        <ReportCard title="Client Health Score Distribution" subtitle="All tracked accounts" badge="Live">
          {totalHealthRecords === 0 ? (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">
              No account health data recorded yet
            </div>
          ) : (
            <div className="space-y-3">
              {healthDistribution.map(h => (
                <div key={h.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium">{h.label}</span>
                    <span className="text-muted-foreground">{h.count} clients ({h.pct}%)</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${h.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </ReportCard>

        {/* At-Risk Clients */}
        <ReportCard title="At-Risk Client Accounts" subtitle="Accounts with low health scores" badge="Live">
          {(healthRecords ?? []).filter(h => (h.health_score ?? 100) < 60).length === 0 ? (
            <div className="flex items-center justify-center h-24 text-muted-foreground text-sm">
              🎉 No at-risk accounts detected!
            </div>
          ) : (
            <div className="space-y-2.5">
              {(healthRecords ?? [])
                .filter(h => (h.health_score ?? 100) < 60)
                .slice(0, 6)
                .map(h => {
                  const clientName = (h.clients as any)?.business_name || (h.clients as any)?.company_name || 'Unknown Client';
                  return (
                    <div key={h.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                      <div>
                        <div className="text-xs font-medium">{clientName}</div>
                        <div className="text-[10px] text-muted-foreground">Score: {h.health_score ?? 0}/100</div>
                      </div>
                      <Badge variant={getRiskVariant(h.risk_level)} className="text-[10px] capitalize">
                        {h.risk_level ?? 'unknown'} risk
                      </Badge>
                    </div>
                  );
                })}
            </div>
          )}
        </ReportCard>
      </div>

      {/* Upcoming Renewals / Pending Payments */}
      <ReportCard title="Pending Payments & Renewals" subtitle="Open deals awaiting payment" badge="Live">
        {renewals.length === 0 ? (
          <div className="flex items-center justify-center h-16 text-muted-foreground text-sm">
            No pending payments
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Client / Deal</TableHead>
                  <TableHead className="text-xs text-right">Value</TableHead>
                  <TableHead className="text-xs">Due Date</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {renewals.map(r => {
                  const isOverdue = r.payment_due_date && new Date(r.payment_due_date) < new Date();
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="text-xs font-medium max-w-[160px] truncate">{r.business_name || 'Unnamed Deal'}</TableCell>
                      <TableCell className="text-xs text-right text-primary font-semibold">{fmtL(r.amount ?? 0)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {r.payment_due_date ? new Date(r.payment_due_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : 'TBD'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={isOverdue ? 'destructive' : r.payment_status === 'partial' ? 'secondary' : 'outline'} className="text-[10px] capitalize">
                          {isOverdue ? 'Overdue' : r.payment_status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </ReportCard>
    </div>
  );
};

export default CustomerSuccessReports;
