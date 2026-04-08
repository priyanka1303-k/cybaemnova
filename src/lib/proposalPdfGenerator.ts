import { format } from 'date-fns';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface ProposalPdfConfig {
  companyName: string;
  companyLogo?: string | null;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWebsite?: string;
  companyGst?: string;
  proposalNumber: number;
  proposalTitle: string;
  createdAt: string;
  currency: string;
  amount: number;
  status: string;
  taxMode?: 'exclusive' | 'inclusive';
  taxRate?: number;
  taxAmount?: number;
  subtotal?: number;
  discountAmount?: number;
  clientName?: string;
  clientCompany?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientAddress?: string;
  sections: Record<string, string>;
  primaryColor?: string;
  lineItems?: Array<{ sr_no: number; item_name: string; description: string; quantity: number; unit_price?: number; rate?: number; total_price?: number; total?: number; tax_percent?: number }>;
  deliveryTimeline?: string;
  warrantyDetails?: string;
  installationScope?: string;
}

const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED' };
  return symbols[currency] || currency;
};

const formatAmount = (amount: number, currency: string): string => {
  const symbol = getCurrencySymbol(currency);
  const formatted = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
  return `${symbol}${formatted}`;
};

const escapeHtml = (str: string): string =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const formatSectionContent = (text: string): string => {
  const lines = text.split('\n');
  const formatted = lines.map(line => {
    const trimmed = line.trim();
    if (trimmed.startsWith('•') || trimmed.startsWith('-') || trimmed.startsWith('*')) {
      return `<li>${escapeHtml(trimmed.replace(/^[•\-*]\s*/, ''))}</li>`;
    }
    return escapeHtml(trimmed);
  });

  let result = '';
  let inList = false;
  for (const line of formatted) {
    if (line.startsWith('<li>')) {
      if (!inList) { result += '<ul>'; inList = true; }
      result += line;
    } else {
      if (inList) { result += '</ul>'; inList = false; }
      if (line) result += `<p>${line}</p>`;
    }
  }
  if (inList) result += '</ul>';
  return result;
};

/* ── SVG Icons (inline for PDF) ── */
const ICONS: Record<string, string> = {
  user: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  pricing: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
  deliverables: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
  timeline: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  terms: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
  warranty: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  installation: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  signature: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>`,
  section: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>`,
  checkCircle: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
};

const getSectionIcon = (title: string): string => {
  const lower = title.toLowerCase();
  if (lower.includes('client') || lower.includes('contact')) return ICONS.user;
  if (lower.includes('pric') || lower.includes('budget') || lower.includes('cost') || lower.includes('invest')) return ICONS.pricing;
  if (lower.includes('deliver') || lower.includes('scope') || lower.includes('service')) return ICONS.deliverables;
  if (lower.includes('timeline') || lower.includes('schedule') || lower.includes('milestone')) return ICONS.timeline;
  if (lower.includes('term') || lower.includes('condition') || lower.includes('agreement')) return ICONS.terms;
  if (lower.includes('warrant') || lower.includes('guarantee') || lower.includes('support')) return ICONS.warranty;
  if (lower.includes('install') || lower.includes('implement') || lower.includes('setup')) return ICONS.installation;
  if (lower.includes('sign')) return ICONS.signature;
  return ICONS.section;
};

/* ─── A4 constants ─── */
const A4_W = 210;
const A4_H = 297;
const MARGIN = 18;
const CONTENT_W = A4_W - MARGIN * 2;
const SECTION_GAP = 3;

