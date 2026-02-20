import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth, subMonths, format } from 'date-fns';

// ─── helpers ──────────────────────────────────────────────────────────────────
const fmtL = (n: number) =>
  n >= 10000000
    ? `₹${(n / 10000000).toFixed(1)}Cr`
    : n >= 100000
    ? `₹${(n / 100000).toFixed(1)}L`
    : `₹${n.toLocaleString()}`;

// ─── fetch ALL report stats in one hook ───────────────────────────────────────
export function useReportData(filters: Record<string, string>) {
  const dateRange = filters.dateRange || '30d';

  // ── leads ──
  const { data: leadsData, isLoading: leadsLoading } = useQuery({
    queryKey: ['report-leads', filters],
    queryFn: async () => {
      let q = supabase
        .from('leads')
        .select('id, call_status, lead_source, expected_amount, created_at, sales_executive_id, status_reason, lead_priority')
        .is('deleted_at', null);

      const cutoff = getCutoff(dateRange);
      if (cutoff) q = q.gte('created_at', cutoff);

      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  // ── closures (deals) ──
  const { data: closuresData, isLoading: closuresLoading } = useQuery({
    queryKey: ['report-closures', filters],
    queryFn: async () => {
      let q = supabase
        .from('closures')
        .select('id, amount, payment_status, created_at, sales_executive_id, selected_services, currency, deal_probability')
        .is('deleted_at', null);

      const cutoff = getCutoff(dateRange);
      if (cutoff) q = q.gte('created_at', cutoff);

      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  // ── clients ──
  const { data: clientsData, isLoading: clientsLoading } = useQuery({
    queryKey: ['report-clients', filters],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select('id, created_at, industry_id, city')
        .is('deleted_at', null);
      if (error) throw error;
      return data ?? [];
    },
  });

  // ── profiles (sales reps) ──
  const { data: profilesData } = useQuery({
    queryKey: ['report-profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, display_name, employee_title')
        .eq('is_active', true)
        .is('deleted_at', null);
      if (error) throw error;
      return data ?? [];
    },
  });

  // ── derived stats ──────────────────────────────────────────────────────────
  const leads = leadsData ?? [];
  const closures = closuresData ?? [];
  const clients = clientsData ?? [];
  const profiles = profilesData ?? [];

  const totalLeads = leads.length;
  const closedLeads = leads.filter((l) => l.call_status === 'closed').length;
  const lostLeads = leads.filter((l) => l.call_status === 'lost').length;
  const hotLeads = leads.filter((l) => l.lead_priority === 'hot').length;
  const conversionRate = totalLeads > 0 ? Math.round((closedLeads / totalLeads) * 100) : 0;

  const totalDealsValue = closures.reduce((s, c) => s + (c.amount ?? 0), 0);
  const paidDeals = closures.filter((c) => c.payment_status === 'received');
  const receivedRevenue = paidDeals.reduce((s, c) => s + (c.amount ?? 0), 0);
  const avgDealSize = closures.length > 0 ? Math.round(totalDealsValue / closures.length) : 0;

  // ── leads by status for pie ──
  const statusCounts: Record<string, number> = {};
  leads.forEach((l) => {
    const s = l.call_status ?? 'unknown';
    statusCounts[s] = (statusCounts[s] ?? 0) + 1;
  });
  const leadsByStatus = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  // ── leads by source ──
  const sourceCounts: Record<string, { count: number; closed: number }> = {};
  leads.forEach((l) => {
    const src = l.lead_source ?? 'unknown';
    if (!sourceCounts[src]) sourceCounts[src] = { count: 0, closed: 0 };
    sourceCounts[src].count++;
    if (l.call_status === 'closed') sourceCounts[src].closed++;
  });
  const leadsBySource = Object.entries(sourceCounts)
    .map(([source, v]) => ({
      source,
      count: v.count,
      conversion: v.count > 0 ? Math.round((v.closed / v.count) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // ── monthly trend (last 6 months) ──
  const monthlyTrend = getLast6Months().map(({ label, start, end }) => {
    const monthLeads = leads.filter((l) => {
      const d = new Date(l.created_at);
      return d >= start && d < end;
    });
    const monthClosures = closures.filter((c) => {
      const d = new Date(c.created_at);
      return d >= start && d < end;
    });
    const revenue = monthClosures.reduce((s, c) => s + (c.amount ?? 0), 0);
    return {
      month: label,
      leads: monthLeads.length,
      closures: monthClosures.length,
      revenue,
      target: revenue * 1.1, // illustrative target
    };
  });

  // ── top sales reps by closed leads ──
  const repMap: Record<string, { name: string; leads: number; closed: number }> = {};
  leads.forEach((l) => {
    const id = l.sales_executive_id;
    if (!id) return;
    if (!repMap[id]) {
      const p = profiles.find((p) => p.id === id);
      repMap[id] = { name: p?.full_name ?? p?.display_name ?? 'Unknown', leads: 0, closed: 0 };
    }
    repMap[id].leads++;
    if (l.call_status === 'closed') repMap[id].closed++;
  });
  const topReps = Object.values(repMap)
    .map((r) => ({
      ...r,
      rate: r.leads > 0 ? Math.round((r.closed / r.leads) * 100) : 0,
      revenue: closures
        .filter((c) => {
          const id = Object.keys(repMap).find((k) => repMap[k] === r);
          return c.sales_executive_id === id;
        })
        .reduce((s, c) => s + (c.amount ?? 0), 0),
    }))
    .sort((a, b) => b.closed - a.closed)
    .slice(0, 5);

  // ── lost reason analysis ──
  const lostReasonMap: Record<string, number> = {};
  leads
    .filter((l) => l.call_status === 'lost')
    .forEach((l) => {
      const r = l.status_reason ?? 'Other';
      lostReasonMap[r] = (lostReasonMap[r] ?? 0) + 1;
    });
  const totalLost = lostLeads || 1;
  const lostReasons = Object.entries(lostReasonMap)
    .map(([reason, count]) => ({ reason, count, pct: Math.round((count / totalLost) * 100) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  if (lostReasons.length === 0 && lostLeads > 0) {
    lostReasons.push({ reason: 'Unspecified', count: lostLeads, pct: 100 });
  }

  // ── win/loss pie ──
  const winLossData = [
    { name: 'Won', value: closedLeads, color: 'hsl(var(--success))' },
    { name: 'Lost', value: lostLeads, color: 'hsl(var(--destructive))' },
  ];

  // ── pipeline by payment status ──
  const paymentStatusMap: Record<string, number> = {};
  closures.forEach((c) => {
    const s = c.payment_status ?? 'unknown';
    paymentStatusMap[s] = (paymentStatusMap[s] ?? 0) + 1;
  });

  return {
    isLoading: leadsLoading || closuresLoading || clientsLoading,
    // raw
    leads,
    closures,
    clients,
    profiles,
    // stats
    totalLeads,
    closedLeads,
    lostLeads,
    hotLeads,
    conversionRate,
    totalDealsValue,
    receivedRevenue,
    avgDealSize,
    // charts
    leadsByStatus,
    leadsBySource,
    monthlyTrend,
    topReps,
    lostReasons,
    winLossData,
    paymentStatusMap,
    // formatted helpers
    fmtL,
  };
}

// ─── util ──────────────────────────────────────────────────────────────────────
function getCutoff(dateRange: string): string | null {
  const now = new Date();
  if (dateRange === '7d') return new Date(now.getTime() - 7 * 86400000).toISOString();
  if (dateRange === '30d') return new Date(now.getTime() - 30 * 86400000).toISOString();
  if (dateRange === '90d') return new Date(now.getTime() - 90 * 86400000).toISOString();
  if (dateRange === '6m') return subMonths(now, 6).toISOString();
  if (dateRange === '1y') return subMonths(now, 12).toISOString();
  return null;
}

function getLast6Months() {
  const result = [];
  for (let i = 5; i >= 0; i--) {
    const start = startOfMonth(subMonths(new Date(), i));
    const end = startOfMonth(subMonths(new Date(), i - 1));
    result.push({ label: format(start, 'MMM'), start, end });
  }
  return result;
}
