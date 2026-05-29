import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, FileText, Wallet, Receipt, Building2, ShieldCheck, Download } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import StatusChip from '@/components/finance/ui/StatusChip';
import { fmtINR } from '@/lib/finance/format';
import { format, parseISO } from 'date-fns';

export default function CustomerPortal() {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke('customer-portal-fetch', { body: { token } });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        setData(data);
      } catch (e: any) {
        setError(e.message || 'Failed to load portal');
      } finally { setLoading(false); }
    })();
  }, [token]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background p-6">
      <FinanceCard className="p-8 max-w-md text-center">
        <div className="h-12 w-12 rounded-full bg-destructive/10 text-destructive mx-auto flex items-center justify-center mb-4">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-semibold mb-1">Access Issue</h2>
        <p className="text-sm text-muted-foreground">{error}</p>
      </FinanceCard>
    </div>
  );

  const { customer, invoices = [], payments = [], totals = {} } = data || {};

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      {/* Glass header */}
      <header className="sticky top-0 z-20 bg-[hsl(var(--finance-glass))] backdrop-blur-xl border-b border-[hsl(var(--finance-glass-border))]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Customer Portal</p>
              <h1 className="text-sm font-semibold">{customer?.name || customer?.email}</h1>
            </div>
          </div>
          <Badge variant="outline" className="gap-1.5 border-[hsl(var(--finance-collected))] text-[hsl(var(--finance-collected))]">
            <ShieldCheck className="h-3 w-3" /> Secure Session
          </Badge>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-6 space-y-6">
        {/* Welcome */}
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Welcome back{customer?.name ? `, ${customer.name.split(' ')[0]}` : ''}</h2>
          <p className="text-sm text-muted-foreground mt-1">Here is your latest invoicing and payment activity.</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FinanceCard className="p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 h-24 w-24 rounded-full -mr-8 -mt-8 opacity-10" style={{ background: 'var(--gradient-finance-revenue)' }} />
            <div className="relative">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--gradient-finance-revenue)' }}>
                  <Receipt className="h-4 w-4 text-white" />
                </div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Total Billed</p>
              </div>
              <p className="text-3xl font-bold tabular-nums">{fmtINR(totals.billed || 0)}</p>
            </div>
          </FinanceCard>

          <FinanceCard className="p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 h-24 w-24 rounded-full -mr-8 -mt-8 opacity-10" style={{ background: 'var(--gradient-finance-collected)' }} />
            <div className="relative">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--gradient-finance-collected)' }}>
                  <Wallet className="h-4 w-4 text-white" />
                </div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Total Paid</p>
              </div>
              <p className="text-3xl font-bold tabular-nums text-[hsl(var(--finance-collected))]">{fmtINR(totals.paid || 0)}</p>
            </div>
          </FinanceCard>

          <FinanceCard className="p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 h-24 w-24 rounded-full -mr-8 -mt-8 opacity-10" style={{ background: 'var(--gradient-finance-overdue)' }} />
            <div className="relative">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--gradient-finance-overdue)' }}>
                  <FileText className="h-4 w-4 text-white" />
                </div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Outstanding</p>
              </div>
              <p className="text-3xl font-bold tabular-nums text-[hsl(var(--finance-overdue))]">{fmtINR(totals.outstanding || 0)}</p>
            </div>
          </FinanceCard>
        </div>

        {/* Invoices */}
        <FinanceCard className="overflow-hidden">
          <div className="px-5 py-4 border-b border-border/60 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Invoices</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{invoices.length} record{invoices.length !== 1 ? 's' : ''}</p>
            </div>
          </div>
          {invoices.length === 0 ? (
            <div className="p-12 text-center">
              <div className="h-12 w-12 rounded-full bg-muted mx-auto flex items-center justify-center mb-3">
                <Receipt className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">No invoices yet</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              <div className="grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr_120px_60px] gap-3 px-5 py-2.5 bg-muted/30 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                <div>Invoice</div><div>Date</div><div>Due</div><div className="text-right">Amount</div><div className="text-right">Paid</div><div>Status</div><div></div>
              </div>
              {invoices.map((i: any) => (
                <div key={i.id} className="grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr_120px_60px] gap-3 px-5 py-3 items-center hover:bg-muted/20 text-sm">
                  <div className="font-mono font-medium">{i.invoice_number}</div>
                  <div className="text-muted-foreground">{i.invoice_date ? format(parseISO(i.invoice_date), 'dd MMM yyyy') : '—'}</div>
                  <div className="text-muted-foreground">{i.due_date ? format(parseISO(i.due_date), 'dd MMM yyyy') : '—'}</div>
                  <div className="text-right tabular-nums font-medium">{fmtINR(Number(i.total_amount))}</div>
                  <div className="text-right tabular-nums text-[hsl(var(--finance-collected))]">{fmtINR(Number(i.amount_paid))}</div>
                  <div><StatusChip status={i.status} /></div>
                  <div className="text-right">
                    <Button variant="ghost" size="icon" className="h-7 w-7"><Download className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </FinanceCard>

        {/* Payments */}
        <FinanceCard className="overflow-hidden">
          <div className="px-5 py-4 border-b border-border/60">
            <h3 className="text-sm font-semibold">Payment History</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{payments.length} payment{payments.length !== 1 ? 's' : ''} received</p>
          </div>
          {payments.length === 0 ? (
            <div className="p-12 text-center">
              <div className="h-12 w-12 rounded-full bg-muted mx-auto flex items-center justify-center mb-3">
                <Wallet className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">No payments yet</p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              <div className="grid grid-cols-[1fr_1fr_1.5fr_1fr] gap-3 px-5 py-2.5 bg-muted/30 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                <div>Date</div><div>Method</div><div>Reference</div><div className="text-right">Amount</div>
              </div>
              {payments.map((p: any) => (
                <div key={p.id} className="grid grid-cols-[1fr_1fr_1.5fr_1fr] gap-3 px-5 py-3 items-center hover:bg-muted/20 text-sm">
                  <div className="text-muted-foreground">{p.payment_date ? format(parseISO(p.payment_date), 'dd MMM yyyy') : '—'}</div>
                  <div className="capitalize">{(p.payment_method || p.method || '').replace('_', ' ')}</div>
                  <div className="font-mono text-xs text-muted-foreground">{p.reference_number || '—'}</div>
                  <div className="text-right tabular-nums font-semibold text-[hsl(var(--finance-collected))]">{fmtINR(Number(p.amount))}</div>
                </div>
              ))}
            </div>
          )}
        </FinanceCard>

        <p className="text-center text-xs text-muted-foreground py-4">
          Secured customer portal · End-to-end encrypted session
        </p>
      </main>
    </div>
  );
}
