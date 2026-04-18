// Multi-format exporters for agreements (PDF / DOCX / HTML / TXT) with page setup options.
import { saveAs } from 'file-saver';
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  PageOrientation, Footer, Header, PageNumber,
} from 'docx';
import type { Agreement, AgreementSection } from '@/hooks/useAgreements';
import type { CompanyProfile } from '@/hooks/useCompanyProfile';
import { resolveCompanyAddress } from '@/hooks/useCompanyProfile';
import { renderTemplate } from './renderTemplate';
import { buildAgreementVariables, generateAgreementPdf } from './generatePdf';

export type PageSize = 'A4' | 'Letter' | 'Legal';
export type Orientation = 'portrait' | 'landscape';
export type MarginPreset = 'narrow' | 'normal' | 'wide' | 'custom';
export type ExportFormat = 'pdf' | 'docx' | 'html' | 'txt';

export interface PageSetup {
  size: PageSize;
  orientation: Orientation;
  marginPreset: MarginPreset;
  // Margins in millimeters (always stored in mm internally)
  margins: { top: number; right: number; bottom: number; left: number };
}

export const PAGE_SIZES: Record<PageSize, { label: string; mm: { w: number; h: number } }> = {
  A4:     { label: 'A4 (210 × 297 mm)',    mm: { w: 210,   h: 297   } },
  Letter: { label: 'US Letter (8.5 × 11")', mm: { w: 215.9, h: 279.4 } },
  Legal:  { label: 'US Legal (8.5 × 14")',  mm: { w: 215.9, h: 355.6 } },
};

export const MARGIN_PRESETS: Record<Exclude<MarginPreset, 'custom'>, PageSetup['margins']> = {
  narrow: { top: 12, right: 12, bottom: 12, left: 12 },
  normal: { top: 20, right: 20, bottom: 20, left: 20 },
  wide:   { top: 30, right: 30, bottom: 30, left: 30 },
};

export const DEFAULT_PAGE_SETUP: PageSetup = {
  size: 'A4',
  orientation: 'portrait',
  marginPreset: 'normal',
  margins: { ...MARGIN_PRESETS.normal },
};

