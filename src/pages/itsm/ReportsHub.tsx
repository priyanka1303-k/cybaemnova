import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import {
  BarChart3,
  Download,
  Users,
  Building2,
  Shield,
  MapPin,
  Package,
  Star,
  FileText,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';

import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { downloadCsv, diffHours, fmtDate, type CsvColumn } from '@/lib/itsm/reportExport';

const COLORS = [
  'hsl(var(--primary))',
  '#a855f7',
  '#f59e0b',
  '#10b981',
  '#ef4444',
  '#3b82f6',
  '#ec4899',
  '#06b6d4',
];

// ---------------- Filters ----------------
type Filters = {
  from: string; // yyyy-mm-dd
  to: string;
  status: string;
  priority: string;
  clientId: string;
};

const defaultFilters = (): Filters => ({
  from: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
  to: format(new Date(), 'yyyy-MM-dd'),
  status: 'all',
  priority: 'all',
  clientId: 'all',
});

// ---------------- Data hook ----------------
function useReportsData(f: Filters) {
  const fromIso = startOfDay(new Date(f.from)).toISOString();
  const toIso = endOfDay(new Date(f.to)).toISOString();

  const tickets = useQuery({
    queryKey: ['rh-tickets', f],
    queryFn: async () => {
      let q = supabase
        .from('support_tickets')
        .select(
          `id, ticket_number, subject, status, priority, source, sla_breached, response_breached,
           sla_deadline, first_response_at, resolved_at, escalation_level, created_at, updated_at,
           client_id, company_id, assigned_to, category_id, subcategory,
           client:clients(id, business_name),
           company:portal_companies(id, name)`
        )
        .gte('created_at', fromIso)
        .lte('created_at', toIso)
        .eq('is_archived', false)
        .order('created_at', { ascending: false })
        .limit(1000);
      if (f.status !== 'all') q = q.eq('status', f.status as any);
      if (f.priority !== 'all') q = q.eq('priority', f.priority as any);
      if (f.clientId !== 'all') q = q.eq('client_id', f.clientId);
      const { data, error } = await q;
      if (error) throw error;
      const rows = data ?? [];

      // Resolve assignee and category via separate lookups (no FK relationships defined)
      const assigneeIds = Array.from(new Set(rows.map((r: any) => r.assigned_to).filter(Boolean)));
      const categoryIds = Array.from(new Set(rows.map((r: any) => r.category_id).filter(Boolean)));
      const [profilesRes, catsRes] = await Promise.all([
        assigneeIds.length
          ? supabase.from('profiles').select('id, full_name, email').in('id', assigneeIds as string[])
          : Promise.resolve({ data: [] as any[] }),
        categoryIds.length
          ? supabase.from('ticket_categories').select('id, name').in('id', categoryIds as string[])
          : Promise.resolve({ data: [] as any[] }),
      ]);
      const pMap = new Map((profilesRes.data ?? []).map((p: any) => [p.id, p]));
      const cMap = new Map((catsRes.data ?? []).map((c: any) => [c.id, c]));
      return rows.map((r: any) => ({
        ...r,
        assignee: r.assigned_to ? pMap.get(r.assigned_to) ?? null : null,
        category: r.category_id ? cMap.get(r.category_id) ?? null : null,
      }));
    },
  });

  const visits = useQuery({
    queryKey: ['rh-visits', f],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('field_service_visits')
        .select(
          `id, visit_title, visit_type, status, priority, visit_date, scheduled_time,
           check_in_time, check_out_time, location, distance_km, issue_resolved,
           client_id, assigned_user_id, asset_id, created_at,
           client:clients(business_name),
           engineer:profiles!field_service_visits_assigned_user_id_fkey(full_name, email)`
        )
        .gte('visit_date', f.from)
        .lte('visit_date', f.to)
        .order('visit_date', { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });

  const feedback = useQuery({
    queryKey: ['rh-feedback', f],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_feedback')
        .select('id, csat_rating, nps_score, comment, submitted_at, created_at, closure_id')
        .gte('created_at', fromIso)
        .lte('created_at', toIso)
        .order('created_at', { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });

  const contracts = useQuery({
    queryKey: ['rh-contracts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('amc_contracts')
        .select(
          `id, contract_number, title, status, start_date, end_date, contract_value,
           billing_frequency, sla_response_hours, client_id,
           client:clients(business_name)`
        )
        .order('end_date', { ascending: true })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });

  const clientList = useQuery({
    queryKey: ['rh-client-list'],
    queryFn: async () => {
      const { data } = await supabase
        .from('clients')
        .select('id, business_name')
        .order('business_name')
        .limit(500);
      return data ?? [];
    },
  });

  return { tickets, visits, feedback, contracts, clientList };
}

// ---------------- Small UI helpers ----------------
const Kpi: React.FC<{
  label: string;
  value: React.ReactNode;
  sub?: string;
  tone?: 'default' | 'success' | 'warn' | 'danger';
  icon?: React.ReactNode;
}> = ({ label, value, sub, tone = 'default', icon }) => {
  const toneCls =
    tone === 'success'
      ? 'text-emerald-600'
      : tone === 'warn'
      ? 'text-amber-600'
      : tone === 'danger'
      ? 'text-red-600'
      : 'text-foreground';
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
        {icon}
      </div>
      <div className={`text-2xl font-semibold mt-1 ${toneCls}`}>{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </Card>
  );
};

const ExportButton: React.FC<{ onClick: () => void; disabled?: boolean }> = ({
  onClick,
  disabled,
}) => (
  <Button size="sm" variant="outline" onClick={onClick} disabled={disabled}>
    <Download className="h-4 w-4 mr-1.5" />
    Export CSV
  </Button>
);

// ---------------- Page ----------------
const ReportsHub: React.FC = () => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<Filters>(defaultFilters());
  const [tab, setTab] = useState('overview');
  const data = useReportsData(filters);

  const tickets = data.tickets.data ?? [];
  const visits = data.visits.data ?? [];
  const feedback = data.feedback.data ?? [];
  const contracts = data.contracts.data ?? [];
  const clients = data.clientList.data ?? [];

  // ---------- Derived analytics ----------
  const ticketStats = useMemo(() => {
    const total = tickets.length;
    const open = tickets.filter((t: any) => !['resolved', 'closed'].includes(t.status)).length;
    const closed = tickets.filter((t: any) => ['resolved', 'closed'].includes(t.status)).length;
    const breached = tickets.filter((t: any) => t.sla_breached || t.response_breached).length;
    const escalated = tickets.filter((t: any) => (t.escalation_level ?? 0) > 0).length;
    const critical = tickets.filter((t: any) => t.priority === 'critical').length;
    const slaCompliance =
      total === 0 ? 100 : Math.round(((total - breached) / total) * 1000) / 10;
    const avgResolutionHrs =
      (() => {
        const r = tickets.filter((t: any) => t.resolved_at).map((t: any) => diffHours(t.created_at, t.resolved_at) ?? 0);
        return r.length ? Math.round((r.reduce((a, b) => a + b, 0) / r.length) * 10) / 10 : 0;
      })();
    const avgResponseHrs = (() => {
      const r = tickets
        .filter((t: any) => t.first_response_at)
        .map((t: any) => diffHours(t.created_at, t.first_response_at) ?? 0);
      return r.length ? Math.round((r.reduce((a, b) => a + b, 0) / r.length) * 10) / 10 : 0;
    })();
    return { total, open, closed, breached, escalated, critical, slaCompliance, avgResolutionHrs, avgResponseHrs };
  }, [tickets]);

  const byStatus = useMemo(() => {
    const m: Record<string, number> = {};
    tickets.forEach((t: any) => (m[t.status] = (m[t.status] ?? 0) + 1));
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [tickets]);

  const byPriority = useMemo(() => {
    const m: Record<string, number> = {};
    tickets.forEach((t: any) => (m[t.priority] = (m[t.priority] ?? 0) + 1));
    return ['critical', 'high', 'medium', 'low'].map((p) => ({ name: p, value: m[p] ?? 0 }));
  }, [tickets]);

  const bySource = useMemo(() => {
    const m: Record<string, number> = {};
    tickets.forEach((t: any) => (m[t.source ?? 'web'] = (m[t.source ?? 'web'] ?? 0) + 1));
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [tickets]);

  const dailyTrend = useMemo(() => {
    const m: Record<string, { date: string; created: number; resolved: number }> = {};
    tickets.forEach((t: any) => {
      const d = (t.created_at ?? '').slice(0, 10);
      if (!d) return;
      m[d] = m[d] ?? { date: d, created: 0, resolved: 0 };
      m[d].created++;
      if (t.resolved_at) {
        const r = t.resolved_at.slice(0, 10);
        m[r] = m[r] ?? { date: r, created: 0, resolved: 0 };
        m[r].resolved++;
      }
    });
    return Object.values(m).sort((a, b) => a.date.localeCompare(b.date));
  }, [tickets]);

  // Client rollup
  const clientRollup = useMemo(() => {
    const m = new Map<
      string,
      {
        clientId: string;
        clientName: string;
        total: number;
        open: number;
        closed: number;
        breached: number;
        escalated: number;
        avgResolutionHrs: number;
        _resolutions: number[];
      }
    >();
    tickets.forEach((t: any) => {
      const id = t.client_id ?? t.company_id ?? 'unassigned';
      const name = t.client?.business_name ?? t.company?.name ?? 'Unassigned';
      if (!m.has(id)) {
        m.set(id, {
          clientId: id,
          clientName: name,
          total: 0,
          open: 0,
          closed: 0,
          breached: 0,
          escalated: 0,
          avgResolutionHrs: 0,
          _resolutions: [],
        });
      }
      const row = m.get(id)!;
      row.total++;
      if (['resolved', 'closed'].includes(t.status)) row.closed++;
      else row.open++;
      if (t.sla_breached || t.response_breached) row.breached++;
      if ((t.escalation_level ?? 0) > 0) row.escalated++;
      if (t.resolved_at) {
        const h = diffHours(t.created_at, t.resolved_at);
        if (h !== null) row._resolutions.push(h);
      }
    });
    return Array.from(m.values())
      .map((r) => ({
        ...r,
        avgResolutionHrs: r._resolutions.length
          ? Math.round((r._resolutions.reduce((a, b) => a + b, 0) / r._resolutions.length) * 10) / 10
          : 0,
        complianceRate:
          r.total === 0 ? 100 : Math.round(((r.total - r.breached) / r.total) * 1000) / 10,
      }))
      .sort((a, b) => b.total - a.total);
  }, [tickets]);

  // Engineer rollup
  const engineerRollup = useMemo(() => {
    const m = new Map<
      string,
      {
        engineerId: string;
        engineerName: string;
        email: string;
        assigned: number;
        closed: number;
        breached: number;
        avgResolutionHrs: number;
        _res: number[];
      }
    >();
    tickets.forEach((t: any) => {
      if (!t.assigned_to) return;
      const id = t.assigned_to;
      if (!m.has(id)) {
        m.set(id, {
          engineerId: id,
          engineerName: t.assignee?.full_name ?? 'Unknown',
          email: t.assignee?.email ?? '',
          assigned: 0,
          closed: 0,
          breached: 0,
          avgResolutionHrs: 0,
          _res: [],
        });
      }
      const row = m.get(id)!;
      row.assigned++;
      if (['resolved', 'closed'].includes(t.status)) row.closed++;
      if (t.sla_breached) row.breached++;
      if (t.resolved_at) {
        const h = diffHours(t.created_at, t.resolved_at);
        if (h !== null) row._res.push(h);
      }
    });
    // Mix in visit counts per engineer
    const visitCount = new Map<string, number>();
    visits.forEach((v: any) => {
      if (!v.assigned_user_id) return;
      visitCount.set(v.assigned_user_id, (visitCount.get(v.assigned_user_id) ?? 0) + 1);
    });
    return Array.from(m.values())
      .map((r) => ({
        ...r,
        avgResolutionHrs: r._res.length
          ? Math.round((r._res.reduce((a, b) => a + b, 0) / r._res.length) * 10) / 10
          : 0,
        closureRate: r.assigned === 0 ? 0 : Math.round((r.closed / r.assigned) * 1000) / 10,
        visits: visitCount.get(r.engineerId) ?? 0,
      }))
      .sort((a, b) => b.assigned - a.assigned);
  }, [tickets, visits]);

  // Visit analytics
  const visitStats = useMemo(() => {
    const total = visits.length;
    const completed = visits.filter((v: any) => v.status === 'completed').length;
    const inProgress = visits.filter((v: any) => v.status === 'in_progress').length;
    const scheduled = visits.filter((v: any) => v.status === 'scheduled').length;
    const missed = visits.filter(
      (v: any) =>
        v.status === 'scheduled' && new Date(v.visit_date) < startOfDay(new Date()) && !v.check_in_time
    ).length;
    const durations = visits
      .filter((v: any) => v.check_in_time && v.check_out_time)
      .map((v: any) => diffHours(v.check_in_time, v.check_out_time) ?? 0);
    const avgDuration = durations.length
      ? Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10
      : 0;
    const totalKm = Math.round(
      visits.reduce((a: number, v: any) => a + (v.distance_km ?? 0), 0) * 10
    ) / 10;
    return { total, completed, inProgress, scheduled, missed, avgDuration, totalKm };
  }, [visits]);

  // CSAT
  const csatStats = useMemo(() => {
    const csatList = feedback.filter((f: any) => f.csat_rating !== null);
    const npsList = feedback.filter((f: any) => f.nps_score !== null);
    const csatAvg = csatList.length
      ? Math.round((csatList.reduce((a, b: any) => a + (b.csat_rating ?? 0), 0) / csatList.length) * 10) /
        10
      : 0;
    const csatPct = csatList.length
      ? Math.round((csatList.filter((f: any) => (f.csat_rating ?? 0) >= 4).length / csatList.length) * 100)
      : 0;
    const promoters = npsList.filter((f: any) => (f.nps_score ?? 0) >= 9).length;
    const detractors = npsList.filter((f: any) => (f.nps_score ?? 0) <= 6).length;
    const nps = npsList.length
      ? Math.round(((promoters - detractors) / npsList.length) * 100)
      : 0;
    return { count: feedback.length, csatAvg, csatPct, nps, promoters, detractors };
  }, [feedback]);

  const csatBuckets = useMemo(() => {
    const m: Record<string, number> = { '1★': 0, '2★': 0, '3★': 0, '4★': 0, '5★': 0 };
    feedback.forEach((f: any) => {
      if (f.csat_rating) m[`${f.csat_rating}★`]++;
    });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [feedback]);

  // Contract stats
  const contractStats = useMemo(() => {
    const now = new Date();
    const total = contracts.length;
    const active = contracts.filter((c: any) => c.status === 'active').length;
    const expiring = contracts.filter((c: any) => {
      const end = new Date(c.end_date);
      const days = (end.getTime() - now.getTime()) / 86400000;
      return c.status === 'active' && days <= 30 && days >= 0;
    }).length;
    const value = Math.round(
      contracts.reduce((a: number, c: any) => a + Number(c.contract_value ?? 0), 0)
    );
    return { total, active, expiring, value };
  }, [contracts]);

  // ---------- Export configs ----------
  const exportTickets = () => {
    const cols: CsvColumn<any>[] = [
      { key: 'ticket_number', label: 'Ticket #' },
      { key: 'subject', label: 'Subject' },
      { key: 'status', label: 'Status' },
      { key: 'priority', label: 'Priority' },
      { key: 'source', label: 'Source' },
      { key: 'client', label: 'Client', format: (r) => r.client?.business_name ?? r.company?.name ?? '' },
      { key: 'category', label: 'Category', format: (r) => r.category?.name ?? '' },
      { key: 'assignee', label: 'Assigned To', format: (r) => r.assignee?.full_name ?? '' },
      { key: 'sla_breached', label: 'SLA Breached', format: (r) => (r.sla_breached ? 'Yes' : 'No') },
      { key: 'escalation_level', label: 'Escalation' },
      { key: 'created_at', label: 'Created', format: (r) => fmtDate(r.created_at) },
      { key: 'resolved_at', label: 'Resolved', format: (r) => fmtDate(r.resolved_at) },
      {
        key: 'resolution_hrs',
        label: 'Resolution (hrs)',
        format: (r) => diffHours(r.created_at, r.resolved_at) ?? '',
      },
    ];
    downloadCsv('tickets-report', tickets, cols);
  };

  const exportClients = () =>
    downloadCsv('client-report', clientRollup, [
      { key: 'clientName', label: 'Client' },
      { key: 'total', label: 'Total Tickets' },
      { key: 'open', label: 'Open' },
      { key: 'closed', label: 'Closed' },
      { key: 'breached', label: 'SLA Breaches' },
      { key: 'escalated', label: 'Escalated' },
      { key: 'complianceRate', label: 'SLA Compliance %' },
      { key: 'avgResolutionHrs', label: 'Avg Resolution (hrs)' },
    ] as CsvColumn<any>[]);

  const exportEngineers = () =>
    downloadCsv('engineer-report', engineerRollup, [
      { key: 'engineerName', label: 'Engineer' },
      { key: 'email', label: 'Email' },
      { key: 'assigned', label: 'Assigned' },
      { key: 'closed', label: 'Closed' },
      { key: 'closureRate', label: 'Closure Rate %' },
      { key: 'breached', label: 'SLA Breaches' },
      { key: 'avgResolutionHrs', label: 'Avg Resolution (hrs)' },
      { key: 'visits', label: 'Visits' },
    ] as CsvColumn<any>[]);

  const exportVisits = () =>
    downloadCsv('visits-report', visits, [
      { key: 'visit_title', label: 'Title' },
      { key: 'visit_type', label: 'Type' },
      { key: 'status', label: 'Status' },
      { key: 'priority', label: 'Priority' },
      { key: 'visit_date', label: 'Date' },
      { key: 'engineer', label: 'Engineer', format: (r: any) => r.engineer?.full_name ?? '' },
      { key: 'client', label: 'Client', format: (r: any) => r.client?.business_name ?? '' },
      { key: 'location', label: 'Location' },
      { key: 'check_in_time', label: 'Check-in', format: (r: any) => fmtDate(r.check_in_time) },
      { key: 'check_out_time', label: 'Check-out', format: (r: any) => fmtDate(r.check_out_time) },
      {
        key: 'duration',
        label: 'Duration (hrs)',
        format: (r: any) => diffHours(r.check_in_time, r.check_out_time) ?? '',
      },
      { key: 'distance_km', label: 'Distance (km)' },
      {
        key: 'issue_resolved',
        label: 'Resolved',
        format: (r: any) => (r.issue_resolved ? 'Yes' : 'No'),
      },
    ] as CsvColumn<any>[]);

  const exportSla = () => {
    const breached = tickets.filter((t: any) => t.sla_breached || t.response_breached);
    downloadCsv('sla-breaches', breached, [
      { key: 'ticket_number', label: 'Ticket #' },
      { key: 'subject', label: 'Subject' },
      { key: 'priority', label: 'Priority' },
      { key: 'client', label: 'Client', format: (r: any) => r.client?.business_name ?? '' },
      {
        key: 'response_breached',
        label: 'Response Breach',
        format: (r: any) => (r.response_breached ? 'Yes' : 'No'),
      },
      {
        key: 'sla_breached',
        label: 'Resolution Breach',
        format: (r: any) => (r.sla_breached ? 'Yes' : 'No'),
      },
      { key: 'sla_deadline', label: 'Deadline', format: (r: any) => fmtDate(r.sla_deadline) },
      { key: 'created_at', label: 'Created', format: (r: any) => fmtDate(r.created_at) },
    ] as CsvColumn<any>[]);
  };

  const exportCsat = () =>
    downloadCsv('csat-feedback', feedback, [
      { key: 'csat_rating', label: 'CSAT (1-5)' },
      { key: 'nps_score', label: 'NPS (0-10)' },
      { key: 'comment', label: 'Comment' },
      { key: 'submitted_at', label: 'Submitted', format: (r: any) => fmtDate(r.submitted_at) },
    ] as CsvColumn<any>[]);

  const exportContracts = () =>
    downloadCsv('contracts-report', contracts, [
      { key: 'contract_number', label: 'Contract #' },
      { key: 'title', label: 'Title' },
      { key: 'client', label: 'Client', format: (r: any) => r.client?.business_name ?? '' },
      { key: 'status', label: 'Status' },
      { key: 'start_date', label: 'Start' },
      { key: 'end_date', label: 'End' },
      { key: 'contract_value', label: 'Value' },
      { key: 'billing_frequency', label: 'Billing' },
      { key: 'sla_response_hours', label: 'SLA Hrs' },
    ] as CsvColumn<any>[]);

  // ---------- UI ----------
  return (
    <ItsmPageShell
      title="Reports & Analytics Center"
      description="Operational, client, engineer, SLA, visit, asset, satisfaction and contract reporting"
      icon={<BarChart3 className="h-6 w-6 text-primary" />}
    >
      {/* Filters */}
      <Card className="p-3 mb-4">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
          <div>
            <label className="text-xs text-muted-foreground">From</label>
            <Input
              type="date"
              value={filters.from}
              onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">To</label>
            <Input
              type="date"
              value={filters.to}
              onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Status</label>
            <Select
              value={filters.status}
              onValueChange={(v) => setFilters((f) => ({ ...f, status: v }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="waiting_customer">Waiting Customer</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Priority</label>
            <Select
              value={filters.priority}
              onValueChange={(v) => setFilters((f) => ({ ...f, priority: v }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <label className="text-xs text-muted-foreground">Client</label>
            <Select
              value={filters.clientId}
              onValueChange={(v) => setFilters((f) => ({ ...f, clientId: v }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value="all">All clients</SelectItem>
                {clients.map((c: any) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.business_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-2">
          <Button size="sm" variant="ghost" onClick={() => setFilters(defaultFilters())}>
            Reset
          </Button>
        </div>
      </Card>

      <Tabs value={tab} onValueChange={setTab}>
        <ScrollArea className="w-full">
          <TabsList className="mb-3">
            <TabsTrigger value="overview">Executive</TabsTrigger>
            <TabsTrigger value="tickets">Tickets</TabsTrigger>
            <TabsTrigger value="clients">Clients</TabsTrigger>
            <TabsTrigger value="engineers">Engineers</TabsTrigger>
            <TabsTrigger value="sla">SLA</TabsTrigger>
            <TabsTrigger value="visits">Visits</TabsTrigger>
            <TabsTrigger value="csat">CSAT</TabsTrigger>
            <TabsTrigger value="contracts">Contracts</TabsTrigger>
            <TabsTrigger value="assets">Assets</TabsTrigger>
          </TabsList>
        </ScrollArea>

        {/* ============ EXECUTIVE ============ */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Kpi label="Total Tickets" value={ticketStats.total} icon={<FileText className="h-4 w-4 text-muted-foreground" />} />
            <Kpi label="SLA Compliance" value={`${ticketStats.slaCompliance}%`} tone={ticketStats.slaCompliance >= 90 ? 'success' : 'warn'} icon={<Shield className="h-4 w-4 text-muted-foreground" />} />
            <Kpi label="Avg Resolution" value={`${ticketStats.avgResolutionHrs}h`} icon={<Clock className="h-4 w-4 text-muted-foreground" />} />
            <Kpi label="Avg Response" value={`${ticketStats.avgResponseHrs}h`} icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />} />
            <Kpi label="Open Tickets" value={ticketStats.open} tone="warn" />
            <Kpi label="Escalated" value={ticketStats.escalated} tone={ticketStats.escalated ? 'danger' : 'default'} icon={<AlertTriangle className="h-4 w-4 text-muted-foreground" />} />
            <Kpi label="CSAT" value={csatStats.csatAvg ? `${csatStats.csatAvg}/5` : '—'} sub={`${csatStats.count} responses`} icon={<Star className="h-4 w-4 text-amber-500" />} />
            <Kpi label="NPS" value={csatStats.nps || '—'} sub={`${csatStats.promoters} promoters · ${csatStats.detractors} detractors`} />
            <Kpi label="Active Contracts" value={contractStats.active} sub={`${contractStats.expiring} expiring soon`} icon={<FileText className="h-4 w-4 text-muted-foreground" />} />
            <Kpi label="Field Visits" value={visitStats.total} sub={`${visitStats.completed} completed`} icon={<MapPin className="h-4 w-4 text-muted-foreground" />} />
            <Kpi label="Missed Visits" value={visitStats.missed} tone={visitStats.missed ? 'danger' : 'success'} />
            <Kpi label="Active Engineers" value={engineerRollup.length} icon={<Users className="h-4 w-4 text-muted-foreground" />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-4">
              <div className="font-semibold mb-2">Ticket Trend</div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyTrend}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="created" stroke={COLORS[0]} />
                    <Line type="monotone" dataKey="resolved" stroke={COLORS[3]} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-4">
              <div className="font-semibold mb-2">Priority Mix</div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byPriority}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill={COLORS[1]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* ============ TICKETS ============ */}
        <TabsContent value="tickets" className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">{tickets.length} tickets</div>
            <ExportButton onClick={exportTickets} disabled={!tickets.length} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="p-4">
              <div className="font-semibold mb-2">By Status</div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byStatus} dataKey="value" nameKey="name" outerRadius={80} label>
                      {byStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-4">
              <div className="font-semibold mb-2">By Priority</div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byPriority}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill={COLORS[2]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-4">
              <div className="font-semibold mb-2">By Source</div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={bySource} dataKey="value" nameKey="name" outerRadius={80} label>
                      {bySource.map((_, i) => <Cell key={i} fill={COLORS[(i + 2) % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
          <Card>
            <ScrollArea className="max-h-[480px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ticket</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Assignee</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>SLA</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tickets.slice(0, 200).map((t: any) => (
                    <TableRow
                      key={t.id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/itsm/support/tickets/${t.id}`)}
                    >
                      <TableCell className="font-mono text-xs">{t.ticket_number}</TableCell>
                      <TableCell className="max-w-[260px] truncate">{t.subject}</TableCell>
                      <TableCell>{t.client?.business_name ?? t.company?.name ?? '—'}</TableCell>
                      <TableCell>{t.assignee?.full_name ?? '—'}</TableCell>
                      <TableCell><Badge variant="outline">{t.status}</Badge></TableCell>
                      <TableCell><Badge variant={t.priority === 'critical' ? 'destructive' : 'secondary'}>{t.priority}</Badge></TableCell>
                      <TableCell>
                        {t.sla_breached ? <Badge variant="destructive">Breached</Badge> : <Badge variant="outline">On track</Badge>}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{fmtDate(t.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </Card>
        </TabsContent>

        {/* ============ CLIENTS ============ */}
        <TabsContent value="clients" className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">{clientRollup.length} clients with tickets</div>
            <ExportButton onClick={exportClients} disabled={!clientRollup.length} />
          </div>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Open</TableHead>
                  <TableHead className="text-right">Closed</TableHead>
                  <TableHead className="text-right">Breaches</TableHead>
                  <TableHead className="text-right">Escalations</TableHead>
                  <TableHead className="text-right">SLA %</TableHead>
                  <TableHead className="text-right">Avg Res (h)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientRollup.map((r) => (
                  <TableRow key={r.clientId}>
                    <TableCell className="font-medium flex items-center gap-2"><Building2 className="h-4 w-4 text-muted-foreground" />{r.clientName}</TableCell>
                    <TableCell className="text-right">{r.total}</TableCell>
                    <TableCell className="text-right">{r.open}</TableCell>
                    <TableCell className="text-right">{r.closed}</TableCell>
                    <TableCell className="text-right">{r.breached > 0 ? <Badge variant="destructive">{r.breached}</Badge> : 0}</TableCell>
                    <TableCell className="text-right">{r.escalated}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={r.complianceRate >= 90 ? 'default' : 'destructive'}>{r.complianceRate}%</Badge>
                    </TableCell>
                    <TableCell className="text-right">{r.avgResolutionHrs}</TableCell>
                  </TableRow>
                ))}
                {clientRollup.length === 0 && (
                  <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No data for filter range</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ============ ENGINEERS ============ */}
        <TabsContent value="engineers" className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">{engineerRollup.length} active engineers</div>
            <ExportButton onClick={exportEngineers} disabled={!engineerRollup.length} />
          </div>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Engineer</TableHead>
                  <TableHead className="text-right">Assigned</TableHead>
                  <TableHead className="text-right">Closed</TableHead>
                  <TableHead className="text-right">Closure %</TableHead>
                  <TableHead className="text-right">Breaches</TableHead>
                  <TableHead className="text-right">Avg Res (h)</TableHead>
                  <TableHead className="text-right">Visits</TableHead>
                  <TableHead className="text-right">Productivity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {engineerRollup.map((r) => {
                  // Productivity score: closure% (0-50), SLA strength (0-30), visit volume (0-20)
                  const slaStrength = r.assigned === 0 ? 100 : ((r.assigned - r.breached) / r.assigned) * 100;
                  const productivity = Math.round(
                    r.closureRate * 0.5 + slaStrength * 0.3 + Math.min(r.visits, 20) * 1
                  );
                  return (
                    <TableRow key={r.engineerId}>
                      <TableCell>
                        <div className="font-medium">{r.engineerName}</div>
                        <div className="text-xs text-muted-foreground">{r.email}</div>
                      </TableCell>
                      <TableCell className="text-right">{r.assigned}</TableCell>
                      <TableCell className="text-right">{r.closed}</TableCell>
                      <TableCell className="text-right">{r.closureRate}%</TableCell>
                      <TableCell className="text-right">{r.breached > 0 ? <Badge variant="destructive">{r.breached}</Badge> : 0}</TableCell>
                      <TableCell className="text-right">{r.avgResolutionHrs}</TableCell>
                      <TableCell className="text-right">{r.visits}</TableCell>
                      <TableCell className="text-right">
                        <Badge variant={productivity >= 75 ? 'default' : productivity >= 50 ? 'secondary' : 'destructive'}>{productivity}</Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {engineerRollup.length === 0 && (
                  <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No data</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ============ SLA ============ */}
        <TabsContent value="sla" className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">{ticketStats.breached} breaches of {ticketStats.total} tickets</div>
            <ExportButton onClick={exportSla} disabled={!ticketStats.breached} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Kpi label="SLA Compliance" value={`${ticketStats.slaCompliance}%`} tone={ticketStats.slaCompliance >= 90 ? 'success' : 'danger'} />
            <Kpi label="Total Breaches" value={ticketStats.breached} tone={ticketStats.breached ? 'danger' : 'success'} />
            <Kpi label="Avg Response" value={`${ticketStats.avgResponseHrs}h`} />
            <Kpi label="Avg Resolution" value={`${ticketStats.avgResolutionHrs}h`} />
          </div>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Response</TableHead>
                  <TableHead>Resolution</TableHead>
                  <TableHead>Deadline</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets
                  .filter((t: any) => t.sla_breached || t.response_breached)
                  .slice(0, 200)
                  .map((t: any) => (
                    <TableRow key={t.id} className="cursor-pointer" onClick={() => navigate(`/itsm/support/tickets/${t.id}`)}>
                      <TableCell className="font-mono text-xs">{t.ticket_number}</TableCell>
                      <TableCell className="max-w-[280px] truncate">{t.subject}</TableCell>
                      <TableCell>{t.client?.business_name ?? '—'}</TableCell>
                      <TableCell><Badge variant={t.priority === 'critical' ? 'destructive' : 'secondary'}>{t.priority}</Badge></TableCell>
                      <TableCell>{t.response_breached ? <Badge variant="destructive">Breached</Badge> : <CheckCircle2 className="h-4 w-4 text-emerald-500" />}</TableCell>
                      <TableCell>{t.sla_breached ? <Badge variant="destructive">Breached</Badge> : <CheckCircle2 className="h-4 w-4 text-emerald-500" />}</TableCell>
                      <TableCell className="text-xs">{fmtDate(t.sla_deadline)}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ============ VISITS ============ */}
        <TabsContent value="visits" className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">{visits.length} visits</div>
            <ExportButton onClick={exportVisits} disabled={!visits.length} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <Kpi label="Total" value={visitStats.total} />
            <Kpi label="Completed" value={visitStats.completed} tone="success" />
            <Kpi label="Scheduled" value={visitStats.scheduled} />
            <Kpi label="In Progress" value={visitStats.inProgress} />
            <Kpi label="Missed" value={visitStats.missed} tone={visitStats.missed ? 'danger' : 'success'} />
            <Kpi label="Avg Duration" value={`${visitStats.avgDuration}h`} sub={`${visitStats.totalKm} km tracked`} />
          </div>
          <Card>
            <ScrollArea className="max-h-[460px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Engineer</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Check-in</TableHead>
                    <TableHead>Check-out</TableHead>
                    <TableHead className="text-right">Duration</TableHead>
                    <TableHead className="text-right">Distance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visits.slice(0, 250).map((v: any) => (
                    <TableRow key={v.id}>
                      <TableCell className="text-xs">{v.visit_date}</TableCell>
                      <TableCell className="max-w-[220px] truncate">{v.visit_title ?? '—'}</TableCell>
                      <TableCell>{v.engineer?.full_name ?? '—'}</TableCell>
                      <TableCell>{v.client?.business_name ?? '—'}</TableCell>
                      <TableCell><Badge variant="outline">{v.status}</Badge></TableCell>
                      <TableCell className="text-xs">{fmtDate(v.check_in_time)}</TableCell>
                      <TableCell className="text-xs">{fmtDate(v.check_out_time)}</TableCell>
                      <TableCell className="text-right">{diffHours(v.check_in_time, v.check_out_time) ?? '—'}</TableCell>
                      <TableCell className="text-right">{v.distance_km ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </Card>
        </TabsContent>

        {/* ============ CSAT ============ */}
        <TabsContent value="csat" className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">{feedback.length} responses</div>
            <ExportButton onClick={exportCsat} disabled={!feedback.length} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Kpi label="CSAT (avg)" value={csatStats.csatAvg ? `${csatStats.csatAvg}/5` : '—'} tone={csatStats.csatAvg >= 4 ? 'success' : csatStats.csatAvg ? 'warn' : 'default'} />
            <Kpi label="Satisfied (≥4★)" value={`${csatStats.csatPct}%`} tone="success" />
            <Kpi label="NPS" value={csatStats.nps || '—'} tone={csatStats.nps >= 30 ? 'success' : csatStats.nps < 0 ? 'danger' : 'warn'} />
            <Kpi label="Responses" value={feedback.length} sub={`${csatStats.promoters} promoters · ${csatStats.detractors} detractors`} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-4">
              <div className="font-semibold mb-2">CSAT Distribution</div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={csatBuckets}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill={COLORS[2]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-4">
              <div className="font-semibold mb-2">Recent Comments</div>
              <ScrollArea className="h-56">
                <div className="space-y-2">
                  {feedback.filter((f: any) => f.comment).slice(0, 30).map((f: any) => (
                    <div key={f.id} className="text-sm border-l-2 pl-2 border-primary/30">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {f.csat_rating && <span>{'★'.repeat(f.csat_rating)}</span>}
                        <span>{fmtDate(f.submitted_at ?? f.created_at)}</span>
                      </div>
                      <div>{f.comment}</div>
                    </div>
                  ))}
                  {feedback.filter((f: any) => f.comment).length === 0 && (
                    <div className="text-sm text-muted-foreground">No comments in selected period.</div>
                  )}
                </div>
              </ScrollArea>
            </Card>
          </div>
        </TabsContent>

        {/* ============ CONTRACTS ============ */}
        <TabsContent value="contracts" className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">{contracts.length} contracts</div>
            <ExportButton onClick={exportContracts} disabled={!contracts.length} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Kpi label="Total" value={contractStats.total} />
            <Kpi label="Active" value={contractStats.active} tone="success" />
            <Kpi label="Expiring 30d" value={contractStats.expiring} tone={contractStats.expiring ? 'warn' : 'success'} />
            <Kpi label="Portfolio Value" value={`₹${contractStats.value.toLocaleString('en-IN')}`} />
          </div>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Start</TableHead>
                  <TableHead>End</TableHead>
                  <TableHead className="text-right">Value</TableHead>
                  <TableHead>Billing</TableHead>
                  <TableHead className="text-right">SLA Hrs</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contracts.map((c: any) => {
                  const days = Math.round((new Date(c.end_date).getTime() - Date.now()) / 86400000);
                  return (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono text-xs">{c.contract_number}</TableCell>
                      <TableCell className="max-w-[240px] truncate">{c.title}</TableCell>
                      <TableCell>{c.client?.business_name ?? '—'}</TableCell>
                      <TableCell>
                        <Badge variant={c.status === 'active' ? 'default' : 'outline'}>{c.status}</Badge>
                      </TableCell>
                      <TableCell className="text-xs">{c.start_date}</TableCell>
                      <TableCell className="text-xs">
                        {c.end_date}
                        {c.status === 'active' && days <= 30 && days >= 0 && (
                          <Badge variant="destructive" className="ml-1 text-[10px]">{days}d</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">{Number(c.contract_value ?? 0).toLocaleString('en-IN')}</TableCell>
                      <TableCell>{c.billing_frequency ?? '—'}</TableCell>
                      <TableCell className="text-right">{c.sla_response_hours ?? '—'}</TableCell>
                    </TableRow>
                  );
                })}
                {contracts.length === 0 && (
                  <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">No contracts</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* ============ ASSETS (link out) ============ */}
        <TabsContent value="assets" className="space-y-4">
          <Card className="p-6 text-center space-y-3">
            <Package className="h-10 w-10 mx-auto text-muted-foreground" />
            <div className="font-semibold">Asset Reports</div>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Asset-wise tickets, health, warranty/AMC status and utilization are available on the dedicated Asset Reports page.
            </p>
            <Button variant="outline" onClick={() => navigate('/itsm/analytics/assets')}>Open Asset Reports</Button>
          </Card>
        </TabsContent>
      </Tabs>
    </ItsmPageShell>
  );
};

export default ReportsHub;
