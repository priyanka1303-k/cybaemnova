import React, { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save, RefreshCw, AlertCircle } from 'lucide-react';
import { useAgreementFinancials } from '@/hooks/useAgreementFinancials';
import {
  generateSchedule,
  PAYMENT_TYPE_LABELS,
  INVOICE_GENERATION_LABELS,
  sumRows,
  type PaymentType,
  type InvoiceGeneration,
} from '@/lib/agreements/paymentSchedule';
import { useToast } from '@/hooks/use-toast';

interface Props {
  agreementId: string;
  defaultTotalAmount?: number | null;
  defaultStartDate?: string | null;
  defaultEndDate?: string | null;
}

export const FinancialDetailsPanel: React.FC<Props> = ({
  agreementId,
  defaultTotalAmount,
  defaultStartDate,
  defaultEndDate,
}) => {
  const { payment, schedule, upsertPayment, replaceSchedule } = useAgreementFinancials(agreementId);
  const { toast } = useToast();

  const [paymentType, setPaymentType] = useState<PaymentType>('one_time');
  const [invoiceGen, setInvoiceGen] = useState<InvoiceGeneration>('on_start_date');
  const [totalAmount, setTotalAmount] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [invoiceDay, setInvoiceDay] = useState<string>('');
  const [gracePeriod, setGracePeriod] = useState<string>('0');
  const [lateFee, setLateFee] = useState<string>('');
  const [customCount, setCustomCount] = useState<string>('1');
  const [autoInvoice, setAutoInvoice] = useState(false);
  const [notifyDays, setNotifyDays] = useState<string>('3');
  const [notes, setNotes] = useState<string>('');

  // Hydrate from server
  useEffect(() => {
    if (payment) {
      setPaymentType(payment.payment_type);
      setInvoiceGen(payment.invoice_generation);
      setTotalAmount(String(payment.total_amount ?? ''));
      setStartDate(payment.start_date ?? '');
      setEndDate(payment.end_date ?? '');
      setInvoiceDay(payment.invoice_day ? String(payment.invoice_day) : '');
      setGracePeriod(String(payment.grace_period_days ?? 0));
      setLateFee(payment.late_fee_percent ? String(payment.late_fee_percent) : '');
      setAutoInvoice(payment.auto_generate_invoices);
      setNotifyDays(String(payment.notify_before_days ?? 3));
      setNotes(payment.notes ?? '');
    } else {
      // Pre-fill from agreement defaults
      if (defaultTotalAmount && !totalAmount) setTotalAmount(String(defaultTotalAmount));
      if (defaultStartDate && !startDate) setStartDate(defaultStartDate);
      if (defaultEndDate && !endDate) setEndDate(defaultEndDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payment, defaultTotalAmount, defaultStartDate, defaultEndDate]);

  const total = Number(totalAmount) || 0;
  const scheduledTotal = sumRows(schedule);
  const mismatch = schedule.length > 0 && Math.abs(total - scheduledTotal) > 0.01;

  const handleSavePayment = async () => {
    if (!total || total <= 0) {
      toast({ title: 'Total amount required', variant: 'destructive' });
      return;
    }
    await upsertPayment.mutateAsync({
      payment_type: paymentType,
      total_amount: total,
      start_date: startDate || null,
      end_date: endDate || null,
      invoice_generation: invoiceGen,
      invoice_day: invoiceDay ? Number(invoiceDay) : null,
      grace_period_days: Number(gracePeriod) || 0,
      late_fee_percent: lateFee ? Number(lateFee) : null,
      auto_generate_invoices: autoInvoice,
      notify_before_days: Number(notifyDays) || 3,
      notes: notes || null,
    });
  };

  const handleGenerateSchedule = async () => {
    if (!total || total <= 0) {
      toast({ title: 'Set total amount first', variant: 'destructive' });
      return;
    }
    await handleSavePayment();
    const rows = generateSchedule({
      paymentType,
      totalAmount: total,
      startDate: startDate || null,
      endDate: endDate || null,
      invoiceDay: invoiceDay ? Number(invoiceDay) : null,
      customInstallments: paymentType === 'custom' ? Number(customCount) || 1 : undefined,
    });
    await replaceSchedule.mutateAsync(rows);
  };

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Financial Details</h3>
      </div>

      <div className="space-y-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Payment Terms</Label>
        <Select value={paymentType} onValueChange={(v) => setPaymentType(v as PaymentType)}>
          <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(PAYMENT_TYPE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Invoice Generation</Label>
        <Select value={invoiceGen} onValueChange={(v) => setInvoiceGen(v as InvoiceGeneration)}>
          <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(INVOICE_GENERATION_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Total Amount (₹) *</Label>
        <Input type="number" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} className="h-9 text-sm mt-1" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Start</Label>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 text-xs mt-1" />
        </div>
        <div>
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">End</Label>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 text-xs mt-1" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Invoice Day (1-31)</Label>
          <Input type="number" min={1} max={31} value={invoiceDay} onChange={(e) => setInvoiceDay(e.target.value)} className="h-9 text-xs mt-1" placeholder="e.g. 1" />
        </div>
        <div>
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Grace (days)</Label>
          <Input type="number" min={0} value={gracePeriod} onChange={(e) => setGracePeriod(e.target.value)} className="h-9 text-xs mt-1" />
        </div>
      </div>

      {paymentType === 'custom' && (
        <div>
          <Label className="text-[11px] uppercase tracking-wide text-muted-foreground"># of Installments</Label>
          <Input type="number" min={1} value={customCount} onChange={(e) => setCustomCount(e.target.value)} className="h-9 text-xs mt-1" />
        </div>
      )}

      <div>
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Late Fee % (optional)</Label>
        <Input type="number" step="0.01" value={lateFee} onChange={(e) => setLateFee(e.target.value)} className="h-9 text-xs mt-1" />
      </div>

      <div className="flex items-center justify-between gap-2 py-1">
        <div className="flex-1">
          <Label className="text-xs">Auto-generate invoices</Label>
          <p className="text-[10px] text-muted-foreground">Create invoice on each due date</p>
        </div>
        <Switch checked={autoInvoice} onCheckedChange={setAutoInvoice} />
      </div>

      <div>
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Notify Before (days)</Label>
        <Input type="number" min={0} value={notifyDays} onChange={(e) => setNotifyDays(e.target.value)} className="h-9 text-xs mt-1" />
      </div>

      <div>
        <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">Notes</Label>
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="text-xs mt-1" />
      </div>

      {mismatch && (
        <div className="flex items-start gap-2 p-2 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11px]">
          <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>Schedule total ₹{scheduledTotal.toLocaleString('en-IN')} ≠ Payment total ₹{total.toLocaleString('en-IN')}.</span>
        </div>
      )}

      <div className="flex gap-2 pt-2 border-t border-border">
        <Button size="sm" variant="outline" className="flex-1" onClick={handleSavePayment} disabled={upsertPayment.isPending}>
          {upsertPayment.isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Save className="h-3 w-3 mr-1" />}
          Save
        </Button>
        <Button size="sm" className="flex-1" onClick={handleGenerateSchedule} disabled={replaceSchedule.isPending}>
          {replaceSchedule.isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <RefreshCw className="h-3 w-3 mr-1" />}
          Generate
        </Button>
      </div>
    </Card>
  );
};
