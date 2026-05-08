import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useGstInvoices } from '@/hooks/useGstInvoices';
import { useSalesOrders } from '@/hooks/useSalesOrders';
import { Wallet, Clock, AlertTriangle, Repeat, ArrowRight, FileText, Receipt } from 'lucide-react';
import { format, startOfMonth, subMonths, isAfter } from 'date-fns';
import { Link } from 'react-router-dom';
import KPIWidget from '@/components/finance/ui/KPIWidget';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import RevenueChart from '@/components/finance/ui/RevenueChart';
import AIInsightCard from '@/components/finance/ui/AIInsightCard';
import StatusChip from '@/components/finance/ui/StatusChip';
import PaymentTimeline from '@/components/finance/ui/PaymentTimeline';
import { fmtINR } from '@/lib/finance/format';
import { Button } from '@/components/ui/button';

const fade = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 } };

export default function FinanceDashboard() {
  const { data: invoices = [] } = useGstInvoices();
  const { data: orders = [] } = useSalesOrders();

  const monthStart = startOfMonth(new Date());
  const lastMonthStart = startOfMonth(subMonths(new Date(), 1));

  const collectedMTD = invoices
    .filter(i => i.status === 'paid' && new Date(i.invoice_date) >= monthStart)
    .reduce((s, i) => s + Number(i.total_amount || 0), 0);

  const collectedLastMonth = invoices
    .filter(i => i.status === 'paid' && new Date(i.invoice_date) >= lastMonthStart && new Date(i.invoice_date) < monthStart)
    .reduce((s, i) => s + Number(i.total_amount || 0), 0);

  const pending = invoices
    .filter(i => ['sent', 'partial', 'overdue'].includes(i.status))
    .reduce((s, i) => s + Number(i.amount_due || 0), 0);

  const overdueList = invoices.filter(i =>
    i.status === 'overdue' || (i.due_date && new Date(i.due_date) < new Date() && Number(i.amount_due) > 0)
  );
  const overdueAmt = overdueList.reduce((s, i) => s + Number(i.amount_due || 0), 0);

  const activeSO = orders.filter(o => ['approved', 'processing'].includes(o.status)).length;

  const collectedDelta = collectedLastMonth > 0
    ? ((collectedMTD - collectedLastMonth) / collectedLastMonth) * 100
    : collectedMTD > 0 ? 100 : 0;

  // 12-month series
  const series = useMemo(() => {
    const map: Record<string, { revenue: number; collected: number }> = {};
    for (let i = 11; i >= 0; i--) {
      const d = subMonths(new Date(), i);
      map[format(d, 'MMM')] = { revenue: 0, collected: 0 };
    }
    invoices.forEach(inv => {
      const d = new Date(inv.invoice_date);
      if (!isAfter(d, subMonths(new Date(), 12))) return;
      const k = format(d, 'MMM');
      if (!map[k]) return;
      map[k].revenue += Number(inv.total_amount || 0);
      if (inv.status === 'paid') map[k].collected += Number(inv.total_amount || 0);
    });
    return Object.entries(map).map(([label, v]) => ({ label, ...v }));
  }, [invoices]);

  const sparkRevenue = series.map(s => s.revenue);
  const sparkCollected = series.map(s => s.collected);
  const sparkPending = series.map(s => Math.max(0, s.revenue - s.collected));

  // Top customers MTD
  const customerTotals: Record<string, number> = {};
  invoices
    .filter(i => new Date(i.invoice_date) >= monthStart)
    .forEach(i => { customerTotals[i.business_name] = (customerTotals[i.business_name] || 0) + Number(i.total_amount || 0); });
  const topCustomers = Object.entries(customerTotals).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Activity stream from invoices
  const activity = invoices.slice(0, 8).map(i => ({
    id: i.id,
    title: `Invoice ${i.invoice_number} — ${fmtINR(i.total_amount)}`,
    description: <>{i.business_name} · <StatusChip status={i.status} /></>,
    timestamp: i.invoice_date ? format(new Date(i.invoice_date), 'dd MMM, HH:mm') : '',
    tone: (i.status === 'paid' ? 'success' : i.status === 'overdue' ? 'destructive' : i.status === 'partial' ? 'warning' : 'primary') as any,
  }));

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPIWidget
          label="Collected MTD"
          value={collectedMTD}
          format={(n) => fmtINR(n)}
          delta={collectedDelta}
          subtitle="vs last month"
          icon={Wallet}
          accent="collected"
          sparkline={sparkCollected}
        />
        <KPIWidget
          label="Pending Collections"
          value={pending}
          format={(n) => fmtINR(n)}
          subtitle={`${invoices.filter(i => ['sent', 'partial'].includes(i.status)).length} open invoices`}
          icon={Clock}
          accent="pending"
          sparkline={sparkPending}
        />
        <KPIWidget
          label="Overdue"
          value={overdueAmt}
          format={(n) => fmtINR(n)}
          subtitle={`${overdueList.length} invoice${overdueList.length === 1 ? '' : 's'}`}
          icon={AlertTriangle}
          accent="overdue"
          sparkline={sparkPending.map(v => v * 0.4)}
        />
        <KPIWidget
          label="Active Sales Orders"
          value={activeSO}
          format={(n) => n.toString()}
          subtitle={`${orders.length} total this period`}
          icon={Repeat}
          accent="revenue"
          sparkline={sparkRevenue}
        />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Revenue trend — wide */}
        <motion.div {...fade} transition={{ duration: 0.3 }} className="xl:col-span-2">
          <FinanceCard className="p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-base font-semibold">Revenue & Collections</h3>
                <p className="text-xs text-muted-foreground">Last 12 months · INR</p>
              </div>
              <Link to="/finance/reports" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                View reports <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <RevenueChart
              data={series}
              series={[
                { key: 'revenue', label: 'Invoiced', color: 'hsl(var(--finance-revenue))' },
                { key: 'collected', label: 'Collected', color: 'hsl(var(--finance-collected))' },
              ]}
              height={280}
            />
          </FinanceCard>
        </motion.div>

        {/* AI Insights stack */}
        <motion.div {...fade} transition={{ duration: 0.3, delay: 0.05 }} className="space-y-3">
          <AIInsightCard
            title="Cash flow looks healthy"
            description={<>You collected <strong>{fmtINR(collectedMTD)}</strong> this month{collectedDelta >= 0 ? `, ${collectedDelta.toFixed(1)}% above` : `, ${Math.abs(collectedDelta).toFixed(1)}% below`} last month.</>}
            tone={collectedDelta >= 0 ? 'success' : 'warning'}
          />
          {overdueList.length > 0 && (
            <AIInsightCard
              title={`${overdueList.length} overdue invoice${overdueList.length === 1 ? '' : 's'} — ${fmtINR(overdueAmt)}`}
              description="Send a polite reminder to recover faster. Top overdue accounts are flagged in the invoices list."
              actionLabel="Open overdue list"
              tone="destructive"
            />
          )}
          <AIInsightCard
            title="Try the new AI assistant"
            description="Get follow-up suggestions, revenue forecasts, and risk alerts in one click."
            actionLabel="Open assistant"
            tone="ai"
          />
        </motion.div>
      </div>

      {/* Secondary grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent activity */}
        <motion.div {...fade} transition={{ duration: 0.3, delay: 0.1 }} className="lg:col-span-2">
          <FinanceCard className="p-5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold">Recent Activity</h3>
                <p className="text-xs text-muted-foreground">Latest invoice events</p>
              </div>
              <Button asChild variant="ghost" size="sm" className="h-8 text-xs">
                <Link to="/finance/invoices">All invoices <ArrowRight className="h-3 w-3 ml-1" /></Link>
              </Button>
            </div>
            {activity.length ? (
              <PaymentTimeline events={activity} />
            ) : (
              <div className="text-center py-8 text-sm text-muted-foreground">
                <Receipt className="h-8 w-8 mx-auto mb-2 opacity-50" />
                No invoices yet. Create your first invoice to get started.
              </div>
            )}
          </FinanceCard>
        </motion.div>

        {/* Top customers */}
        <motion.div {...fade} transition={{ duration: 0.3, delay: 0.15 }}>
          <FinanceCard className="p-5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold">Top Customers</h3>
                <p className="text-xs text-muted-foreground">By revenue this month</p>
              </div>
            </div>
            {topCustomers.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No revenue this month yet.</p>
            )}
            <div className="space-y-3">
              {topCustomers.map(([name, amount], i) => {
                const max = topCustomers[0][1];
                const pct = max > 0 ? (amount / max) * 100 : 0;
                return (
                  <div key={name}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="font-medium truncate flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-primary/10 text-[10px] font-bold text-primary">
                          {i + 1}
                        </span>
                        {name}
                      </span>
                      <span className="font-semibold tabular-nums shrink-0 ml-2">{fmtINR(amount, { compact: true })}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, background: 'var(--gradient-finance-revenue)' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </FinanceCard>
        </motion.div>
      </div>

      {/* Quick actions */}
      <motion.div {...fade} transition={{ duration: 0.3, delay: 0.2 }}>
        <FinanceCard variant="glass" className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Quick actions</h3>
              <p className="text-xs text-muted-foreground">Jump into the most common finance tasks.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline" className="gap-1.5">
                <Link to="/finance/quotations/new"><FileText className="h-3.5 w-3.5" /> New Quote</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="gap-1.5">
                <Link to="/finance/sales-orders/new"><Repeat className="h-3.5 w-3.5" /> New Sales Order</Link>
              </Button>
              <Button asChild size="sm" className="gap-1.5">
                <Link to="/finance/invoices/new"><Receipt className="h-3.5 w-3.5" /> New Invoice</Link>
              </Button>
              <Button asChild size="sm" variant="secondary" className="gap-1.5">
                <Link to="/finance/payments"><Wallet className="h-3.5 w-3.5" /> Record Payment</Link>
              </Button>
            </div>
          </div>
        </FinanceCard>
      </motion.div>
    </div>
  );
}
