/**
 * DocumentPrintFrame — generic A4 print/PDF frame for any finance document
 * (quotation, sales order, proforma, subscription invoice, recurring invoice).
 * Mirrors InvoicePrintFrame's section-based layout so the PDF engine can
 * keep blocks together via [data-pdf-section].
 */
import { format } from 'date-fns';
import { fmtINR } from '@/lib/finance/format';
import type { InvoiceBrand } from './InvoicePrintFrame';

export interface PrintLine {
  item_name: string;
  description?: string;
  hsn_sac_code?: string;
  quantity?: number;
  unit?: string;
  rate?: number;
  discount_percent?: number;
  tax_rate?: number;
  total?: number;
}

export interface PrintTotals {
  subtotal: number;
  discount_amount: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_amount: number;
}

export interface PrintHeader {
  doc_label: string;            // "QUOTATION", "SALES ORDER", etc.
  doc_number?: string;
  doc_date?: string;
  validity_label?: string;      // "Valid Till" / "Expected Delivery" / "Next Run"
  validity_value?: string;
  status?: string;
  is_inter_state?: boolean;
  business_name: string;
  contact_person?: string;
  contact_email?: string;
  billing_address?: string;
  client_gstin?: string;
  client_state?: string;
  place_of_supply?: string;
  notes?: string;
  terms_conditions?: string;
}

interface Props {
  header: PrintHeader;
  items: PrintLine[];
  totals: PrintTotals;
  brand: InvoiceBrand;
  innerRef?: React.RefObject<HTMLDivElement>;
}

