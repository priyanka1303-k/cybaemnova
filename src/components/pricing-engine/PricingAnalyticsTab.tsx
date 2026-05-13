import React, { useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { useCostSheets } from '@/hooks/useCostSheets';

const formatCurrency = (n: number, c = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: c, maximumFractionDigits: 0 }).format(n || 0);

const PricingAnalyticsTab: React.FC = () => {
  const { data: sheets = [] } = useCostSheets();

  const stats = useMemo(() => {
    const total = sheets.length;
    const approved = sheets.filter(s => s.status === 'approved' || s.status === 'converted').length;
    const converted = sheets.filter(s => s.status === 'converted').length;
    const pending = sheets.filter(s => s.status === 'pending_approval').length;
    const estRevenue = sheets
      .filter(s => s.status === 'approved' || s.status === 'converted')
      .reduce((sum, s) => sum + Number(s.final_price || 0), 0);
    const expectedMargin = sheets.length
      ? sheets.reduce((sum, s) => sum + Number(s.margin_percent || 0), 0) / sheets.length
      : 0;
    const conversionRatio = total ? (converted / total) * 100 : 0;
    const approvalRate = total ? (approved / total) * 100 : 0;

    // last 6 months trend (avg final price by month)
    const byMonth: Record<string, { count: number; total: number }> = {};
    sheets.forEach(s => {
      const d = new Date(s.created_at);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      byMonth[k] ||= { count: 0, total: 0 };
      byMonth[k].count++;
      byMonth[k].total += Number(s.final_price || 0);
    });
    const trend = Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([k, v]) => ({ month: k, avg: v.count ? v.total / v.count : 0, count: v.count }));

    return { total, approved, converted, pending, estRevenue, expectedMargin, conversionRatio, approvalRate, trend };
  }, [sheets]);

  const maxAvg = Math.max(1, ...stats.trend.map(t => t.avg));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="text-xs text-muted-foreground">Estimated Revenue</div>
          <div className="text-2xl font-bold tabular-nums">{formatCurrency(stats.estRevenue)}</div>
          <div className="text-[10px] text-muted-foreground mt-1">Approved + Converted sheets</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted-foreground">Expected Margin</div>
          <div className="text-2xl font-bold tabular-nums">{stats.expectedMargin.toFixed(1)}%</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted-foreground">Conversion Ratio</div>
          <div className="text-2xl font-bold tabular-nums">{stats.conversionRatio.toFixed(1)}%</div>
          <div className="text-[10px] text-muted-foreground mt-1">{stats.converted} / {stats.total}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted-foreground">Approval Rate</div>
          <div className="text-2xl font-bold tabular-nums">{stats.approvalRate.toFixed(1)}%</div>
          <div className="text-[10px] text-muted-foreground mt-1">{stats.pending} pending</div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="text-sm font-medium mb-3">Pricing Trend (avg final price · last 6 months)</div>
        {stats.trend.length === 0 ? (
          <div className="text-sm text-muted-foreground py-6 text-center">Not enough data yet.</div>
        ) : (
          <div className="flex items-end gap-3 h-40">
            {stats.trend.map(t => (
              <div key={t.month} className="flex-1 flex flex-col items-center gap-1">
                <div className="text-[10px] tabular-nums">{formatCurrency(t.avg)}</div>
                <div
                  className="w-full bg-primary/70 rounded-t"
                  style={{ height: `${(t.avg / maxAvg) * 100}%` }}
                />
                <div className="text-[10px] text-muted-foreground">{t.month}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default PricingAnalyticsTab;
