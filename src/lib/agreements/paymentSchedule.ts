// Pure helpers for generating an installment schedule from payment terms.
import { addMonths, addQuarters, addYears, format, parseISO } from 'date-fns';

export type PaymentType = 'one_time' | 'monthly' | 'quarterly' | 'half_yearly' | 'yearly' | 'custom';

export interface ScheduleInput {
  paymentType: PaymentType;
  totalAmount: number;
  startDate: string | null; // YYYY-MM-DD
  endDate: string | null;   // YYYY-MM-DD
  invoiceDay?: number | null;
  customInstallments?: number; // for 'custom'
}

export interface ScheduleRow {
  installment_no: number;
  period_label: string;
  amount: number;
  due_date: string; // YYYY-MM-DD
}

const round2 = (n: number) => Math.round(n * 100) / 100;

const safeDate = (s: string | null): Date | null => {
  if (!s) return null;
  try { return parseISO(s); } catch { return null; }
};

const applyInvoiceDay = (d: Date, day?: number | null): Date => {
  if (!day) return d;
  const nd = new Date(d);
  // Clamp to the last day of the month if day is too large
  const lastDay = new Date(nd.getFullYear(), nd.getMonth() + 1, 0).getDate();
  nd.setDate(Math.min(day, lastDay));
  return nd;
};

const fmt = (d: Date) => format(d, 'yyyy-MM-dd');

export function generateSchedule(input: ScheduleInput): ScheduleRow[] {
  const { paymentType, totalAmount, startDate, endDate, invoiceDay, customInstallments } = input;
  const start = safeDate(startDate) || new Date();
  const end = safeDate(endDate);

  if (paymentType === 'one_time' || !totalAmount || totalAmount <= 0) {
    return [{
      installment_no: 1,
      period_label: 'Full Payment',
      amount: round2(totalAmount || 0),
      due_date: fmt(applyInvoiceDay(start, invoiceDay)),
    }];
  }

  // Determine count + step
  let stepFn: (d: Date, n: number) => Date = addMonths;
  let monthsPer = 1;
  let labelFn: (i: number, d: Date) => string = (i, d) => `Month ${i + 1} (${format(d, 'MMM yyyy')})`;

  if (paymentType === 'monthly')      { stepFn = addMonths;   monthsPer = 1;
    labelFn = (i, d) => `Month ${i + 1} (${format(d, 'MMM yyyy')})`; }
  else if (paymentType === 'quarterly') { stepFn = addQuarters; monthsPer = 3;
    labelFn = (i, d) => `Q${i + 1} (${format(d, 'MMM yyyy')})`; }
  else if (paymentType === 'half_yearly') { stepFn = (d, n) => addMonths(d, n * 6); monthsPer = 6;
    labelFn = (i, d) => `H${i + 1} (${format(d, 'MMM yyyy')})`; }
  else if (paymentType === 'yearly')    { stepFn = addYears;    monthsPer = 12;
    labelFn = (i, d) => `Year ${i + 1} (${format(d, 'yyyy')})`; }
  else if (paymentType === 'custom')    { stepFn = addMonths;   monthsPer = 1;
    labelFn = (i, d) => `Installment ${i + 1} (${format(d, 'MMM yyyy')})`; }

  // Count
  let count = 1;
  if (paymentType === 'custom') {
    count = Math.max(1, customInstallments || 1);
  } else if (end) {
    const diffMonths = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1;
    count = Math.max(1, Math.ceil(diffMonths / monthsPer));
  } else {
    // Default sensible counts when no end date
    count = paymentType === 'monthly' ? 12 : paymentType === 'quarterly' ? 4 : paymentType === 'half_yearly' ? 2 : 1;
  }

  const baseAmount = round2(totalAmount / count);
  const rows: ScheduleRow[] = [];
  let runningTotal = 0;

  for (let i = 0; i < count; i++) {
    const due = applyInvoiceDay(stepFn(start, i), invoiceDay);
    const isLast = i === count - 1;
    const amt = isLast ? round2(totalAmount - runningTotal) : baseAmount;
    runningTotal += amt;
    rows.push({
      installment_no: i + 1,
      period_label: labelFn(i, due),
      amount: amt,
      due_date: fmt(due),
    });
  }
  return rows;
}

export function sumRows(rows: ScheduleRow[] | { amount: number }[]): number {
  return round2(rows.reduce((a, r) => a + (Number(r.amount) || 0), 0));
}

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  one_time: 'One-time',
  monthly: 'Monthly Recurring',
  quarterly: 'Quarterly',
  half_yearly: 'Half-Yearly',
  yearly: 'Yearly',
  custom: 'Custom',
};

export const INVOICE_GENERATION_LABELS = {
  advance: 'Advance (before start)',
  on_start_date: 'On Start Date',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
  milestone: 'Milestone-based',
  custom: 'Custom',
} as const;

export type InvoiceGeneration = keyof typeof INVOICE_GENERATION_LABELS;

export const INSTALLMENT_STATUS_LABELS = {
  pending: 'Pending',
  invoiced: 'Invoiced',
  paid: 'Paid',
  overdue: 'Overdue',
  waived: 'Waived',
  cancelled: 'Cancelled',
} as const;

export type InstallmentStatus = keyof typeof INSTALLMENT_STATUS_LABELS;
