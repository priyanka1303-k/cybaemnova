/**
 * InvoicePrintFrame — A4-optimised, print-ready render of a GST invoice.
 * Designed to live BOTH on the screen (inside PrintPreviewModal) and to be
 * captured by html2canvas for PDF export. Each major block carries
 * `data-pdf-section` so the section-based PDF engine keeps them intact.
 */
import { format } from 'date-fns';
import { fmtINR } from '@/lib/finance/format';
import type { GstInvoiceItem } from '@/hooks/useGstInvoices';

export interface InvoicePrintTotals {
  subtotal: number;
  discount_amount: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_amount: number;
}

export interface InvoicePrintData {
  invoice_number?: string;
  invoice_type?: string;
  invoice_date?: string;
  due_date?: string;
  status?: string;
  is_inter_state: boolean;
  business_name: string;
  contact_person?: string;
  contact_email?: string;
  billing_address?: string;
  client_gstin?: string;
  client_state?: string;
  place_of_supply?: string;
  supplier_gstin?: string;
  supplier_state?: string;
  notes?: string;
  terms_conditions?: string;
  amount_paid?: number;
  amount_due?: number;
}

export interface InvoiceBrand {
  name: string;
  legalName?: string;
  address?: string;
  email?: string;
  phone?: string;
  gstin?: string;
  pan?: string;
  logoUrl?: string;
  signatureUrl?: string;
  upiId?: string;
  bankName?: string;
  bankAccount?: string;
  bankIfsc?: string;
  primaryColor?: string;
  footerText?: string;
}

interface Props {
  data: InvoicePrintData;
  items: GstInvoiceItem[];
  totals: InvoicePrintTotals;
  brand: InvoiceBrand;
  /** Reference assigned by parent so html2canvas can target the root. */
  innerRef?: React.RefObject<HTMLDivElement>;
}