// ---------- Helpers ----------
function safeFilename(s: string): string {
  return (s || 'Agreement')
    .replace(/[^\w\-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 120);
}

function buildBaseFilename(agreement: Agreement): string {
  const cp = agreement.counterparty_name || agreement.counterparty_legal_name || 'Counterparty';
  return safeFilename(`${cp}_${agreement.agreement_number}`);
}

function mmToTwips(mm: number): number {
  // 1 mm = 56.6929 twips
  return Math.round(mm * 56.6929);
}

// ---------- PDF (existing engine, with overridden page setup) ----------
export function exportPdf(opts: {
  agreement: Agreement;
  sections: AgreementSection[];
  company?: CompanyProfile | null;
  pageSetup: PageSetup;
  signers?: any[];
}) {
  generateAgreementPdf({
    agreement: opts.agreement,
    sections: opts.sections,
    company: opts.company,
    signers: opts.signers,
    pageSetup: opts.pageSetup,
  } as any);
}

// ---------- DOCX ----------
export async function exportDocx(opts: {
  agreement: Agreement;
  sections: AgreementSection[];
  company?: CompanyProfile | null;
  pageSetup: PageSetup;
}) {
  const { agreement, sections, company, pageSetup } = opts;
  const variables = buildAgreementVariables(agreement, company || null);
  const companyName = company?.legal_name || company?.company_name || 'Your Company';
  const companyAddress = resolveCompanyAddress(company || undefined);

  const sizeMm = PAGE_SIZES[pageSetup.size].mm;
  const isLandscape = pageSetup.orientation === 'landscape';
  // docx-js: pass portrait dims and let orientation flag swap them.
  const pageW = mmToTwips(sizeMm.w);
  const pageH = mmToTwips(sizeMm.h);

  const main = sections.filter(s => !s.is_annexure);
  const annex = sections.filter(s => s.is_annexure);

  const renderBodyParagraphs = (raw: string): Paragraph[] => {
    const text = renderTemplate(raw || '', variables);
    const lines = text.split('\n');
    const out: Paragraph[] = [];
    for (const line of lines) {
      const t = line.trim();
      if (!t) {
        out.push(new Paragraph({ children: [new TextRun('')] }));
        continue;
      }
      if (t.startsWith('- ') || t.startsWith('* ')) {
        out.push(new Paragraph({
          bullet: { level: 0 },
          children: [new TextRun(stripMd(t.slice(2)))],
        }));
        continue;
      }
      if (t.startsWith('|') && t.endsWith('|')) {
        // Render table rows as plain pipe-separated text (compact)
        out.push(new Paragraph({ children: [new TextRun({ text: stripMd(t), font: 'Consolas', size: 18 })] }));
        continue;
      }
      out.push(new Paragraph({
        children: parseInline(t),
        spacing: { after: 120 },
        alignment: AlignmentType.JUSTIFIED,
      }));
    }
    return out;
  };

  const sectionParagraphs: Paragraph[] = [];
  // Title block
  sectionParagraphs.push(new Paragraph({
    children: [new TextRun({ text: agreement.title, bold: true, size: 36 })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 120 },
  }));
  sectionParagraphs.push(new Paragraph({
    children: [new TextRun({ text: agreement.agreement_number, color: '4338CA', bold: true, size: 22 })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 360 },
  }));
  sectionParagraphs.push(new Paragraph({
    children: [
      new TextRun({ text: 'Between ', italics: true, color: '64748B' }),
      new TextRun({ text: companyName, bold: true }),
      new TextRun({ text: ' and ', italics: true, color: '64748B' }),
      new TextRun({ text: agreement.counterparty_legal_name || agreement.counterparty_name || '—', bold: true }),
    ],
    alignment: AlignmentType.CENTER,
    spacing: { after: 360 },
  }));

  main.forEach((s, idx) => {
    sectionParagraphs.push(new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [new TextRun({ text: `${idx + 1}.0  ${s.section_title}`, bold: true, size: 26 })],
      spacing: { before: 360, after: 160 },
    }));
    sectionParagraphs.push(...renderBodyParagraphs(s.section_body));
  });

  if (annex.length > 0) {
    sectionParagraphs.push(new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: 'Annexures', bold: true, size: 32 })],
      spacing: { before: 480, after: 240 },
      pageBreakBefore: true,
    }));
    annex.forEach((s, i) => {
      sectionParagraphs.push(new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: `${String.fromCharCode(65 + i)}. ${s.section_title}`, bold: true, size: 26 })],
        spacing: { before: 360, after: 160 },
      }));
      sectionParagraphs.push(...renderBodyParagraphs(s.section_body));
    });
  }

  const doc = new Document({
    creator: companyName,
    title: agreement.title,
    description: agreement.agreement_number,
    styles: {
      default: { document: { run: { font: 'Calibri', size: 22 } } },
    },
    sections: [{
      properties: {
        page: {
          size: {
            width: pageW,
            height: pageH,
            orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
          },
          margin: {
            top: mmToTwips(pageSetup.margins.top),
            right: mmToTwips(pageSetup.margins.right),
            bottom: mmToTwips(pageSetup.margins.bottom),
            left: mmToTwips(pageSetup.margins.left),
          },
        },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            children: [
              new TextRun({ text: companyName, bold: true, size: 18, color: '0F172A' }),
              new TextRun({ text: '   •   ', color: 'CBD5E1', size: 18 }),
              new TextRun({ text: agreement.agreement_number, color: '64748B', size: 18 }),
            ],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: companyAddress || '', size: 16, color: '94A3B8' }),
              new TextRun({ text: '   •   Page ', size: 16, color: '94A3B8' }),
              new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '94A3B8' }),
              new TextRun({ text: ' of ', size: 16, color: '94A3B8' }),
              new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '94A3B8' }),
            ],
          })],
        }),
      },
      children: sectionParagraphs,
    }],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `${buildBaseFilename(agreement)}.docx`);
}