export const generateProposalPdfHtml = (config: ProposalPdfConfig): string => {
  const color = config.primaryColor || '#0A66C2';
  const dateStr = format(new Date(config.createdAt), 'dd MMM yyyy');
  const amountStr = formatAmount(config.amount, config.currency);
  const year = new Date().getFullYear();

  const sectionEntries = Object.entries(config.sections).filter(([, v]) => v?.trim());
  const pricingKey = sectionEntries.find(([k]) => k.toLowerCase().includes('pricing') || k.toLowerCase().includes('budget'))?.[0];
  const termsKey = sectionEntries.find(([k]) => k.toLowerCase().includes('terms') || k.toLowerCase().includes('condition'))?.[0];
  const regularSections = sectionEntries.filter(([k]) => k !== pricingKey && k !== termsKey);
  const pricingContent = pricingKey ? config.sections[pricingKey] : '';
  const termsContent = termsKey ? config.sections[termsKey] : '';

  // Derive lighter shades from brand color for backgrounds
  const brandRgb = hexToRgb(color);
  const brandBg = brandRgb ? `rgba(${brandRgb.r},${brandRgb.g},${brandRgb.b},0.04)` : '#f0f7ff';
  const brandBgMedium = brandRgb ? `rgba(${brandRgb.r},${brandRgb.g},${brandRgb.b},0.08)` : '#e0efff';
  const brandBgStrong = brandRgb ? `rgba(${brandRgb.r},${brandRgb.g},${brandRgb.b},0.12)` : '#d0e5ff';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(config.proposalTitle)} – #${config.proposalNumber}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');

  :root {
    --brand: ${color};
    --brand-bg: ${brandBg};
    --brand-bg-med: ${brandBgMedium};
    --brand-bg-strong: ${brandBgStrong};
    --text: #111827;
    --text-secondary: #4b5563;
    --text-muted: #9ca3af;
    --border: #e5e7eb;
    --border-light: #f3f4f6;
    --bg-subtle: #f8fafc;
    --bg-card: #ffffff;
    --radius: 8px;
    --shadow-card: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
  }

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: 'Inter', -apple-system, 'Segoe UI', sans-serif;
    color: var(--text);
    line-height: 1.5;
    font-size: 9.5pt;
    background: #fff;
    width: 794px;
  }

  /* ─── COVER ─── */
  .cover {
    width: 794px;
    height: 1123px;
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
    background: #fff;
  }

  .cover-top-band {
    height: 6px;
    background: linear-gradient(90deg, var(--brand), var(--brand) 60%, transparent);
  }

  .cover-header {
    padding: 32px 52px 24px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }

  .cover-logo img { max-height: 48px; max-width: 180px; object-fit: contain; }
  .cover-logo-text { font-size: 20px; font-weight: 800; color: var(--brand); letter-spacing: -0.5px; }

  .cover-company-block {
    text-align: right;
    font-size: 8pt;
    color: var(--text-secondary);
    line-height: 1.7;
  }

  .cover-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 0 52px;
  }

  .cover-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 8pt;
    text-transform: uppercase;
    letter-spacing: 3px;
    color: var(--brand);
    font-weight: 700;
    margin-bottom: 16px;
    padding: 6px 14px;
    background: var(--brand-bg-med);
    border-radius: 4px;
    width: fit-content;
    border: 1px solid var(--brand-bg-strong);
  }

  .cover-title {
    font-size: 34pt;
    font-weight: 900;
    color: var(--text);
    line-height: 1.08;
    margin-bottom: 20px;
    max-width: 520px;
    letter-spacing: -1.5px;
  }

  .cover-divider {
    width: 56px;
    height: 4px;
    background: var(--brand);
    border-radius: 2px;
    margin-bottom: 28px;
  }

  .cover-meta-row {
    display: flex;
    gap: 40px;
  }

  .cover-meta-item {}
  .cover-meta-label {
    font-size: 7pt;
    text-transform: uppercase;
    letter-spacing: 2px;
    color: var(--text-muted);
    font-weight: 600;
    margin-bottom: 3px;
  }
  .cover-meta-value {
    font-size: 12pt;
    font-weight: 700;
    color: var(--text);
  }
  .cover-meta-value.amount {
    color: var(--brand);
    font-size: 14pt;
  }

  .cover-footer {
    padding: 24px 52px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid var(--border-light);
    font-size: 8pt;
    color: var(--text-muted);
  }
  .cover-footer strong { color: var(--brand); }

  .cover-bg-circle {
    position: absolute;
    border-radius: 50%;
    background: var(--brand);
    opacity: 0.03;
  }
  .cover-bg-circle-1 { right: -80px; top: 25%; width: 240px; height: 240px; }
  .cover-bg-circle-2 { right: -20px; top: 42%; width: 140px; height: 140px; opacity: 0.05; }
  .cover-side-accent {
    position: absolute;
    left: 0;
    top: 28%;
    bottom: 28%;
    width: 4px;
    background: linear-gradient(180deg, transparent, var(--brand), transparent);
    opacity: 0.18;
  }

  /* ─── CONTENT ─── */
  .content-wrapper { padding: 0 48px; width: 794px; }

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 22px 0 12px;
    border-bottom: 2px solid var(--brand);
    margin-bottom: 20px;
  }
  .page-header-logo img { max-height: 28px; }
  .page-header-text { font-size: 13pt; font-weight: 800; color: var(--brand); letter-spacing: -0.3px; }
  .page-header-ref { font-size: 7.5pt; color: var(--text-muted); letter-spacing: 1.2px; text-transform: uppercase; font-weight: 500; }

  /* ─── SECTION CARD ─── */
  .section-card {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 20px 24px;
    margin-bottom: 18px;
    box-shadow: var(--shadow-card);
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .section-card-header {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 4px;
    padding-bottom: 10px;
    border-bottom: 1.5px solid var(--border-light);
  }

  .section-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: var(--brand-bg-med);
    color: var(--brand);
    flex-shrink: 0;
  }

  .section-card-title {
    font-size: 11.5pt;
    font-weight: 700;
    color: var(--text);
    letter-spacing: -0.2px;
  }

  .section-card-body {
    margin-top: 12px;
    font-size: 9.5pt;
    color: var(--text-secondary);
    line-height: 1.6;
  }

  .section-card-body p { margin-bottom: 6px; }
  .section-card-body ul { list-style: none; padding-left: 0; margin: 4px 0; }
  .section-card-body li {
    padding: 5px 0 5px 22px;
    position: relative;
    border-bottom: 1px solid var(--border-light);
    font-size: 9pt;
    color: var(--text);
  }
  .section-card-body li:last-child { border-bottom: none; }
  .section-card-body li::before {
    content: '';
    position: absolute;
    left: 4px;
    top: 11px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--brand);
    opacity: 0.3;
  }

  .section-card-body h1, .section-card-body h2, .section-card-body h3 { color: var(--text); margin: 10px 0 5px; }
  .section-card-body h1 { font-size: 12pt; font-weight: 700; }
  .section-card-body h2 { font-size: 10.5pt; font-weight: 700; }
  .section-card-body h3 { font-size: 9.5pt; font-weight: 600; }
  .section-card-body ol { list-style: decimal; padding-left: 22px; margin: 4px 0; }
  .section-card-body ol li { padding: 3px 0; border-bottom: none; font-size: 9pt; }
  .section-card-body ol li::before { display: none; }
  .section-card-body blockquote { border-left: 3px solid var(--brand); padding: 8px 14px; margin: 8px 0; background: var(--brand-bg); color: var(--text-secondary); font-style: italic; font-size: 9pt; border-radius: 0 4px 4px 0; }
  .section-card-body table { width: 100%; border-collapse: collapse; margin: 8px 0; }
  .section-card-body table th, .section-card-body table td { border: 1px solid var(--border); padding: 6px 10px; text-align: left; font-size: 8.5pt; }
  .section-card-body table th { background: var(--bg-subtle); font-weight: 600; color: var(--text); }

  .rich-content u { text-decoration: underline; }
  .rich-content s { text-decoration: line-through; }
  .rich-content h1, .rich-content h2, .rich-content h3 { margin-top: 8px; margin-bottom: 4px; color: var(--text); }
  .rich-content h1 { font-size: 12pt; font-weight: 700; }
  .rich-content h2 { font-size: 10.5pt; font-weight: 600; }
  .rich-content h3 { font-size: 9.5pt; font-weight: 600; }
  .rich-content p { margin-bottom: 5px; }
  .rich-content ul, .rich-content ol { padding-left: 16px; margin-bottom: 5px; }
  .rich-content li { margin-bottom: 2px; }
  .rich-content table { width: 100%; border-collapse: collapse; table-layout: fixed; margin: 6px 0; }
  .rich-content table th, .rich-content table td { border: 1px solid var(--border); padding: 6px 10px; text-align: left; word-wrap: break-word; font-size: 8.5pt; }
  .rich-content table th { background: var(--bg-subtle); font-weight: 600; }
  .rich-content blockquote { border-left: 3px solid var(--brand); padding-left: 12px; margin: 6px 0; color: var(--text-secondary); font-style: italic; }
  .rich-content img { max-width: 100%; height: auto; }

  /* ─── CLIENT CARD ─── */
  .client-card {
    background: var(--brand-bg);
    border: 1px solid var(--brand-bg-strong);
    border-left: 4px solid var(--brand);
    border-radius: var(--radius);
    padding: 18px 22px;
    margin-bottom: 18px;
    break-inside: avoid;
  }
  .client-card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
  }
  .client-card-icon {
    color: var(--brand);
    display: flex;
    align-items: center;
  }
  .client-card-title {
    font-size: 8pt;
    text-transform: uppercase;
    letter-spacing: 2px;
    color: var(--brand);
    font-weight: 700;
  }
  .client-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 32px;
  }
  .client-field-label {
    font-size: 7pt;
    text-transform: uppercase;
    letter-spacing: 1.2px;
    color: var(--text-muted);
    margin-bottom: 2px;
    font-weight: 500;
  }
  .client-field-value {
    font-size: 9.5pt;
    font-weight: 600;
    color: var(--text);
  }

  /* ─── LINE ITEMS TABLE ─── */
  table.line-items {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
    margin: 12px 0 4px;
    font-size: 8.5pt;
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid var(--border);
  }
  table.line-items th, table.line-items td {
    padding: 8px 10px;
    word-wrap: break-word;
    overflow-wrap: break-word;
    vertical-align: top;
  }
  table.line-items thead tr { background: var(--brand); color: white; }
  table.line-items th {
    font-weight: 600;
    text-align: left;
    font-size: 7.5pt;
    text-transform: uppercase;
    letter-spacing: 0.8px;
  }
  table.line-items th.col-sr { width: 5%; }
  table.line-items th.col-item { width: 32%; }
  table.line-items th.col-qty { width: 8%; text-align: center; }
  table.line-items th.col-rate { width: 18%; text-align: right; }
  table.line-items th.col-tax { width: 12%; text-align: right; }
  table.line-items th.col-total { width: 25%; text-align: right; }
  table.line-items td.col-qty { text-align: center; }
  table.line-items td.col-rate, table.line-items td.col-tax, table.line-items td.col-total { text-align: right; }
  table.line-items td.col-total { font-weight: 700; color: var(--text); }
  table.line-items td.col-item { font-weight: 600; color: var(--text); }
  table.line-items tr.item-row { border-bottom: none; }
  table.line-items tr.desc-row { border-bottom: 1px solid var(--border-light); }
  table.line-items tr.desc-row td { padding-top: 0; padding-bottom: 8px; }
  table.line-items td.item-desc {
    color: var(--text-secondary);
    font-size: 7.5pt;
    background: var(--bg-subtle);
    border-radius: 4px;
    padding: 4px 10px;
    white-space: pre-wrap;
    line-height: 1.4;
  }
  table.line-items tbody tr.item-row:nth-child(4n+1) { background: white; }
  table.line-items tbody tr.item-row:nth-child(4n+3) { background: var(--bg-subtle); }

  /* ─── PRICING HIGHLIGHT ─── */
  .pricing-card {
    background: var(--bg-card);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    margin-bottom: 18px;
    box-shadow: var(--shadow-card);
    break-inside: avoid;
  }
  .pricing-card-header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 16px 24px;
    border-bottom: 1px solid var(--border-light);
  }
  .pricing-card-body { padding: 0; }

  .pricing-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 24px;
    border-bottom: 1px solid var(--border-light);
    font-size: 9.5pt;
  }
  .pricing-row:last-child { border-bottom: none; }
  .pricing-row-label { color: var(--text-secondary); font-weight: 500; }
  .pricing-row-value { font-weight: 600; color: var(--text); font-variant-numeric: tabular-nums; }
  .pricing-row-discount .pricing-row-label,
  .pricing-row-discount .pricing-row-value { color: #059669; }

  .pricing-total-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 24px;
    background: var(--brand);
    color: white;
  }
  .pricing-total-label {
    font-size: 11pt;
    font-weight: 600;
  }
  .pricing-total-amount {
    font-size: 22pt;
    font-weight: 900;
    letter-spacing: -0.5px;
  }

  .pricing-simple-box {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px 28px;
    background: var(--brand);
    color: white;
    border-radius: var(--radius);
    margin-top: 12px;
  }
  .pricing-simple-label { font-size: 10pt; font-weight: 500; opacity: 0.9; }
  .pricing-simple-currency { font-size: 7.5pt; opacity: 0.6; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 2px; }
  .pricing-simple-amount { font-size: 24pt; font-weight: 900; letter-spacing: -0.5px; }

  /* ─── TERMS CARD ─── */
  .terms-card {
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 18px 22px;
    margin-bottom: 18px;
    break-inside: avoid;
  }
  .terms-card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
  }
  .terms-card-title {
    font-size: 10.5pt;
    font-weight: 700;
    color: var(--text);
  }
  .terms-card-icon { color: var(--brand); display: flex; align-items: center; }

  /* ─── SIGNATURE ─── */
  .signature-card {
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 24px;
    margin-top: 24px;
    margin-bottom: 18px;
    break-inside: avoid;
    box-shadow: var(--shadow-card);
  }
  .signature-card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 20px;
    padding-bottom: 12px;
    border-bottom: 1.5px solid var(--border-light);
  }
  .signature-card-title {
    font-size: 10.5pt;
    font-weight: 700;
    color: var(--text);
  }
  .signature-card-icon { color: var(--brand); display: flex; align-items: center; }

  .signature-grid {
    display: flex;
    justify-content: space-between;
    gap: 48px;
  }
  .sig-block { flex: 1; }
  .sig-role-label {
    font-size: 7.5pt;
    text-transform: uppercase;
    letter-spacing: 2px;
    color: var(--brand);
    font-weight: 700;
    margin-bottom: 16px;
  }
  .sig-line {
    height: 48px;
    border-bottom: 2px solid var(--border);
    margin-bottom: 8px;
    position: relative;
  }
  .sig-line::after {
    content: 'Sign here';
    position: absolute;
    bottom: 8px;
    left: 0;
    font-size: 7pt;
    color: var(--text-muted);
    opacity: 0.5;
    font-style: italic;
  }
  .sig-name {
    font-size: 10pt;
    font-weight: 700;
    color: var(--text);
    margin-bottom: 2px;
  }
  .sig-designation {
    font-size: 8pt;
    color: var(--text-secondary);
    margin-bottom: 12px;
  }
  .sig-date-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
  }
  .sig-date-label {
    font-size: 7.5pt;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 1px;
    font-weight: 600;
  }
  .sig-date-field {
    flex: 1;
    border-bottom: 1px solid var(--border);
    height: 18px;
    max-width: 140px;
  }

  /* ─── FOOTER ─── */
  .pdf-footer {
    padding: 12px 0;
    margin-top: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 7pt;
    color: var(--text-muted);
    border-top: 1px solid var(--border-light);
  }
  .pdf-footer-brand { font-weight: 700; color: var(--brand); }

  .confidential-badge {
    text-align: center;
    font-size: 7pt;
    color: var(--text-muted);
    margin-top: 16px;
    padding: 8px 0;
    border-top: 1px solid var(--border-light);
    letter-spacing: 0.5px;
  }

  /* ─── PRINT RULES ─── */
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .section-card, .pricing-card, .terms-card, .signature-card, .client-card { page-break-inside: avoid; break-inside: avoid; }
    .section-card-header, .pricing-card-header, h1, h2, h3, h4 { page-break-after: avoid; break-after: avoid; }
    table.line-items thead { display: table-header-group; }
    p { orphans: 3; widows: 3; }
  }
