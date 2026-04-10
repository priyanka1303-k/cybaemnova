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
  accentColor?: string;
  coverBgColor?: string;
  lineItems?: Array<{ sr_no: number; item_name: string; description: string; quantity: number; unit_price?: number; rate?: number; total_price?: number; total?: number; tax_percent?: number }>;
  deliveryTimeline?: string;
  warrantyDetails?: string;
  installationScope?: string;
  showWatermark?: boolean;
  watermarkText?: string;
  showQrCode?: boolean;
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

/* ── Brand colors (module defaults, overridden via config) ── */
const NAVY = '#0A66C2';
const GOLD = '#DCEEFF';
const LIGHT_BG = '#f8f9fb';

/** Resolve actual brand colors from config, falling back to defaults */
const resolveColors = (config: ProposalPdfConfig) => ({
  navy: config.primaryColor || NAVY,
  gold: config.accentColor || GOLD,
  coverBg: config.coverBgColor || '#FFFFFF',
});

/** Check if a color is white or near-white */
const isWhiteBg = (color: string): boolean => {
  const c = color.toLowerCase().replace(/\s/g, '');
  return c === '#ffffff' || c === '#fff' || c === 'white';
};

/** Darken/lighten a hex color by a percentage (-100 to +100) */
const adjustBrightness = (hex: string, percent: number): string => {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0xff) + Math.round(2.55 * percent)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};

/* ── SVG Icons ── */
const ICONS: Record<string, string> = {
  user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  pricing: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
  deliverables: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
  timeline: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  terms: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
  warranty: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  installation: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  signature: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>`,
  section: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>`,
  scope: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  globe: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  mail: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
  phone: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  heart: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
};

const getSectionIcon = (title: string): string => {
  const lower = title.toLowerCase();
  if (lower.includes('client') || lower.includes('contact')) return ICONS.user;
  if (lower.includes('pric') || lower.includes('budget') || lower.includes('cost') || lower.includes('invest')) return ICONS.pricing;
  if (lower.includes('deliver') || lower.includes('scope') || lower.includes('service')) return ICONS.scope;
  if (lower.includes('timeline') || lower.includes('schedule') || lower.includes('milestone')) return ICONS.timeline;
  if (lower.includes('term') || lower.includes('condition') || lower.includes('agreement')) return ICONS.terms;
  if (lower.includes('warrant') || lower.includes('guarantee') || lower.includes('support')) return ICONS.warranty;
  if (lower.includes('install') || lower.includes('implement') || lower.includes('setup')) return ICONS.installation;
  if (lower.includes('sign')) return ICONS.signature;
  return ICONS.section;
};

/* ─── A4 constants (mm) ─── */
const A4_W = 210;
const A4_H = 297;
const MARGIN_TOP = 20;
const MARGIN_BOTTOM = 20;
const MARGIN_LR = 15;
const CONTENT_W = A4_W - MARGIN_LR * 2;
const HEADER_H = 14;
const FOOTER_H = 16;
const CONTENT_TOP = MARGIN_TOP + HEADER_H;
const CONTENT_BOTTOM = A4_H - MARGIN_BOTTOM - FOOTER_H;
const USABLE_H = CONTENT_BOTTOM - CONTENT_TOP;
const SECTION_GAP = 4;
const PAGE_BREAK_THRESHOLD = 0.50; // Start new page if section > 50% of page and we're past initial area
const MIN_REMAINING_FOR_NEW_SECTION = 45; // mm — don't start a section if less than this remains
const TABLE_HEADER_RESERVE = 20; // mm — minimum space to keep after a table header before page break

/* ─── Decorative corner SVG ─── */
const cornerSvg = (pos: 'tl' | 'tr' | 'bl' | 'br', accentColor = GOLD) => {
  const rotations: Record<string, string> = { tl: '0', tr: '90', br: '180', bl: '270' };
  const positions: Record<string, string> = {
    tl: 'top:0;left:0;', tr: 'top:0;right:0;', bl: 'bottom:0;left:0;', br: 'bottom:0;right:0;'
  };
  return `<div style="position:absolute;${positions[pos]}width:80px;height:80px;overflow:hidden;transform:rotate(${rotations[pos]}deg);opacity:0.25;">
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none"><path d="M0 0h80v4H4v76H0V0z" fill="${accentColor}"/><path d="M0 0h40v2H2v38H0V0z" fill="${accentColor}" opacity="0.5"/></svg>
  </div>`;
};