export default function InvoicePrintFrame({ data, items, totals, brand, innerRef }: Props) {
  const accent = brand.primaryColor ?? '#4F46E5';
  const docLabel = (data.invoice_type || 'tax_invoice').replace(/_/g, ' ').toUpperCase();

  return (
    <div
      ref={innerRef}
      data-print-root
      className="bg-white text-slate-900 mx-auto"
      style={{
        width: '794px',           // ~A4 @ 96dpi for screen preview
        minHeight: '1123px',
        padding: '32px 36px',
        fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
        fontSize: '11px',
        lineHeight: 1.5,
        color: '#0f172a',
      }}
    >
      {/* Header */}
      <section data-pdf-section style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 24, paddingBottom: 14, borderBottom: `3px solid ${accent}` }}>
        <div style={{ minWidth: 0 }}>
          {brand.logoUrl
            ? <img src={brand.logoUrl} alt={brand.name} crossOrigin="anonymous" style={{ height: 44, objectFit: 'contain', marginBottom: 6 }} />
            : <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.01em' }}>{brand.name}</div>}
          {brand.legalName && <div style={{ fontWeight: 600 }}>{brand.legalName}</div>}
          {brand.address && <div style={{ color: '#475569' }}>{brand.address}</div>}
          <div style={{ color: '#475569', marginTop: 2 }}>
            {brand.gstin && <>GSTIN: <strong style={{ color: '#0f172a' }}>{brand.gstin}</strong> · </>}
            {brand.pan && <>PAN: <strong style={{ color: '#0f172a' }}>{brand.pan}</strong></>}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: accent }}>{docLabel}</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>{data.invoice_number || '—'}</div>
          <div style={{ color: '#475569', marginTop: 4 }}>
            <div>Date: <strong style={{ color: '#0f172a' }}>{data.invoice_date ? format(new Date(data.invoice_date), 'dd MMM yyyy') : '—'}</strong></div>
            {data.due_date && <div>Due: <strong style={{ color: '#0f172a' }}>{format(new Date(data.due_date), 'dd MMM yyyy')}</strong></div>}
            {data.status && <div style={{ display: 'inline-block', marginTop: 4, padding: '2px 8px', borderRadius: 999, background: `${accent}1A`, color: accent, fontWeight: 700, fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{data.status}</div>}
          </div>
        </div>
      </section>

      {/* Bill To / Ship To */}
      <section data-pdf-section style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 18 }}>
        <div>
          <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', color: '#64748b', textTransform: 'uppercase' }}>Bill To</div>
          <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 4 }}>{data.business_name}</div>
          {data.contact_person && <div style={{ color: '#475569' }}>{data.contact_person}</div>}
          {data.billing_address && <div style={{ color: '#475569', marginTop: 2, whiteSpace: 'pre-line' }}>{data.billing_address}</div>}
          {data.client_gstin && <div style={{ color: '#475569', marginTop: 2 }}>GSTIN: {data.client_gstin}</div>}
          {data.contact_email && <div style={{ color: '#475569' }}>{data.contact_email}</div>}
        </div>
        <div>
          <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', color: '#64748b', textTransform: 'uppercase' }}>Place of Supply</div>
          <div style={{ marginTop: 4 }}>{data.place_of_supply || data.client_state || '—'}</div>
          <div style={{ marginTop: 8, fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', color: '#64748b', textTransform: 'uppercase' }}>Tax Treatment</div>
          <div style={{ marginTop: 4 }}>{data.is_inter_state ? 'Inter-state (IGST)' : 'Intra-state (CGST + SGST)'}</div>
        </div>
      </section>

      {/* Items */}
      <section data-pdf-section style={{ marginTop: 18 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10.5 }}>
          <thead>
            <tr style={{ background: `${accent}10`, color: '#0f172a' }}>
              <th style={th(8, 'left')}>#</th>
              <th style={th(undefined, 'left')}>Description</th>
              <th style={th(70, 'left')}>HSN/SAC</th>
              <th style={th(48, 'right')}>Qty</th>
              <th style={th(70, 'right')}>Rate</th>
              <th style={th(54, 'right')}>Disc%</th>
              <th style={th(54, 'right')}>GST%</th>
              <th style={th(90, 'right')}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={i} style={{ background: i % 2 ? '#f8fafc' : '#ffffff', borderBottom: '1px solid #e2e8f0' }}>
                <td style={td('left')}>{i + 1}</td>
                <td style={td('left')}>
                  <div style={{ fontWeight: 600 }}>{it.item_name}</div>
                  {it.description && <div style={{ color: '#64748b', fontSize: 9.5 }}>{it.description}</div>}
                </td>
                <td style={td('left')}>{it.hsn_sac_code || '—'}</td>
                <td style={td('right')}>{Number(it.quantity).toLocaleString('en-IN')} {it.unit}</td>
                <td style={td('right')}>{fmtINR(it.rate, { decimals: 2 })}</td>
                <td style={td('right')}>{Number(it.discount_percent || 0).toFixed(1)}</td>
                <td style={td('right')}>{Number(it.tax_rate).toFixed(0)}%</td>
                <td style={td('right')}><strong>{fmtINR(it.total, { decimals: 2 })}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Totals + Payment */}
      <section data-pdf-section style={{ marginTop: 18, display: 'grid', gridTemplateColumns: '1fr 280px', gap: 24 }}>
        <div>
          {(brand.bankName || brand.upiId) && (
            <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 12, background: '#f8fafc' }}>
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', color: '#64748b', textTransform: 'uppercase' }}>Payment Details</div>
              <div style={{ marginTop: 6, color: '#1e293b', lineHeight: 1.7 }}>
                {brand.bankName && <div>Bank: <strong>{brand.bankName}</strong></div>}
                {brand.bankAccount && <div>A/C: <strong>{brand.bankAccount}</strong></div>}
                {brand.bankIfsc && <div>IFSC: <strong>{brand.bankIfsc}</strong></div>}
                {brand.upiId && <div>UPI: <strong>{brand.upiId}</strong></div>}
              </div>
            </div>
          )}
          {data.notes && (
            <div style={{ marginTop: 10, fontSize: 10, color: '#475569' }}>
              <strong style={{ color: '#0f172a' }}>Notes:</strong> {data.notes}
            </div>
          )}
        </div>
        <div style={{ fontSize: 11 }}>
          <Row label="Subtotal" value={fmtINR(totals.subtotal, { decimals: 2 })} />
          {totals.discount_amount > 0 && <Row label="Discount" value={`− ${fmtINR(totals.discount_amount, { decimals: 2 })}`} />}
          <Row label="Taxable" value={fmtINR(totals.taxable_amount, { decimals: 2 })} />
          {data.is_inter_state
            ? <Row label="IGST" value={fmtINR(totals.igst_amount, { decimals: 2 })} />
            : <>
                <Row label="CGST" value={fmtINR(totals.cgst_amount, { decimals: 2 })} />
                <Row label="SGST" value={fmtINR(totals.sgst_amount, { decimals: 2 })} />
              </>}
          <div style={{ borderTop: `2px solid ${accent}`, marginTop: 6, paddingTop: 6, display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800, color: accent }}>
            <span>Grand Total</span>
            <span>{fmtINR(totals.total_amount, { decimals: 2 })}</span>
          </div>
          {typeof data.amount_paid === 'number' && data.amount_paid > 0 && (
            <>
              <Row label="Paid" value={fmtINR(data.amount_paid, { decimals: 2 })} color="#047857" />
              <Row label="Balance Due" value={fmtINR(data.amount_due ?? 0, { decimals: 2 })} color="#b91c1c" bold />
            </>
          )}
        </div>
      </section>

      {/* Terms + Signature */}
      <section data-pdf-section style={{ marginTop: 22, display: 'grid', gridTemplateColumns: '1fr 200px', gap: 24, alignItems: 'flex-end' }}>
        <div style={{ fontSize: 9.5, color: '#475569', lineHeight: 1.6 }}>
          {data.terms_conditions ? (
            <>
              <strong style={{ color: '#0f172a' }}>Terms &amp; Conditions:</strong>
              <div style={{ whiteSpace: 'pre-line', marginTop: 2 }}>{data.terms_conditions}</div>
            </>
          ) : (
            <>
              <strong style={{ color: '#0f172a' }}>Terms &amp; Conditions:</strong> Payment due by the due date.
              Interest @ 18% p.a. will be charged on overdue amounts. All disputes subject to local jurisdiction.
            </>
          )}
        </div>
        <div style={{ textAlign: 'center' }}>
          {brand.signatureUrl && <img src={brand.signatureUrl} alt="Signature" crossOrigin="anonymous" style={{ height: 40, objectFit: 'contain' }} />}
          <div style={{ borderTop: '1px solid #cbd5e1', paddingTop: 4, marginTop: 4, fontSize: 9.5, color: '#475569' }}>
            Authorized Signatory<br />
            <strong style={{ color: '#0f172a' }}>{brand.name}</strong>
          </div>
        </div>
      </section>

      {/* Footer */}
      <section data-pdf-section style={{ marginTop: 18, paddingTop: 8, borderTop: '1px solid #e2e8f0', textAlign: 'center', fontSize: 9, color: '#94a3b8' }}>
        {brand.footerText || `Thank you for your business — ${brand.name}`} · This is a computer-generated document.
      </section>
    </div>
  );
}

const th = (w?: number, align: 'left' | 'right' = 'left'): React.CSSProperties => ({
  textAlign: align,
  padding: '8px 10px',
  fontSize: 9.5,
  fontWeight: 700,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  width: w,
  borderBottom: '1px solid #e2e8f0',
});

const td = (align: 'left' | 'right' = 'left'): React.CSSProperties => ({
  textAlign: align,
  padding: '7px 10px',
  verticalAlign: 'top',
});

function Row({ label, value, color, bold }: { label: string; value: string; color?: string; bold?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', color: color ?? '#475569', fontWeight: bold ? 700 : 400 }}>
      <span>{label}</span>
      <span style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</span>
    </div>
  );
}