export default function DocumentPrintFrame({ header, items, totals, brand, innerRef }: Props) {
  const accent = brand.primaryColor ?? '#4F46E5';
  return (
    <div
      ref={innerRef}
      data-print-root
      className="bg-white text-slate-900 mx-auto"
      style={{
        width: '794px',
        minHeight: '1123px',
        padding: '32px 36px',
        fontFamily: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
        fontSize: '11px',
        lineHeight: 1.5,
        color: '#0f172a',
      }}
    >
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
          <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', color: accent }}>{header.doc_label}</div>
          <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>{header.doc_number || '—'}</div>
          <div style={{ color: '#475569', marginTop: 4 }}>
            {header.doc_date && <div>Date: <strong style={{ color: '#0f172a' }}>{format(new Date(header.doc_date), 'dd MMM yyyy')}</strong></div>}
            {header.validity_value && <div>{header.validity_label || 'Valid Till'}: <strong style={{ color: '#0f172a' }}>{format(new Date(header.validity_value), 'dd MMM yyyy')}</strong></div>}
            {header.status && <div style={{ display: 'inline-block', marginTop: 4, padding: '2px 8px', borderRadius: 999, background: `${accent}1A`, color: accent, fontWeight: 700, fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{header.status}</div>}
          </div>
        </div>
      </section>

      <section data-pdf-section style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 18 }}>
        <div>
          <div style={lbl}>Bill To</div>
          <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 4 }}>{header.business_name}</div>
          {header.contact_person && <div style={{ color: '#475569' }}>{header.contact_person}</div>}
          {header.billing_address && <div style={{ color: '#475569', marginTop: 2, whiteSpace: 'pre-line' }}>{header.billing_address}</div>}
          {header.client_gstin && <div style={{ color: '#475569', marginTop: 2 }}>GSTIN: {header.client_gstin}</div>}
          {header.contact_email && <div style={{ color: '#475569' }}>{header.contact_email}</div>}
        </div>
        <div>
          <div style={lbl}>Place of Supply</div>
          <div style={{ marginTop: 4 }}>{header.place_of_supply || header.client_state || '—'}</div>
          <div style={{ marginTop: 8, ...lbl }}>Tax Treatment</div>
          <div style={{ marginTop: 4 }}>{header.is_inter_state ? 'Inter-state (IGST)' : 'Intra-state (CGST + SGST)'}</div>
        </div>
      </section>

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
                <td style={td('right')}>{Number(it.quantity ?? 0).toLocaleString('en-IN')} {it.unit || ''}</td>
                <td style={td('right')}>{fmtINR(it.rate ?? 0, { decimals: 2 })}</td>
                <td style={td('right')}>{Number(it.discount_percent || 0).toFixed(1)}</td>
                <td style={td('right')}>{Number(it.tax_rate ?? 0).toFixed(0)}%</td>
                <td style={td('right')}><strong>{fmtINR(it.total ?? 0, { decimals: 2 })}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section data-pdf-section style={{ marginTop: 18, display: 'grid', gridTemplateColumns: '1fr 280px', gap: 24 }}>
        <div>
          {(brand.bankName || brand.upiId) && (
            <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 12, background: '#f8fafc' }}>
              <div style={lbl}>Payment Details</div>
              <div style={{ marginTop: 6, color: '#1e293b', lineHeight: 1.7 }}>
                {brand.bankName && <div>Bank: <strong>{brand.bankName}</strong></div>}
                {brand.bankAccount && <div>A/C: <strong>{brand.bankAccount}</strong></div>}
                {brand.bankIfsc && <div>IFSC: <strong>{brand.bankIfsc}</strong></div>}
                {brand.upiId && <div>UPI: <strong>{brand.upiId}</strong></div>}
              </div>
            </div>
          )}
          {header.notes && (
            <div style={{ marginTop: 10, fontSize: 10, color: '#475569' }}>
              <strong style={{ color: '#0f172a' }}>Notes:</strong> {header.notes}
            </div>
          )}
        </div>
        <div style={{ fontSize: 11 }}>
          <Row label="Subtotal" value={fmtINR(totals.subtotal, { decimals: 2 })} />
          {totals.discount_amount > 0 && <Row label="Discount" value={`− ${fmtINR(totals.discount_amount, { decimals: 2 })}`} />}
          <Row label="Taxable" value={fmtINR(totals.taxable_amount, { decimals: 2 })} />
          {header.is_inter_state
            ? <Row label="IGST" value={fmtINR(totals.igst_amount, { decimals: 2 })} />
            : <>
                <Row label="CGST" value={fmtINR(totals.cgst_amount, { decimals: 2 })} />
                <Row label="SGST" value={fmtINR(totals.sgst_amount, { decimals: 2 })} />
              </>}
          <div style={{ borderTop: `2px solid ${accent}`, marginTop: 6, paddingTop: 6, display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800, color: accent }}>
            <span>Grand Total</span>
            <span>{fmtINR(totals.total_amount, { decimals: 2 })}</span>
          </div>
        </div>
      </section>

      <section data-pdf-section style={{ marginTop: 22, display: 'grid', gridTemplateColumns: '1fr 200px', gap: 24, alignItems: 'flex-end' }}>
        <div style={{ fontSize: 9.5, color: '#475569', lineHeight: 1.6 }}>
          <strong style={{ color: '#0f172a' }}>Terms &amp; Conditions:</strong>
          <div style={{ whiteSpace: 'pre-line', marginTop: 2 }}>
            {header.terms_conditions || 'This document is computer-generated and valid without signature unless otherwise stated.'}
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          {brand.signatureUrl && <img src={brand.signatureUrl} alt="Signature" crossOrigin="anonymous" style={{ height: 40, objectFit: 'contain' }} />}
          <div style={{ borderTop: '1px solid #cbd5e1', paddingTop: 4, marginTop: 4, fontSize: 9.5, color: '#475569' }}>
            Authorized Signatory<br />
            <strong style={{ color: '#0f172a' }}>{brand.name}</strong>
          </div>
        </div>
      </section>

      <section data-pdf-section style={{ marginTop: 18, paddingTop: 8, borderTop: '1px solid #e2e8f0', textAlign: 'center', fontSize: 9, color: '#94a3b8' }}>
        {brand.footerText || `Thank you for your business — ${brand.name}`} · This is a computer-generated document.
      </section>
    </div>
  );
}

const lbl: React.CSSProperties = { fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', color: '#64748b', textTransform: 'uppercase' };
const th = (w?: number, align: 'left' | 'right' = 'left'): React.CSSProperties => ({
  textAlign: align, padding: '8px 10px', fontSize: 9.5, fontWeight: 700,
  letterSpacing: '0.04em', textTransform: 'uppercase', width: w, borderBottom: '1px solid #e2e8f0',
});
const td = (align: 'left' | 'right' = 'left'): React.CSSProperties => ({
  textAlign: align, padding: '7px 10px', verticalAlign: 'top',
});
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', color: '#475569' }}>
      <span>{label}</span>
      <span style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</span>
    </div>
  );
}