</style>
</head>
<body>

  <!-- COVER -->
  <div data-pdf-section="cover" class="cover">
    <div class="cover-top-band"></div>
    <div class="cover-header">
      <div class="cover-logo">
        ${config.companyLogo
          ? `<img src="${config.companyLogo}" alt="${escapeHtml(config.companyName)}" />`
          : `<div class="cover-logo-text">${escapeHtml(config.companyName)}</div>`
        }
      </div>
      <div class="cover-company-block">
        ${config.companyAddress ? `${escapeHtml(config.companyAddress)}<br/>` : ''}
        ${config.companyPhone ? `${escapeHtml(config.companyPhone)}<br/>` : ''}
        ${config.companyEmail ? `${escapeHtml(config.companyEmail)}<br/>` : ''}
        ${config.companyGst ? `GST: ${escapeHtml(config.companyGst)}` : ''}
      </div>
    </div>
    <div class="cover-body">
      <div class="cover-badge">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        Business Proposal
      </div>
      <div class="cover-title">${escapeHtml(config.proposalTitle)}</div>
      <div class="cover-divider"></div>
      <div class="cover-meta-row">
        <div class="cover-meta-item">
          <div class="cover-meta-label">Prepared For</div>
          <div class="cover-meta-value">${escapeHtml(config.clientCompany || config.clientName || 'Client')}</div>
        </div>
        <div class="cover-meta-item">
          <div class="cover-meta-label">Date</div>
          <div class="cover-meta-value">${dateStr}</div>
        </div>
        <div class="cover-meta-item">
          <div class="cover-meta-label">Reference</div>
          <div class="cover-meta-value">#${config.proposalNumber}</div>
        </div>
        ${config.amount > 0 ? `
        <div class="cover-meta-item">
          <div class="cover-meta-label">Investment</div>
          <div class="cover-meta-value amount">${amountStr}</div>
        </div>` : ''}
      </div>
    </div>
    <div class="cover-footer">
      <div><strong>${escapeHtml(config.companyName)}</strong>${config.companyWebsite ? ` · ${escapeHtml(config.companyWebsite)}` : ''}</div>
      <div style="font-size:7pt;letter-spacing:1px;text-transform:uppercase;">Confidential & Proprietary</div>
    </div>
    <div class="cover-bg-circle cover-bg-circle-1"></div>
    <div class="cover-bg-circle cover-bg-circle-2"></div>
    <div class="cover-side-accent"></div>
  </div>

  <!-- CONTENT -->
  <div class="content-wrapper">

    <div data-pdf-section="header" class="page-header">
      <div>
        ${config.companyLogo
          ? `<div class="page-header-logo"><img src="${config.companyLogo}" /></div>`
          : `<div class="page-header-text">${escapeHtml(config.companyName)}</div>`
        }
      </div>
      <div class="page-header-ref">#${config.proposalNumber} · ${dateStr}</div>
    </div>

    ${(config.clientName || config.clientCompany) ? `
    <div data-pdf-section="client" class="client-card">
      <div class="client-card-header">
        <div class="client-card-icon">${ICONS.user}</div>
        <div class="client-card-title">Client Details</div>
      </div>
      <div class="client-grid">
        ${config.clientName ? `<div><div class="client-field-label">Contact Person</div><div class="client-field-value">${escapeHtml(config.clientName)}</div></div>` : ''}
        ${config.clientCompany ? `<div><div class="client-field-label">Company</div><div class="client-field-value">${escapeHtml(config.clientCompany)}</div></div>` : ''}
        ${config.clientEmail ? `<div><div class="client-field-label">Email</div><div class="client-field-value">${escapeHtml(config.clientEmail)}</div></div>` : ''}
        ${config.clientPhone ? `<div><div class="client-field-label">Phone</div><div class="client-field-value">${escapeHtml(config.clientPhone)}</div></div>` : ''}
        ${config.clientAddress ? `<div style="grid-column:span 2;"><div class="client-field-label">Address</div><div class="client-field-value">${escapeHtml(config.clientAddress)}</div></div>` : ''}
      </div>
    </div>` : ''}

    ${(config.lineItems && config.lineItems.length > 0) ? `
    <div data-pdf-section="line-items" class="section-card">
      <div class="section-card-header">
        <div class="section-icon">${ICONS.pricing}</div>
        <div class="section-card-title">Pricing Details</div>
      </div>
      <table class="line-items">
        <thead>
          <tr>
            <th class="col-sr">#</th>
            <th class="col-item">Item</th>
            <th class="col-qty">Qty</th>
            <th class="col-rate">Rate</th>
            <th class="col-tax">Tax</th>
            <th class="col-total">Total</th>
          </tr>
        </thead>
        <tbody>
          ${config.lineItems.map((item) => {
            const rate = item.rate ?? item.unit_price ?? 0;
            const taxPct = item.tax_percent ?? 0;
            const lineSubtotal = item.quantity * rate;
            const lineTax = lineSubtotal * (taxPct / 100);
            const lineTotal = item.total ?? item.total_price ?? (lineSubtotal + lineTax);
            const descText = (item.description || '').trim();
            return `
          <tr class="item-row">
            <td class="col-sr">${item.sr_no}</td>
            <td class="col-item">${escapeHtml(item.item_name)}</td>
            <td class="col-qty">${item.quantity}</td>
            <td class="col-rate">${formatAmount(rate, config.currency)}</td>
            <td class="col-tax">${taxPct}%</td>
            <td class="col-total">${formatAmount(lineTotal, config.currency)}</td>
          </tr>${descText ? `
          <tr class="desc-row">
            <td></td>
            <td colspan="5" class="item-desc">${escapeHtml(descText)}</td>
          </tr>` : `
          <tr class="desc-row"><td colspan="6" style="padding:0;border-bottom:1px solid var(--border-light);"></td></tr>`}`;
          }).join('')}
        </tbody>
      </table>
    </div>` : ''}

    ${config.deliveryTimeline ? `
    <div data-pdf-section="delivery" class="section-card">
      <div class="section-card-header">
        <div class="section-icon">${ICONS.timeline}</div>
        <div class="section-card-title">Delivery Timeline</div>
      </div>
      <div class="section-card-body rich-content">${config.deliveryTimeline.includes('<') ? config.deliveryTimeline : formatSectionContent(config.deliveryTimeline)}</div>
    </div>` : ''}

    ${config.warrantyDetails ? `
    <div data-pdf-section="warranty" class="section-card">
      <div class="section-card-header">
        <div class="section-icon">${ICONS.warranty}</div>
        <div class="section-card-title">Warranty Details</div>
      </div>
      <div class="section-card-body rich-content">${config.warrantyDetails.includes('<') ? config.warrantyDetails : formatSectionContent(config.warrantyDetails)}</div>
    </div>` : ''}

    ${config.installationScope ? `
    <div data-pdf-section="installation" class="section-card">
      <div class="section-card-header">
        <div class="section-icon">${ICONS.installation}</div>
        <div class="section-card-title">Installation Scope</div>
      </div>
      <div class="section-card-body rich-content">${config.installationScope.includes('<') ? config.installationScope : formatSectionContent(config.installationScope)}</div>
    </div>` : ''}

    ${regularSections.map(([title, content], idx) => `
      <div data-pdf-section="section-${idx}" class="section-card">
        <div class="section-card-header">
          <div class="section-icon">${getSectionIcon(title)}</div>
          <div class="section-card-title">${escapeHtml(title)}</div>
        </div>
        <div class="section-card-body rich-content">${content.includes('<') ? content : formatSectionContent(content)}</div>
      </div>
    `).join('')}

    ${(() => {
      const hasTax = (config.taxRate || 0) > 0;
      const isInclusive = config.taxMode === 'inclusive';
      const subtotalVal = config.subtotal ?? config.amount;
      const discountVal = config.discountAmount ?? 0;
      const taxAmountVal = config.taxAmount ?? 0;
      const totalVal = config.amount;
      const hasLineItems = config.lineItems && config.lineItems.length > 0;
      const hasAmount = totalVal > 0;
      const hasPricingContent = !!pricingContent?.trim();

      if (!hasLineItems && !hasAmount && !hasPricingContent) return '';

      const subtotalStr = formatAmount(subtotalVal, config.currency);
      const discountStr = discountVal > 0 ? formatAmount(discountVal, config.currency) : '';
      const taxStr = formatAmount(taxAmountVal, config.currency);
      const totalStr = formatAmount(totalVal, config.currency);
      const taxLabel = isInclusive ? `Tax Included (${config.taxRate || 0}%)` : `GST (${config.taxRate || 0}%)`;

      return `
    <div data-pdf-section="pricing" class="pricing-card">
      <div class="pricing-card-header">
        <div class="section-icon">${ICONS.pricing}</div>
        <div class="section-card-title">${pricingKey ? escapeHtml(pricingKey) : 'Pricing Summary'}</div>
      </div>
      <div class="pricing-card-body">
        ${hasPricingContent ? `<div style="padding:14px 24px;" class="section-card-body rich-content">${pricingContent!.includes('<') ? pricingContent : formatSectionContent(pricingContent!)}</div>` : ''}
        ${hasTax || discountVal > 0 ? `
        <div class="pricing-row">
          <span class="pricing-row-label">Subtotal</span>
          <span class="pricing-row-value">${subtotalStr}</span>
        </div>
        ${discountVal > 0 ? `
        <div class="pricing-row pricing-row-discount">
          <span class="pricing-row-label">Discount</span>
          <span class="pricing-row-value">-${discountStr}</span>
        </div>` : ''}
        <div class="pricing-row">
          <span class="pricing-row-label">${taxLabel}</span>
          <span class="pricing-row-value">${taxStr}</span>
        </div>
        <div class="pricing-total-row">
          <span class="pricing-total-label">${isInclusive ? 'Total (Incl. Tax)' : 'Grand Total'}</span>
          <span class="pricing-total-amount">${totalStr}</span>
        </div>` : `
        <div class="pricing-total-row">
          <div>
            <div class="pricing-total-label">Total Investment</div>
            <div style="font-size:7.5pt;opacity:0.6;text-transform:uppercase;letter-spacing:1.5px;margin-top:2px;">${config.currency}</div>
          </div>
          <div class="pricing-total-amount">${amountStr}</div>
        </div>`}
      </div>
    </div>`;
    })()}

    ${termsContent ? `
    <div data-pdf-section="terms" class="terms-card">
      <div class="terms-card-header">
        <div class="terms-card-icon">${ICONS.terms}</div>
        <div class="terms-card-title">${escapeHtml(termsKey || 'Terms & Conditions')}</div>
      </div>
      <div class="section-card-body rich-content" style="font-size:8.5pt;line-height:1.5;">${termsContent.includes('<') ? termsContent : formatSectionContent(termsContent)}</div>
    </div>` : ''}

    <div data-pdf-section="signatures" class="signature-card">
      <div class="signature-card-header">
        <div class="signature-card-icon">${ICONS.signature}</div>
        <div class="signature-card-title">Acceptance & Authorization</div>
      </div>
      <div class="signature-grid">
        <div class="sig-block">
          <div class="sig-role-label">Authorized Signatory</div>
          <div class="sig-line"></div>
          <div class="sig-name">${escapeHtml(config.companyName)}</div>
          <div class="sig-designation">Authorized Representative</div>
          <div class="sig-date-row">
            <span class="sig-date-label">Date:</span>
            <div class="sig-date-field"></div>
          </div>
        </div>
        <div class="sig-block">
          <div class="sig-role-label">Client Acceptance</div>
          <div class="sig-line"></div>
          <div class="sig-name">${escapeHtml(config.clientName || config.clientCompany || 'Client')}</div>
          <div class="sig-designation">Authorized Representative</div>
          <div class="sig-date-row">
            <span class="sig-date-label">Date:</span>
            <div class="sig-date-field"></div>
          </div>
        </div>
      </div>
    </div>

    <div data-pdf-section="confidential" class="confidential-badge">
      Confidential – Prepared exclusively for ${escapeHtml(config.clientCompany || config.clientName || 'the recipient')} · © ${year} ${escapeHtml(config.companyName)}. All rights reserved.
    </div>

    <div data-pdf-section="footer" class="pdf-footer">
      <span class="pdf-footer-brand">${escapeHtml(config.companyName)}</span>
      <span>${config.companyWebsite ? escapeHtml(config.companyWebsite) : ''}</span>
      <span>#${config.proposalNumber}</span>
    </div>

  </div>