function stripMd(s: string): string {
  return s.replace(/\*\*(.+?)\*\*/g, '$1');
}
function parseInline(s: string): TextRun[] {
  const parts: TextRun[] = [];
  const regex = /\*\*(.+?)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(s)) !== null) {
    if (m.index > last) parts.push(new TextRun(s.slice(last, m.index)));
    parts.push(new TextRun({ text: m[1], bold: true }));
    last = m.index + m[0].length;
  }
  if (last < s.length) parts.push(new TextRun(s.slice(last)));
  return parts.length ? parts : [new TextRun(s)];
}

// ---------- HTML ----------
export function exportHtml(opts: {
  agreement: Agreement;
  sections: AgreementSection[];
  company?: CompanyProfile | null;
  pageSetup: PageSetup;
}) {
  const { agreement, sections, company, pageSetup } = opts;
  const variables = buildAgreementVariables(agreement, company || null);
  const companyName = company?.legal_name || company?.company_name || 'Your Company';
  const sizeMm = PAGE_SIZES[pageSetup.size].mm;
  const w = pageSetup.orientation === 'landscape' ? sizeMm.h : sizeMm.w;

  const sectionsHtml = sections.map((s, idx) => {
    const body = renderTemplate(s.section_body || '', variables)
      .split('\n')
      .map(line => {
        const t = line.trim();
        if (!t) return '';
        if (t.startsWith('- ') || t.startsWith('* ')) return `<li>${esc(t.slice(2))}</li>`;
        return `<p>${esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p>`;
      })
      .join('\n');
    return `<section class="clause"><h2>${idx + 1}.0 ${esc(s.section_title)}</h2><div class="body">${body}</div></section>`;
  }).join('\n');

  const html = `<!doctype html><html><head><meta charset="utf-8"/><title>${esc(agreement.title)}</title>
<style>
  body { font-family: 'Inter', system-ui, sans-serif; color: #0f172a; line-height: 1.65; max-width: ${w}mm; margin: ${pageSetup.margins.top}mm auto ${pageSetup.margins.bottom}mm; padding: 0 ${pageSetup.margins.left}mm; }
  h1 { font-size: 28px; margin-bottom: 4px; }
  .sub { color: #64748b; margin-bottom: 24px; }
  h2 { font-size: 16px; margin-top: 28px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0; }
  p { text-align: justify; margin: 0 0 10px; }
</style></head><body>
  <h1>${esc(agreement.title)}</h1>
  <div class="sub">${esc(agreement.agreement_number)} · ${esc(companyName)} &amp; ${esc(agreement.counterparty_legal_name || agreement.counterparty_name || '—')}</div>
  ${sectionsHtml}
</body></html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  saveAs(blob, `${buildBaseFilename(agreement)}.html`);
}

function esc(s: string) { return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

// ---------- Plain text ----------
export function exportTxt(opts: {
  agreement: Agreement;
  sections: AgreementSection[];
  company?: CompanyProfile | null;
}) {
  const { agreement, sections, company } = opts;
  const variables = buildAgreementVariables(agreement, company || null);
  const companyName = company?.legal_name || company?.company_name || 'Your Company';
  const lines: string[] = [];
  lines.push(agreement.title.toUpperCase());
  lines.push(agreement.agreement_number);
  lines.push('Between: ' + companyName);
  lines.push('And:     ' + (agreement.counterparty_legal_name || agreement.counterparty_name || '—'));
  lines.push(''.padEnd(72, '='));
  lines.push('');
  sections.forEach((s, idx) => {
    lines.push(`${idx + 1}.0  ${s.section_title.toUpperCase()}`);
    lines.push(''.padEnd(s.section_title.length + 6, '-'));
    lines.push(renderTemplate(s.section_body || '', variables).replace(/\*\*/g, ''));
    lines.push('');
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  saveAs(blob, `${buildBaseFilename(opts.agreement)}.txt`);
}