/* ─── Build the cover page HTML ─── */
const buildCoverHtml = (config: ProposalPdfConfig): string => {
  const dateStr = format(new Date(config.createdAt), 'dd MMMM yyyy');
  const websiteUrl = config.companyWebsite || 'www.cybaemtech.com';
  const { navy: N, gold: G, coverBg: CB } = resolveColors(config);
  const isWhite = isWhiteBg(CB);
  const darkBg1 = isWhite ? '#FFFFFF' : adjustBrightness(CB, -15);
  const darkBg2 = isWhite ? '#FFFFFF' : adjustBrightness(CB, -25);

  // Dynamic colors based on white vs dark cover
  const textPrimary = isWhite ? '#1a1a1a' : '#ffffff';
  const textSecondary = isWhite ? '#6b7280' : 'rgba(255,255,255,0.7)';
  const textMuted = isWhite ? '#9ca3af' : 'rgba(255,255,255,0.4)';
  const textMutedLight = isWhite ? '#9ca3af' : 'rgba(255,255,255,0.5)';
  const borderColor = isWhite ? '#e5e7eb' : 'rgba(255,255,255,0.15)';
  const metaBorder = isWhite ? '#e5e7eb' : 'rgba(255,255,255,0.12)';
  const metaBg = isWhite ? '#f9fafb' : 'rgba(255,255,255,0.04)';
  const metaInnerBorder = isWhite ? '#e5e7eb' : 'rgba(255,255,255,0.1)';
  const footerBorder = isWhite ? '#e5e7eb' : 'rgba(255,255,255,0.08)';
  const footerStrong = isWhite ? '#374151' : 'rgba(255,255,255,0.7)';
  const logoFilter = isWhite ? 'none' : 'brightness(0) invert(1)';
  const accentBadge = isWhite ? N : G;
  const coverBgGradient = isWhite ? '#FFFFFF' : `linear-gradient(160deg, ${CB} 0%, ${darkBg1} 40%, ${darkBg2} 100%)`;
  const accentBarColor = isWhite ? N : G;

  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Plus Jakarta Sans','Inter',-apple-system,sans-serif;width:794px;height:1123px;overflow:hidden;background:#fff;}
.cover{width:794px;height:1123px;display:flex;flex-direction:column;position:relative;overflow:hidden;background:${coverBgGradient};}
.cover-accent-bar{height:5px;background:linear-gradient(90deg,${accentBarColor},${accentBarColor}cc 60%,${accentBarColor}40);flex-shrink:0;}
.cover-header{padding:48px 56px 0;display:flex;justify-content:space-between;align-items:flex-start;position:relative;z-index:2;}
.cover-logo img{max-height:48px;max-width:200px;object-fit:contain;filter:${logoFilter};}
.cover-logo-text{font-size:26px;font-weight:800;color:${isWhite ? N : '#fff'};letter-spacing:-0.5px;}
.cover-date{font-size:10px;color:${textMutedLight};letter-spacing:1px;padding:6px 16px;border:1px solid ${borderColor};border-radius:20px;}
.cover-body{flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 56px;position:relative;z-index:2;}
.cover-badge{display:inline-flex;align-items:center;gap:8px;font-size:9px;text-transform:uppercase;letter-spacing:5px;color:${accentBadge};font-weight:700;margin-bottom:32px;width:fit-content;}
.cover-badge::before{content:'';display:block;width:40px;height:2px;background:${accentBadge};}
.cover-title{font-size:42px;font-weight:900;color:${textPrimary};line-height:1.1;margin-bottom:24px;max-width:520px;letter-spacing:-1.5px;}
.cover-client{font-size:16px;color:${textSecondary};margin-bottom:12px;font-weight:400;}
.cover-client strong{color:${isWhite ? N : G};font-weight:700;}
.cover-company-label{font-size:11px;color:${textMuted};text-transform:uppercase;letter-spacing:2px;margin-bottom:8px;}
.cover-divider{width:60px;height:3px;background:${isWhite ? N : G};border-radius:2px;margin:40px 0;}
.cover-meta-grid{display:flex;gap:0;border:1px solid ${metaBorder};border-radius:12px;overflow:hidden;background:${metaBg};}
.cover-meta-item{padding:20px 28px;border-right:1px solid ${metaInnerBorder};flex:1;}
.cover-meta-item:last-child{border-right:none;}
.cover-meta-label{font-size:8px;text-transform:uppercase;letter-spacing:3px;color:${textMuted};font-weight:600;margin-bottom:8px;}
.cover-meta-value{font-size:14px;font-weight:700;color:${textPrimary};word-wrap:break-word;overflow-wrap:break-word;}
.cover-meta-value.amount{color:${isWhite ? N : G};font-size:16px;}
.cover-footer{padding:36px 56px;display:flex;justify-content:space-between;align-items:center;position:relative;z-index:2;border-top:1px solid ${footerBorder};}
.cover-footer-info{font-size:9px;color:${textMuted};line-height:2;}
.cover-footer-info strong{color:${footerStrong};}
.cover-footer-right{font-size:7px;letter-spacing:3px;text-transform:uppercase;color:${isWhite ? '#9ca3af' : 'rgba(255,255,255,0.3)'};}
${isWhite ? '' : `.cover-glow{position:absolute;top:20%;right:-80px;width:400px;height:400px;border-radius:50%;background:radial-gradient(circle,${G}08 0%,transparent 70%);pointer-events:none;}
.cover-glow2{position:absolute;bottom:-100px;left:-100px;width:500px;height:500px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,0.02) 0%,transparent 70%);pointer-events:none;}
.cover-line{position:absolute;right:56px;top:30%;width:1px;height:250px;background:linear-gradient(180deg,transparent,rgba(255,255,255,0.06),transparent);}`}
</style></head><body>
<div class="cover">
  <div class="cover-accent-bar"></div>
  ${isWhite ? '' : `${cornerSvg('tl', G)}${cornerSvg('tr', G)}${cornerSvg('bl', G)}${cornerSvg('br', G)}`}
  ${isWhite ? '' : '<div class="cover-glow"></div><div class="cover-glow2"></div><div class="cover-line"></div>'}
  <div class="cover-header">
    <div class="cover-logo">
      ${config.companyLogo
        ? `<img src="${config.companyLogo}" alt="${escapeHtml(config.companyName)}" />`
        : `<div class="cover-logo-text">${escapeHtml(config.companyName)}</div>`}
    </div>
    <div class="cover-date">${dateStr}</div>
  </div>
  <div class="cover-body">
    <div class="cover-badge">Business Proposal</div>
    <div class="cover-title">${escapeHtml(config.proposalTitle)}</div>
    ${config.clientCompany || config.clientName
      ? `<div class="cover-client">Prepared for <strong>${escapeHtml(config.clientCompany || config.clientName || '')}</strong></div>`
      : ''}
    <div class="cover-divider"></div>
    <div class="cover-meta-grid">
      <div class="cover-meta-item"><div class="cover-meta-label">Client</div><div class="cover-meta-value">${escapeHtml(config.clientCompany || config.clientName || 'Client')}</div></div>
      <div class="cover-meta-item"><div class="cover-meta-label">Date</div><div class="cover-meta-value">${dateStr}</div></div>
      <div class="cover-meta-item"><div class="cover-meta-label">Reference</div><div class="cover-meta-value">#${config.proposalNumber}</div></div>
      ${config.amount > 0 ? `<div class="cover-meta-item"><div class="cover-meta-label">Investment</div><div class="cover-meta-value amount">${formatAmount(config.amount, config.currency)}</div></div>` : ''}
    </div>
  </div>
  <div class="cover-footer">
    <div class="cover-footer-info">
      <strong>${escapeHtml(config.companyName)}</strong><br/>
      ${websiteUrl}
    </div>
    <div class="cover-footer-right">Confidential &amp; Proprietary</div>
  </div>
</div>
</body></html>`
};

/* ─── Content sections CSS (shared) ─── */
const contentStyles = (primaryColor = NAVY, accentColor = GOLD) => `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&display=swap');
:root{--navy:${primaryColor};--gold:${accentColor};--text-primary:#1a1a2e;--text-secondary:#4b5563;--text-muted:#9ca3af;--border:#e5e7eb;--border-light:#f3f4f6;--bg-card:${LIGHT_BG};--bg-white:#fff;--radius:10px;}
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Plus Jakarta Sans','Inter',-apple-system,sans-serif;color:var(--text-primary);line-height:1.65;font-size:12px;background:#fff;width:680px;}

/* ═══ SECTION SPACING ═══ */
.section{margin-bottom:24px;padding-bottom:6px;page-break-inside:avoid;break-inside:avoid;}
.section-heading{display:flex;align-items:center;gap:12px;margin-bottom:16px;padding-bottom:12px;border-bottom:2px solid var(--border-light);position:relative;page-break-after:avoid;break-after:avoid;}
.section-heading::after{content:'';position:absolute;bottom:-2px;left:0;width:60px;height:2px;background:var(--gold);}
.section-heading h3{font-size:16px;font-weight:700;color:var(--navy);margin:0;letter-spacing:-0.3px;}
.section-icon-circle{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:10px;background:var(--navy);color:#fff;flex-shrink:0;box-shadow:0 2px 8px rgba(26,26,94,0.2);}

/* ═══ CARD / VISUAL BLOCK ═══ */
.card{background:var(--bg-card);padding:18px 22px;border-radius:var(--radius);border:1px solid var(--border-light);font-size:12px;color:var(--text-secondary);line-height:1.75;}
.card p{margin-bottom:10px;text-align:justify;}
.card ul{list-style:none;padding-left:0;margin:10px 0;}
.card li{padding:8px 0 8px 26px;position:relative;border-bottom:1px solid var(--border-light);font-size:12px;color:var(--text-primary);margin-bottom:4px;page-break-inside:avoid;break-inside:avoid;}
.card li:last-child{border-bottom:none;margin-bottom:0;}
.card li::before{content:'';position:absolute;left:6px;top:14px;width:8px;height:8px;border-radius:2px;background:var(--gold);opacity:0.7;transform:rotate(45deg);}
.card ol{list-style:decimal;padding-left:24px;margin:10px 0;}
.card ol li{padding:4px 0;border-bottom:none;}
.card ol li::before{display:none;}
.card h1,.card h2,.card h3{color:var(--text-primary);margin:14px 0 8px;}
.card h1{font-size:17px;font-weight:800;}
.card h2{font-size:15px;font-weight:700;color:var(--navy);}
.card h3{font-size:13px;font-weight:700;}
.card blockquote{border-left:3px solid var(--gold);padding:12px 18px;margin:12px 0;background:rgba(240,192,64,0.06);color:var(--text-secondary);font-style:italic;font-size:11px;border-radius:0 8px 8px 0;}

/* ═══ TABLES ═══ */
.card table{width:100%;border-collapse:collapse;margin:12px 0;font-size:11px;border-radius:8px;overflow:hidden;}
.card table th{background:var(--navy);color:white;padding:10px 14px;text-align:left;font-weight:600;font-size:10px;letter-spacing:0.3px;}
.card table td{padding:10px 14px;border-bottom:1px solid var(--border-light);text-align:left;word-wrap:break-word;}
.card table tr:nth-child(even){background:#f9fafb;}
.card table tr{page-break-inside:avoid;break-inside:avoid;}

/* ═══ RICH CONTENT ═══ */
.rich-content u{text-decoration:underline;}
.rich-content s{text-decoration:line-through;}
.rich-content h1,.rich-content h2,.rich-content h3{margin-top:12px;margin-bottom:6px;color:var(--text-primary);}
.rich-content h1{font-size:17px;font-weight:800;}
.rich-content h2{font-size:15px;font-weight:700;color:var(--navy);}
.rich-content h3{font-size:13px;font-weight:700;}
.rich-content p{margin-bottom:10px;text-align:justify;}
.rich-content ul,.rich-content ol{padding-left:18px;margin:10px 0;}
.rich-content li{margin-bottom:6px;page-break-inside:avoid;break-inside:avoid;}
.rich-content table{width:100%;border-collapse:collapse;table-layout:fixed;margin:12px 0;font-size:11px;border-radius:8px;overflow:hidden;}
.rich-content table th{background:var(--navy);color:white;padding:10px 14px;text-align:left;word-wrap:break-word;font-weight:600;font-size:10px;}
.rich-content table td{padding:10px 14px;border-bottom:1px solid var(--border-light);text-align:left;word-wrap:break-word;}
.rich-content table tr:nth-child(even){background:#f9fafb;}
.rich-content table thead{display:table-header-group;}
.rich-content table tr{page-break-inside:avoid;break-inside:avoid;}
.rich-content blockquote{border-left:3px solid var(--gold);padding-left:14px;margin:10px 0;color:var(--text-secondary);font-style:italic;}
.rich-content img{max-width:100%;height:auto;}

/* ═══ CLIENT DETAILS ═══ */
.client-card{background:linear-gradient(135deg,rgba(26,26,94,0.03),rgba(26,26,94,0.07));border:1px solid rgba(26,26,94,0.12);border-left:4px solid var(--navy);border-radius:var(--radius);padding:22px 26px;margin-bottom:0;page-break-inside:avoid;break-inside:avoid;}
.client-card-header{display:flex;align-items:center;gap:10px;margin-bottom:16px;}
.client-card-icon{color:var(--navy);display:flex;align-items:center;}
.client-card-title{font-size:11px;text-transform:uppercase;letter-spacing:2.5px;color:var(--navy);font-weight:700;}
.client-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px 40px;}
.client-field-label{font-size:8px;text-transform:uppercase;letter-spacing:2px;color:var(--text-muted);margin-bottom:3px;font-weight:600;}
.client-field-value{font-size:13px;font-weight:600;color:var(--text-primary);}

/* ═══ LINE ITEMS TABLE ═══ */
table.line-items{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;margin:14px 0 6px;font-size:11px;border-radius:10px;overflow:hidden;border:1px solid var(--border);box-shadow:0 1px 4px rgba(0,0,0,0.03);}
table.line-items th,table.line-items td{padding:11px 14px;word-wrap:break-word;overflow-wrap:break-word;vertical-align:top;}
table.line-items thead{display:table-header-group;}
table.line-items thead tr{background:linear-gradient(135deg,${primaryColor},${adjustBrightness(primaryColor, 20)});}
table.line-items thead tr th{color:white;}
table.line-items th{font-weight:600;text-align:left;font-size:9px;text-transform:uppercase;letter-spacing:0.8px;}
table.line-items th.col-sr{width:5%;}
table.line-items th.col-item{width:32%;}
table.line-items th.col-qty{width:8%;text-align:center;}
table.line-items th.col-rate{width:18%;text-align:right;}
table.line-items th.col-tax{width:12%;text-align:right;}
table.line-items th.col-total{width:25%;text-align:right;}
table.line-items td.col-qty{text-align:center;}
table.line-items td.col-rate,table.line-items td.col-tax,table.line-items td.col-total{text-align:right;}
table.line-items td.col-total{font-weight:700;color:var(--text-primary);}
table.line-items td.col-item{font-weight:600;color:var(--text-primary);}
table.line-items tr.item-row{border-bottom:none;page-break-inside:avoid;break-inside:avoid;}
table.line-items tr.desc-row{border-bottom:1px solid var(--border-light);page-break-inside:avoid;break-inside:avoid;}
table.line-items tr.desc-row td{padding-top:0;padding-bottom:10px;}
table.line-items td.item-desc{color:var(--text-secondary);font-size:10px;background:var(--bg-card);border-radius:4px;padding:5px 12px;white-space:pre-wrap;line-height:1.5;}
table.line-items tbody tr.item-row:nth-child(4n+1){background:white;}
table.line-items tbody tr.item-row:nth-child(4n+3){background:#fafbfc;}

/* ═══ PRICING SECTION ═══ */
.pricing-box{border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;margin-top:12px;box-shadow:0 2px 8px rgba(0,0,0,0.04);page-break-inside:avoid;break-inside:avoid;}
.pricing-row{display:flex;justify-content:space-between;align-items:center;padding:13px 22px;border-bottom:1px solid var(--border-light);font-size:13px;}
.pricing-row:last-child{border-bottom:none;}
.pricing-row-label{color:var(--text-secondary);font-weight:500;}
.pricing-row-value{font-weight:600;color:var(--text-primary);font-variant-numeric:tabular-nums;}
.pricing-row-discount .pricing-row-label,.pricing-row-discount .pricing-row-value{color:#059669;}
.pricing-total{display:flex;justify-content:space-between;align-items:center;padding:20px 26px;background:linear-gradient(135deg,${primaryColor},${adjustBrightness(primaryColor, 20)});color:#fff;}
.pricing-total-label{font-size:14px;font-weight:700;}
.pricing-total-amount{font-size:28px;font-weight:900;letter-spacing:-0.5px;color:${accentColor};}

/* ═══ TERMS ═══ */
.terms-card{background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);padding:22px 26px;margin-bottom:0;}
.terms-card-header{display:flex;align-items:center;gap:10px;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--border-light);}
.terms-card-title{font-size:14px;font-weight:700;color:var(--navy);border-left:4px solid var(--gold);padding-left:12px;}
.terms-card-icon{color:var(--navy);display:flex;align-items:center;}

/* ═══ SIGNATURES ═══ */
.signature-block{margin-top:0;border-top:2px solid var(--border);padding-top:28px;page-break-inside:avoid;break-inside:avoid;}
.signature-title{display:flex;align-items:center;gap:12px;margin-bottom:28px;}
.signature-title h3{font-size:16px;font-weight:700;color:var(--text-primary);letter-spacing:-0.3px;}
.signature-grid{display:flex;justify-content:space-between;gap:60px;}
.sig-col{flex:1;}
.sig-role-label{font-size:9px;text-transform:uppercase;letter-spacing:2.5px;color:var(--navy);font-weight:700;margin-bottom:20px;}
.sig-line{height:56px;border-bottom:2px solid var(--border);margin-bottom:10px;position:relative;}
.sig-line::after{content:'Sign here';position:absolute;bottom:10px;left:0;font-size:8px;color:var(--text-muted);opacity:0.35;font-style:italic;}
.sig-name{font-size:14px;font-weight:700;color:var(--text-primary);margin-bottom:3px;}
.sig-designation{font-size:11px;color:var(--text-secondary);margin-bottom:14px;}
.sig-date-row{display:flex;align-items:center;gap:10px;margin-top:14px;}
.sig-date-label{font-size:9px;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;font-weight:600;}
.sig-date-line{flex:1;border-bottom:1px solid var(--border);height:18px;max-width:150px;}

/* ═══ CLOSING PAGE ═══ */
.closing-page{text-align:center;padding:48px 0;position:relative;background:linear-gradient(180deg,rgba(26,26,94,0.02),rgba(26,26,94,0.06));border-radius:var(--radius);border:1px solid rgba(26,26,94,0.08);page-break-inside:avoid;break-inside:avoid;}
.closing-page::before{content:'';position:absolute;top:0;left:50%;transform:translateX(-50%);width:60px;height:3px;background:var(--gold);border-radius:2px;}
.closing-thank{font-size:28px;font-weight:800;color:var(--navy);margin:32px 0 12px;letter-spacing:-0.8px;}
.closing-subtitle{font-size:13px;color:var(--text-secondary);margin-bottom:36px;line-height:1.7;max-width:420px;margin-left:auto;margin-right:auto;}
.closing-contact-grid{display:flex;justify-content:center;gap:40px;margin-bottom:32px;flex-wrap:wrap;}
.closing-contact-item{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--text-secondary);}
.closing-contact-item svg{color:var(--navy);flex-shrink:0;}
.closing-contact-item strong{color:var(--text-primary);font-weight:600;}
.closing-divider{width:40px;height:2px;background:var(--gold);margin:28px auto;}
.closing-brand{font-size:10px;color:var(--navy);letter-spacing:2px;text-transform:uppercase;font-weight:700;}
.closing-qr{margin:24px auto 0;text-align:center;}
.closing-qr canvas,.closing-qr svg{margin:0 auto;}
.qr-label{font-size:8px;color:var(--text-muted);margin-top:6px;letter-spacing:0.5px;}

/* ═══ CONFIDENTIAL ═══ */
.confidential-badge{text-align:center;font-size:8px;color:var(--text-muted);margin-top:20px;padding:12px 0;border-top:1px solid var(--border-light);letter-spacing:0.5px;}

/* ═══ PRINT OPTIMIZATION ═══ */
@media print{
  body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .section,.pricing-box,.terms-card,.signature-block,.client-card,.closing-page{page-break-inside:avoid;break-inside:avoid;}
  .section-heading,h1,h2,h3,h4{page-break-after:avoid;break-after:avoid;}
  table.line-items thead{display:table-header-group;}
  .card table thead{display:table-header-group;}
  .rich-content table thead{display:table-header-group;}
  p{orphans:3;widows:3;}
  tr{page-break-inside:avoid;break-inside:avoid;}
}
`;

/* ─── Build a single content section as standalone HTML ─── */
const wrapSectionHtml = (innerHtml: string, primaryColor = NAVY, accentColor = GOLD): string => {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${contentStyles(primaryColor, accentColor)}</style></head><body>${innerHtml}</body></html>`;
};

/* ─── Build header/footer HTML ─── */
const buildHeaderHtml = (config: ProposalPdfConfig): string => {
  const dateStr = format(new Date(config.createdAt), 'dd MMM yyyy');
  const { navy: N, gold: G } = resolveColors(config);
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap');
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Plus Jakarta Sans','Inter',-apple-system,sans-serif;width:680px;background:#fff;}
.hdr{display:flex;justify-content:space-between;align-items:center;padding:0 0 10px;border-bottom:2px solid ${N};}
.hdr::after{content:'';position:absolute;bottom:0;left:0;width:80px;height:2px;background:${G};}
.hdr{position:relative;}
.hdr-left{display:flex;align-items:center;gap:12px;}
.hdr-logo img{max-height:26px;}
.hdr-text{font-size:13pt;font-weight:800;color:${N};letter-spacing:-0.3px;}
.hdr-sep{color:#ddd;font-size:10pt;font-weight:300;}
.hdr-title{font-size:9pt;color:#6b7280;font-weight:500;}
.hdr-ref{font-size:7.5pt;color:#9ca3af;letter-spacing:1px;text-transform:uppercase;font-weight:500;}
</style></head><body>
<div class="hdr">
  <div class="hdr-left">
    ${config.companyLogo ? `<div class="hdr-logo"><img src="${config.companyLogo}"/></div>` : `<div class="hdr-text">${escapeHtml(config.companyName)}</div>`}
    <span class="hdr-sep">|</span>
    <span class="hdr-title">${escapeHtml(config.proposalTitle)}</span>
  </div>
  <div class="hdr-ref">#${config.proposalNumber} · ${dateStr}</div>
</div>
</body></html>`;
};

const buildFooterHtml = (config: ProposalPdfConfig, pageNum: number, totalPages: number): string => {
  const { navy: N, gold: G } = resolveColors(config);
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Plus Jakarta Sans','Inter',-apple-system,sans-serif;width:680px;background:#fff;}
.ftr-wrap{width:680px;padding:0 0 6px;background:#fff;}
.ftr{display:flex;justify-content:space-between;align-items:center;padding:8px 0 4px;border-top:2px solid ${N};font-size:7pt;line-height:1.35;color:#9ca3af;position:relative;}
.ftr::before{content:'';position:absolute;top:0;left:0;width:60px;height:2px;background:${G};}
.ftr-left{display:flex;align-items:center;gap:6px;}
.ftr-brand{font-weight:700;color:${N};}
.ftr-sep{color:#e5e7eb;}
.ftr-contact{font-size:6.5pt;color:#9ca3af;}
.ftr-page{font-weight:600;color:${N};background:rgba(26,26,94,0.06);padding:3px 10px;border-radius:10px;font-size:7pt;}
</style></head><body>
<div class="ftr-wrap">
  <div class="ftr">
    <div class="ftr-left">
      <span class="ftr-brand">${escapeHtml(config.companyName)}</span>
      ${config.companyWebsite ? `<span class="ftr-sep">·</span><span class="ftr-contact">${escapeHtml(config.companyWebsite)}</span>` : ''}
      ${config.companyEmail ? `<span class="ftr-sep">·</span><span class="ftr-contact">${escapeHtml(config.companyEmail)}</span>` : ''}
      ${config.companyPhone ? `<span class="ftr-sep">·</span><span class="ftr-contact">${escapeHtml(config.companyPhone)}</span>` : ''}
    </div>
    <span class="ftr-page">Page ${pageNum} of ${totalPages}</span>
  </div>
</div>
</body></html>`;
};

/* ─── Build content section HTML blocks ─── */
const buildContentSections = (config: ProposalPdfConfig): string[] => {
  const sections: string[] = [];
  const sectionEntries = Object.entries(config.sections).filter(([, v]) => v?.trim());
  const pricingKey = sectionEntries.find(([k]) => k.toLowerCase().includes('pricing') || k.toLowerCase().includes('budget'))?.[0];
  const termsKey = sectionEntries.find(([k]) => k.toLowerCase().includes('terms') || k.toLowerCase().includes('condition'))?.[0];
  const regularSections = sectionEntries.filter(([k]) => k !== pricingKey && k !== termsKey);
  const pricingContent = pricingKey ? config.sections[pricingKey] : '';
  const termsContent = termsKey ? config.sections[termsKey] : '';
  const year = new Date().getFullYear();

  // Client details
  if (config.clientName || config.clientCompany) {
    sections.push(`<div class="client-card">
      <div class="client-card-header"><div class="client-card-icon">${ICONS.user}</div><div class="client-card-title">Client Details</div></div>
      <div class="client-grid">
        ${config.clientName ? `<div><div class="client-field-label">Contact Person</div><div class="client-field-value">${escapeHtml(config.clientName)}</div></div>` : ''}
        ${config.clientCompany ? `<div><div class="client-field-label">Company</div><div class="client-field-value">${escapeHtml(config.clientCompany)}</div></div>` : ''}
        ${config.clientEmail ? `<div><div class="client-field-label">Email</div><div class="client-field-value">${escapeHtml(config.clientEmail)}</div></div>` : ''}
        ${config.clientPhone ? `<div><div class="client-field-label">Phone</div><div class="client-field-value">${escapeHtml(config.clientPhone)}</div></div>` : ''}
        ${config.clientAddress ? `<div style="grid-column:span 2;"><div class="client-field-label">Address</div><div class="client-field-value">${escapeHtml(config.clientAddress)}</div></div>` : ''}
      </div>
    </div>`);
  }

  // Line items table — split into chunks of 8 rows for page-break safety
  if (config.lineItems && config.lineItems.length > 0) {
    const ROWS_PER_CHUNK = 8;
    const items = config.lineItems;
    const totalChunks = Math.ceil(items.length / ROWS_PER_CHUNK);

    for (let chunk = 0; chunk < totalChunks; chunk++) {
      const start = chunk * ROWS_PER_CHUNK;
      const chunkItems = items.slice(start, start + ROWS_PER_CHUNK);
      const isFirst = chunk === 0;
      const isLast = chunk === totalChunks - 1;

      sections.push(`<div class="section">
        ${isFirst ? `<div class="section-heading"><div class="section-icon-circle">${ICONS.pricing}</div><h3>Pricing Details</h3></div>` : `<div style="font-size:9px;color:var(--text-muted);margin-bottom:8px;font-style:italic;">Pricing Details (continued)</div>`}
        <table class="line-items">
          <thead><tr>
            <th class="col-sr">#</th><th class="col-item">Service</th><th class="col-qty">Qty</th>
            <th class="col-rate">Cost</th><th class="col-tax">Tax</th><th class="col-total">Total</th>
          </tr></thead>
          <tbody>
            ${chunkItems.map((item) => {
              const rate = item.rate ?? item.unit_price ?? 0;
              const taxPct = item.tax_percent ?? 0;
              const lineSubtotal = item.quantity * rate;
              const lineTax = lineSubtotal * (taxPct / 100);
              const lineTotal = item.total ?? item.total_price ?? (lineSubtotal + lineTax);
              const descText = (item.description || '').trim();
              return `<tr class="item-row">
                <td class="col-sr">${item.sr_no}</td><td class="col-item">${escapeHtml(item.item_name)}</td>
                <td class="col-qty">${item.quantity}</td><td class="col-rate">${formatAmount(rate, config.currency)}</td>
                <td class="col-tax">${taxPct}%</td><td class="col-total">${formatAmount(lineTotal, config.currency)}</td>
              </tr>${descText ? `<tr class="desc-row"><td></td><td colspan="5" class="item-desc">${escapeHtml(descText)}</td></tr>` : `<tr class="desc-row"><td colspan="6" style="padding:0;border-bottom:1px solid var(--border-light);"></td></tr>`}`;
            }).join('')}
          </tbody>
        </table>
        ${isLast ? '' : '<div style="font-size:8px;text-align:right;color:var(--text-muted);margin-top:4px;">Continued on next page →</div>'}
      </div>`);
    }
  }

  // Delivery timeline
  if (config.deliveryTimeline) {
    sections.push(`<div class="section">
      <div class="section-heading"><div class="section-icon-circle">${ICONS.timeline}</div><h3>Delivery Timeline</h3></div>
      <div class="card rich-content">${config.deliveryTimeline.includes('<') ? config.deliveryTimeline : formatSectionContent(config.deliveryTimeline)}</div>
    </div>`);
  }

  // Warranty
  if (config.warrantyDetails) {
    sections.push(`<div class="section">
      <div class="section-heading"><div class="section-icon-circle">${ICONS.warranty}</div><h3>Warranty Details</h3></div>
      <div class="card rich-content">${config.warrantyDetails.includes('<') ? config.warrantyDetails : formatSectionContent(config.warrantyDetails)}</div>
    </div>`);
  }

  // Installation
  if (config.installationScope) {
    sections.push(`<div class="section">
      <div class="section-heading"><div class="section-icon-circle">${ICONS.installation}</div><h3>Installation Scope</h3></div>
      <div class="card rich-content">${config.installationScope.includes('<') ? config.installationScope : formatSectionContent(config.installationScope)}</div>
    </div>`);
  }

  // Regular custom sections
  for (const [title, content] of regularSections) {
    sections.push(`<div class="section">
      <div class="section-heading"><div class="section-icon-circle">${getSectionIcon(title)}</div><h3>${escapeHtml(title)}</h3></div>
      <div class="card rich-content">${content.includes('<') ? content : formatSectionContent(content)}</div>
    </div>`);
  }

  // Pricing summary
  const hasTax = (config.taxRate || 0) > 0;
  const isInclusive = config.taxMode === 'inclusive';
  const subtotalVal = config.subtotal ?? config.amount;
  const discountVal = config.discountAmount ?? 0;
  const taxAmountVal = config.taxAmount ?? 0;
  const totalVal = config.amount;
  const hasLineItems = config.lineItems && config.lineItems.length > 0;
  const hasAmount = totalVal > 0;
  const hasPricingContent = !!pricingContent?.trim();

  if (hasLineItems || hasAmount || hasPricingContent) {
    const subtotalStr = formatAmount(subtotalVal, config.currency);
    const discountStr = discountVal > 0 ? formatAmount(discountVal, config.currency) : '';
    const taxStr = formatAmount(taxAmountVal, config.currency);
    const totalStr = formatAmount(totalVal, config.currency);
    const amountStr = formatAmount(config.amount, config.currency);
    const taxLabel = isInclusive ? `Tax Included (${config.taxRate || 0}%)` : `GST (${config.taxRate || 0}%)`;

    sections.push(`<div class="section">
      <div class="section-heading"><div class="section-icon-circle">${ICONS.pricing}</div><h3>${pricingKey ? escapeHtml(pricingKey) : 'Pricing Summary'}</h3></div>
      ${hasPricingContent ? `<div class="card rich-content" style="margin-bottom:14px;">${pricingContent!.includes('<') ? pricingContent : formatSectionContent(pricingContent!)}</div>` : ''}
      <div class="pricing-box">
        ${hasTax || discountVal > 0 ? `
        <div class="pricing-row"><span class="pricing-row-label">Subtotal</span><span class="pricing-row-value">${subtotalStr}</span></div>
        ${discountVal > 0 ? `<div class="pricing-row pricing-row-discount"><span class="pricing-row-label">Discount</span><span class="pricing-row-value">-${discountStr}</span></div>` : ''}
        <div class="pricing-row"><span class="pricing-row-label">${taxLabel}</span><span class="pricing-row-value">${taxStr}</span></div>
        <div class="pricing-total"><span class="pricing-total-label">${isInclusive ? 'Total (Incl. Tax)' : 'Grand Total'}</span><span class="pricing-total-amount">${totalStr}</span></div>` : `
        <div class="pricing-total">
          <div><div class="pricing-total-label">Total Investment</div><div style="font-size:8pt;opacity:0.65;text-transform:uppercase;letter-spacing:1.5px;margin-top:3px;">${config.currency}</div></div>
          <div class="pricing-total-amount">${amountStr}</div>
        </div>`}
      </div>
    </div>`);
  }

  // Terms
  if (termsContent) {
    sections.push(`<div class="terms-card">
      <div class="terms-card-header"><div class="terms-card-icon">${ICONS.terms}</div><div class="terms-card-title">${escapeHtml(termsKey || 'Terms & Conditions')}</div></div>
      <div class="card rich-content" style="background:transparent;border:none;box-shadow:none;padding:0;font-size:8.5pt;line-height:1.65;">${termsContent.includes('<') ? termsContent : formatSectionContent(termsContent)}</div>
    </div>`);
  }

  // Signatures
  sections.push(`<div class="signature-block">
    <div class="signature-title"><div class="section-icon-circle">${ICONS.signature}</div><h3>Acceptance & Authorization</h3></div>
    <div class="signature-grid">
      <div class="sig-col">
        <div class="sig-role-label">Authorized Signatory</div>
        <div class="sig-line"></div>
        <div class="sig-name">${escapeHtml(config.companyName)}</div>
        <div class="sig-designation">Authorized Representative</div>
        <div class="sig-date-row"><span class="sig-date-label">Date:</span><div class="sig-date-line"></div></div>
      </div>
      <div class="sig-col">
        <div class="sig-role-label">Client Acceptance</div>
        <div class="sig-line"></div>
        <div class="sig-name">${escapeHtml(config.clientName || config.clientCompany || 'Client')}</div>
        <div class="sig-designation">Authorized Representative</div>
        <div class="sig-date-row"><span class="sig-date-label">Date:</span><div class="sig-date-line"></div></div>
      </div>
    </div>
  </div>`);

  // Closing / Thank You page with QR code
  const qrUrl = config.companyWebsite || '';
  sections.push(`<div class="closing-page">
    <div class="closing-thank">Thank You</div>
    <div class="closing-subtitle">We look forward to the opportunity of working with you. Should you have any questions or require further clarification, please don't hesitate to reach out.</div>
    <div class="closing-contact-grid">
      ${config.companyWebsite ? `<div class="closing-contact-item">${ICONS.globe}<div><strong>Website</strong><br/>${escapeHtml(config.companyWebsite)}</div></div>` : ''}
      ${config.companyEmail ? `<div class="closing-contact-item">${ICONS.mail}<div><strong>Email</strong><br/>${escapeHtml(config.companyEmail)}</div></div>` : ''}
      ${config.companyPhone ? `<div class="closing-contact-item">${ICONS.phone}<div><strong>Phone</strong><br/>${escapeHtml(config.companyPhone)}</div></div>` : ''}
    </div>
    ${config.showQrCode !== false && qrUrl ? `<div class="closing-qr" id="qr-placeholder" data-url="${escapeHtml(qrUrl)}"><div class="qr-label">Scan to visit our website</div></div>` : ''}
    <div class="closing-divider"></div>
    <div class="closing-brand">${escapeHtml(config.companyName)}</div>
  </div>`);

  // Confidential
  sections.push(`<div class="confidential-badge">
    Confidential – Prepared exclusively for ${escapeHtml(config.clientCompany || config.clientName || 'the recipient')} · © ${year} ${escapeHtml(config.companyName)}. All rights reserved.
  </div>`);

  return sections;
};

/* ── Keep legacy export for preview/fallback ── */
export const generateProposalPdfHtml = (config: ProposalPdfConfig): string => {
  const sectionHtmls = buildContentSections(config);
  const dateStr = format(new Date(config.createdAt), 'dd MMM yyyy');
  const { navy: N, gold: G, coverBg: CB } = resolveColors(config);
  const darkBg1 = adjustBrightness(CB, -15);
  const darkBg2 = adjustBrightness(CB, -25);

  const coverHtml = buildCoverHtml(config);
  const coverBodyMatch = coverHtml.match(/<body>([\s\S]*)<\/body>/);
  const coverBody = coverBodyMatch ? coverBodyMatch[1] : '';

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<title>${escapeHtml(config.proposalTitle)} – #${config.proposalNumber}</title>
<style>${contentStyles(N, G)}
.cover{width:794px;height:1123px;display:flex;flex-direction:column;position:relative;overflow:hidden;background:linear-gradient(160deg, ${CB} 0%, ${darkBg1} 40%, ${darkBg2} 100%);}
.cover-accent-bar{height:5px;background:linear-gradient(90deg,${G},${G}cc 60%,${G}40);}
.cover-header{padding:48px 56px 0;display:flex;justify-content:space-between;align-items:flex-start;}
.cover-logo img{max-height:48px;max-width:200px;object-fit:contain;filter:brightness(0) invert(1);}
.cover-logo-text{font-size:26px;font-weight:800;color:#fff;letter-spacing:-0.5px;}
.cover-date{font-size:10px;color:rgba(255,255,255,0.5);letter-spacing:1px;padding:6px 16px;border:1px solid rgba(255,255,255,0.15);border-radius:20px;}
.cover-body{flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 56px;}
.cover-badge{display:inline-flex;align-items:center;gap:8px;font-size:9px;text-transform:uppercase;letter-spacing:5px;color:${G};font-weight:700;margin-bottom:32px;width:fit-content;}
.cover-badge::before{content:'';display:block;width:40px;height:2px;background:${G};}
.cover-title{font-size:42px;font-weight:900;color:#ffffff;line-height:1.1;margin-bottom:24px;max-width:520px;letter-spacing:-1.5px;}
.cover-client{font-size:16px;color:rgba(255,255,255,0.7);margin-bottom:12px;}
.cover-client strong{color:${G};font-weight:700;}
.cover-divider{width:60px;height:3px;background:${G};border-radius:2px;margin:40px 0;}
.cover-meta-grid{display:flex;gap:0;border:1px solid rgba(255,255,255,0.12);border-radius:12px;overflow:hidden;background:rgba(255,255,255,0.04);}
.cover-meta-item{padding:20px 28px;border-right:1px solid rgba(255,255,255,0.1);flex:1;}
.cover-meta-item:last-child{border-right:none;}
.cover-meta-label{font-size:8px;text-transform:uppercase;letter-spacing:3px;color:rgba(255,255,255,0.4);font-weight:600;margin-bottom:8px;}
.cover-meta-value{font-size:14px;font-weight:700;color:#fff;word-wrap:break-word;overflow-wrap:break-word;}
.cover-meta-value.amount{color:${G};font-size:16px;}
.cover-footer{padding:36px 56px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(255,255,255,0.08);}
.cover-footer-info{font-size:9px;color:rgba(255,255,255,0.4);line-height:2;}
.cover-footer-info strong{color:rgba(255,255,255,0.7);}
.cover-footer-right{font-size:7px;letter-spacing:3px;text-transform:uppercase;color:rgba(255,255,255,0.3);}
.cover-glow{position:absolute;top:20%;right:-80px;width:400px;height:400px;border-radius:50%;background:radial-gradient(circle,${G}08 0%,transparent 70%);pointer-events:none;}
.cover-line{position:absolute;right:56px;top:30%;width:1px;height:250px;background:linear-gradient(180deg,transparent,rgba(255,255,255,0.06),transparent);}
.content-wrapper{padding:24px 48px;width:794px;}
.page-header{display:flex;justify-content:space-between;align-items:center;padding:24px 0 14px;border-bottom:2px solid ${N};margin-bottom:24px;position:relative;}
.page-header::after{content:'';position:absolute;bottom:-2px;left:0;width:80px;height:2px;background:${G};}
.page-header-logo img{max-height:28px;}
.page-header-text{font-size:13pt;font-weight:800;color:${N};letter-spacing:-0.3px;}
.page-header-ref{font-size:8pt;color:#9ca3af;letter-spacing:1px;text-transform:uppercase;font-weight:500;}
.pdf-footer{padding:14px 0;margin-top:24px;display:flex;justify-content:space-between;align-items:center;font-size:7.5pt;color:#9ca3af;border-top:2px solid ${N};position:relative;}
.pdf-footer::before{content:'';position:absolute;top:-2px;left:0;width:60px;height:2px;background:${G};}
.pdf-footer-brand{font-weight:700;color:${N};}
@media print{
  body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .section,.pricing-box,.terms-card,.signature-block,.client-card,.closing-page{page-break-inside:avoid;break-inside:avoid;}
  .section-heading,h1,h2,h3,h4{page-break-after:avoid;break-after:avoid;}
  table.line-items thead{display:table-header-group;}
  p{orphans:3;widows:3;}
}
</style></head><body>
${coverBody}
<div class="content-wrapper">
  <div class="page-header">
    <div>${config.companyLogo ? `<div class="page-header-logo"><img src="${config.companyLogo}"/></div>` : `<div class="page-header-text">${escapeHtml(config.companyName)}</div>`}</div>
    <div class="page-header-ref">#${config.proposalNumber} · ${dateStr}</div>
  </div>
  ${sectionHtmls.map(s => `<div style="margin-bottom:22px;">${s}</div>`).join('')}
  <div class="pdf-footer">
    <span class="pdf-footer-brand">${escapeHtml(config.companyName)}</span>
    <span>${config.companyWebsite ? escapeHtml(config.companyWebsite) : ''}</span>
    <span>#${config.proposalNumber}</span>
  </div>
</div>
</body></html>`;
};

/* ── Render HTML string in a hidden iframe and return it ── */
const renderInFrame = (html: string, width = 680): Promise<HTMLIFrameElement> => {
  return new Promise((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = `${width}px`;
    iframe.style.height = '10000px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(html);
    doc.close();

    iframe.onload = () => setTimeout(() => resolve(iframe), 250);
    setTimeout(() => resolve(iframe), 1500);
  });
};

/* ── Capture an element as a canvas ── */
const captureElement = async (el: HTMLElement, width: number, scale = 1.5): Promise<HTMLCanvasElement> => {
  return html2canvas(el, {
    scale,
    useCORS: true,
    backgroundColor: '#ffffff',
    width,
    windowWidth: width,
    logging: false,
  });
};

/* ─── Add watermark to a PDF page ─── */
const addWatermark = (pdf: jsPDF, text: string) => {
  pdf.saveGraphicsState();
  pdf.setGState(new (pdf as any).GState({ opacity: 0.06 }));
  pdf.setFontSize(54);
  pdf.setTextColor(150, 150, 150);
  const centerX = A4_W / 2;
  const centerY = A4_H / 2;
  const angle = -35;
  const rad = (angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  (pdf as any).internal.write(
    `q ${cos.toFixed(4)} ${sin.toFixed(4)} ${(-sin).toFixed(4)} ${cos.toFixed(4)} ${(centerX * 2.835).toFixed(2)} ${((A4_H - centerY) * 2.835).toFixed(2)} cm`
  );
  pdf.text(text, 0, 0, { align: 'center', baseline: 'middle' });
  (pdf as any).internal.write('Q');
  pdf.restoreGraphicsState();
};

/* ─── Multi-page PDF engine with repeating header/footer ─── */
const generatePdfFromSections = async (config: ProposalPdfConfig, download: boolean): Promise<void> => {
  const scale = 1.5; // Reduced from 2x for lighter file size
  const sectionWidth = 680;
  const coverWidth = 794;

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });

  // ── 1. Render cover page ──
  const coverHtml = buildCoverHtml(config);
  const coverFrame = await renderInFrame(coverHtml, coverWidth);
  const coverEl = coverFrame.contentDocument!.body.firstElementChild as HTMLElement;
  if (coverEl) {
    const { coverBg: CB } = resolveColors(config);
    const bgColor = isWhiteBg(CB) ? '#ffffff' : CB;
    const coverCanvas = await html2canvas(coverEl, { scale, useCORS: true, backgroundColor: bgColor, width: coverWidth, height: 1123, logging: false });
    pdf.addImage(coverCanvas.toDataURL('image/jpeg', 0.72), 'JPEG', 0, 0, A4_W, A4_H);
  }
  document.body.removeChild(coverFrame);

  // ── 2. Pre-render header ──
  const headerHtml = buildHeaderHtml(config);
  const headerFrame = await renderInFrame(headerHtml, sectionWidth);
  const headerEl = headerFrame.contentDocument!.body.firstElementChild as HTMLElement;
  const headerCanvas = headerEl ? await captureElement(headerEl, sectionWidth, scale) : null;
  document.body.removeChild(headerFrame);

  // ── 3. Render each content section and measure heights ──
  const sectionHtmls = buildContentSections(config);
  const sectionCanvases: HTMLCanvasElement[] = [];

  for (const sHtml of sectionHtmls) {
    const { navy: N, gold: G } = resolveColors(config);
    const wrappedHtml = wrapSectionHtml(sHtml, N, G);
    const frame = await renderInFrame(wrappedHtml, sectionWidth);
    const bodyEl = frame.contentDocument!.body;
    const targetEl = (bodyEl.firstElementChild as HTMLElement) || bodyEl;
    const canvas = await captureElement(targetEl, sectionWidth, scale);
    sectionCanvases.push(canvas);
    document.body.removeChild(frame);
  }

  // ── 4. Paginate with improved logic ──
  const pxToMm = (px: number) => (px / scale) * (CONTENT_W / sectionWidth);

  interface PageItem { canvas: HTMLCanvasElement; yMM: number; hMM: number; cropTop?: number; cropBottom?: number }
  const pages: PageItem[][] = [];
  let currentPage: PageItem[] = [];
  let cursorY = CONTENT_TOP;

  const pushPage = () => {
    if (currentPage.length > 0) {
      pages.push(currentPage);
      currentPage = [];
      cursorY = CONTENT_TOP;
    }
  };

  for (let i = 0; i < sectionCanvases.length; i++) {
    const canvas = sectionCanvases[i];
    const hMM = pxToMm(canvas.height);
    const remaining = CONTENT_BOTTOM - cursorY;

    // Rule 1: If remaining space is too small for any meaningful content, start new page
    if (currentPage.length > 0 && remaining < MIN_REMAINING_FOR_NEW_SECTION) {
      pushPage();
    }

    // Rule 2: If section is large (>50% of page) and we're not near the top, push to new page
    if (currentPage.length > 0 && hMM > USABLE_H * PAGE_BREAK_THRESHOLD && cursorY > CONTENT_TOP + 15) {
      pushPage();
    }

    const spaceAvailable = CONTENT_BOTTOM - cursorY;

    if (hMM <= spaceAvailable) {
      // Fits on current page
      currentPage.push({ canvas, yMM: cursorY, hMM });
      cursorY += hMM + SECTION_GAP;
    } else if (hMM > USABLE_H) {
      // Oversized section: slice across multiple pages with overlap guard
      if (currentPage.length > 0) pushPage();

      let remainingH = hMM;
      let cropTopMM = 0;
      const SLICE_OVERLAP = 1; // 1mm overlap to prevent hairline gaps

      while (remainingH > 0) {
        const sliceH = Math.min(remainingH, USABLE_H);
        currentPage.push({
          canvas,
          yMM: CONTENT_TOP,
          hMM: sliceH,
          cropTop: cropTopMM,
          cropBottom: Math.min(cropTopMM + sliceH + SLICE_OVERLAP, hMM),
        });
        cropTopMM += sliceH;
        remainingH -= sliceH;

        if (remainingH > 0) {
          pushPage();
        }
      }
      // Update cursorY to end of last slice
      const lastItem = currentPage[currentPage.length - 1];
      cursorY = lastItem ? lastItem.yMM + lastItem.hMM + SECTION_GAP : CONTENT_TOP;
    } else {
      // Section fits on a full page but not remaining space - move to next page
      pushPage();
      currentPage = [{ canvas, yMM: CONTENT_TOP, hMM }];
      cursorY = CONTENT_TOP + hMM + SECTION_GAP;
    }
  }
  if (currentPage.length > 0) pages.push(currentPage);

  const totalPages = pages.length + 1;

  // ── 5. Pre-render all footers ──
  const footerCanvases: HTMLCanvasElement[] = [];
  for (let p = 0; p < pages.length; p++) {
    const footerHtml = buildFooterHtml(config, p + 2, totalPages);
    const footerFrame = await renderInFrame(footerHtml, sectionWidth);
    const footerEl = footerFrame.contentDocument!.body.firstElementChild as HTMLElement;
    const fCanvas = footerEl ? await captureElement(footerEl, sectionWidth, scale) : null;
    footerCanvases.push(fCanvas!);
    document.body.removeChild(footerFrame);
  }

  // ── 6. Render each content page ──
  const watermarkText = config.showWatermark ? (config.watermarkText || 'DRAFT') : '';

  for (let p = 0; p < pages.length; p++) {
    pdf.addPage();

    // Add watermark if enabled
    if (watermarkText) {
      try { addWatermark(pdf, watermarkText); } catch { /* watermark is non-critical */ }
    }

    if (headerCanvas) {
      const hdrHMM = pxToMm(headerCanvas.height);
      pdf.addImage(headerCanvas.toDataURL('image/png'), 'PNG', MARGIN_LR, MARGIN_TOP, CONTENT_W, hdrHMM);
    }

    for (const item of pages[p]) {
      if (item.cropTop !== undefined && item.cropBottom !== undefined) {
        const srcCanvas = item.canvas;
        const srcH = srcCanvas.height;
        const totalHMM = pxToMm(srcH);
        const cropTopRatio = item.cropTop / totalHMM;
        const cropBottomRatio = item.cropBottom / totalHMM;
        const srcYPx = Math.round(cropTopRatio * srcH);
        const srcHPx = Math.round((cropBottomRatio - cropTopRatio) * srcH);

        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = srcCanvas.width;
        sliceCanvas.height = srcHPx;
        const ctx = sliceCanvas.getContext('2d')!;
        ctx.drawImage(srcCanvas, 0, srcYPx, srcCanvas.width, srcHPx, 0, 0, srcCanvas.width, srcHPx);

        const imgData = sliceCanvas.toDataURL('image/jpeg', 0.7);
        pdf.addImage(imgData, 'JPEG', MARGIN_LR, item.yMM, CONTENT_W, item.hMM);
      } else {
        const imgData = item.canvas.toDataURL('image/jpeg', 0.7);
        pdf.addImage(imgData, 'JPEG', MARGIN_LR, item.yMM, CONTENT_W, item.hMM);
      }
    }

    const ftrCanvas = footerCanvases[p];
    if (ftrCanvas) {
      const ftrHMM = pxToMm(ftrCanvas.height);
      const footerY = A4_H - MARGIN_BOTTOM - ftrHMM;
      pdf.addImage(ftrCanvas.toDataURL('image/png'), 'PNG', MARGIN_LR, footerY, CONTENT_W, ftrHMM);
    }
  }

  // ── 7. Output ──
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