</body>
</html>`;
};

/* ── Hex to RGB helper ── */
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  } : null;
}

/* ─── Section-based PDF generation using jsPDF + html2canvas ─── */

const renderHtmlInHiddenFrame = (html: string): Promise<HTMLIFrameElement> => {
  return new Promise((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = '794px';
    iframe.style.height = '1123px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(html);
    doc.close();

    iframe.onload = () => {
      setTimeout(() => resolve(iframe), 400);
    };

    setTimeout(() => resolve(iframe), 2500);
  });
};

const generatePdfFromSections = async (config: ProposalPdfConfig, download: boolean): Promise<void> => {
  const html = generateProposalPdfHtml(config);
  const iframe = await renderHtmlInHiddenFrame(html);
  const doc = iframe.contentDocument!;

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const scale = 2;

  // 1. Cover page
  const coverEl = doc.querySelector('[data-pdf-section="cover"]') as HTMLElement;
  if (coverEl) {
    const coverCanvas = await html2canvas(coverEl, {
      scale,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: 794,
      height: 1123,
    });
    pdf.addImage(coverCanvas.toDataURL('image/png'), 'PNG', 0, 0, A4_W, A4_H);
  }

  // 2. Content sections
  const contentSections = Array.from(
    doc.querySelectorAll('.content-wrapper [data-pdf-section]')
  ) as HTMLElement[];

  let currentY = MARGIN;
  let needsNewPage = true;

  for (const section of contentSections) {
    const canvas = await html2canvas(section, {
      scale,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: 794 - 96,
    });

    const widthPx = canvas.width / scale;
    const heightPx = canvas.height / scale;
    const scaleFactor = CONTENT_W / widthPx;
    const heightMM = heightPx * scaleFactor;

    const remaining = A4_H - MARGIN - currentY;

    if (needsNewPage || heightMM > remaining) {
      pdf.addPage();
      currentY = MARGIN;
      needsNewPage = false;
    }

    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', MARGIN, currentY, CONTENT_W, heightMM);
    currentY += heightMM + SECTION_GAP;
  }

  document.body.removeChild(iframe);

  if (download) {
    pdf.save(`Proposal_${config.proposalNumber}_${config.proposalTitle.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30)}.pdf`);
  } else {
    const blob = pdf.output('blob');
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  }
};

export const openProposalPdf = async (config: ProposalPdfConfig): Promise<void> => {
  try {
    await generatePdfFromSections(config, false);
  } catch (err) {
    console.error('PDF generation failed:', err);
    const html = generateProposalPdfHtml(config);
    const w = window.open('', '_blank');
    if (!w) { alert('Please allow popups to generate the PDF'); return; }
    w.document.write(html);
    w.document.close();
  }
};

export const printProposalPdf = async (config: ProposalPdfConfig): Promise<void> => {
  try {
    await generatePdfFromSections(config, true);
  } catch (err) {
    console.error('PDF generation failed:', err);
    const html = generateProposalPdfHtml(config);
    const w = window.open('', '_blank');
    if (!w) { alert('Please allow popups to generate the PDF'); return; }
    w.document.write(html);
    w.document.close();
    w.onload = () => w.print();
  }
};
