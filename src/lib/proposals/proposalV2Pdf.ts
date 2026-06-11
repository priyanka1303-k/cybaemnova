// Proposal v2 — branded PDF engine (jsPDF). Cover, banner, sections, items, phases, totals, signature block, QR.
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { getTemplateConfig } from './templates';

interface SectionRow { section_key: string; title: string; content: any; }
interface LineItem { name: string; description?: string; category?: string; quantity: number; unit_price: number; discount_percent?: number; tax_percent?: number; line_total: number; recurring?: boolean; }
interface PhaseRow { phase_name: string; description?: string; duration_days?: number; start_offset_days?: number; }

export interface ProposalV2PdfData {
  proposal: any;
  sections: SectionRow[];
  line_items: LineItem[];
  phases: PhaseRow[];
  brand?: {
    name?: string;
    logo_url?: string | null;
    primary_color?: string;
    footer_text?: string | null;
    support_email?: string | null;
    website?: string | null;
  };
  shareUrl?: string;
}

const hexToRgb = (hex: string): [number, number, number] => {
  const m = hex.replace('#', '').match(/.{2}/g);
  return m ? [parseInt(m[0], 16), parseInt(m[1], 16), parseInt(m[2], 16)] : [79, 70, 229];
};

const loadImage = async (url: string): Promise<{ data: string; format: 'PNG' | 'JPEG'; w: number; h: number } | null> => {
  // Try fetch->blob->dataURL first (works for same-origin & CORS-enabled), then fall back to <img crossOrigin>.
  const toDataURLFromImg = () =>
    new Promise<{ data: string; format: 'PNG' | 'JPEG'; w: number; h: number } | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 256;
          canvas.height = img.naturalHeight || 256;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0);
          resolve({ data: canvas.toDataURL('image/png'), format: 'PNG', w: canvas.width, h: canvas.height });
        } catch { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  try {
    const r = await fetch(url, { mode: 'cors' });
    if (!r.ok) return await toDataURLFromImg();
    const blob = await r.blob();
    const dataUrl = await new Promise<string>((res, rej) => {
      const fr = new FileReader();
      fr.onloadend = () => res(fr.result as string);
      fr.onerror = rej;
      fr.readAsDataURL(blob);
    });
    // Need natural size for aspect ratio
    const dims = await new Promise<{ w: number; h: number }>((res) => {
      const im = new Image();
      im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight });
      im.onerror = () => res({ w: 256, h: 256 });
      im.src = dataUrl;
    });
    const fmt: 'PNG' | 'JPEG' = blob.type.includes('jpeg') || blob.type.includes('jpg') ? 'JPEG' : 'PNG';
    return { data: dataUrl, format: fmt, w: dims.w, h: dims.h };
  } catch {
    return await toDataURLFromImg();
  }
};

const fmtMoney = (n: number, ccy: string) =>
  `${ccy} ${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const addPageFrame = (doc: jsPDF, accent: [number, number, number], brandName: string, footerNote: string, pageNo: number, totalNoLabel: string) => {
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  // top accent bar
  doc.setFillColor(...accent);
  doc.rect(0, 0, w, 6, 'F');
  // footer
  doc.setDrawColor(...accent);
  doc.setLineWidth(0.3);
  doc.line(15, h - 14, w - 15, h - 14);
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.setFont('helvetica', 'normal');
  doc.text(`${brandName} · ${footerNote}`, 15, h - 8);
  doc.text(`Page ${pageNo} · ${totalNoLabel}`, w - 15, h - 8, { align: 'right' });
};

export async function generateProposalV2Pdf(data: ProposalV2PdfData): Promise<jsPDF> {
  const { proposal, sections, line_items, phases, brand = {}, shareUrl } = data;
  const tpl = getTemplateConfig(proposal.template);
  const accent = hexToRgb(brand.primary_color || tpl.accent);
  const brandName = brand.name || 'Your Company';
  const footerNote = brand.footer_text || tpl.footerNote;

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // ============ COVER PAGE — clean, logo-forward, premium ============
  // White canvas
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, w, h, 'F');
  // Top accent band (thin)
  doc.setFillColor(...accent);
  doc.rect(0, 0, w, 4, 'F');
  // Bottom accent band (full color, ~38% of page)
  const bandTop = h * 0.62;
  doc.setFillColor(...accent);
  doc.rect(0, bandTop, w, h - bandTop, 'F');
  // Left vertical accent rule
  doc.setFillColor(...accent);
  doc.rect(15, 25, 1.2, bandTop - 50, 'F');

  // Logo (preserve aspect ratio, max box 60x30)
  let logoBottomY = 35;
  if (brand.logo_url) {
    const img = await loadImage(brand.logo_url);
    if (img) {
      try {
        const maxW = 55, maxH = 28;
        const ratio = img.w / img.h;
        let lw = maxW, lh = maxW / ratio;
        if (lh > maxH) { lh = maxH; lw = maxH * ratio; }
        doc.addImage(img.data, img.format, 22, 22, lw, lh);
        logoBottomY = 22 + lh + 6;
      } catch {}
    }
  }

  // Brand name (right of logo / under accent rule)
  doc.setTextColor(...accent);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(brandName.toUpperCase(), 22, logoBottomY + 3, { charSpace: 0.6 });

  // Tagline label
  doc.setTextColor(120, 120, 120);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(tpl.tagline.toUpperCase(), 22, bandTop - 28, { charSpace: 1 });

  // Title — bold, dark
  doc.setTextColor(30, 30, 35);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  const titleLines = doc.splitTextToSize(proposal.title || 'Business Proposal', w - 44);
  doc.text(titleLines, 22, bandTop - 14);

  // Bottom accent band — white text
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('PREPARED FOR', 22, bandTop + 14, { charSpace: 1 });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(proposal.client_company || proposal.prepared_for || '—', 22, bandTop + 22);
  if (proposal.client_contact_name) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Attn: ${proposal.client_contact_name}`, 22, bandTop + 29);
  }

  // Proposal meta (bottom-left of band)
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`Proposal #${proposal.proposal_number}  ·  Version ${proposal.version_number}`, 22, h - 18);
  doc.text(
    `Issued ${new Date(proposal.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}` +
      (proposal.valid_until
        ? `  ·  Valid until ${new Date(proposal.valid_until).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
        : ''),
    22, h - 12
  );

  // QR for share link
  if (shareUrl) {
    try {
      const qrDataUrl = await QRCode.toDataURL(shareUrl, { width: 240, margin: 0, color: { dark: '#FFFFFF', light: '#00000000' } });
      doc.addImage(qrDataUrl, 'PNG', w - 45, h - 45, 28, 28);
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7);
      doc.text('Scan to view online', w - 31, h - 13, { align: 'center' });
    } catch {}
  }

  // ============ CONTENT PAGES ============
  let y = 25;
  const newPage = () => { doc.addPage(); y = 25; };
  const ensureSpace = (need: number) => { if (y + need > h - 25) newPage(); };
  const totalLabel = `Proposal #${proposal.proposal_number}`;

  doc.addPage();
  y = 30;

  // Executive banner
  doc.setFillColor(...accent);
  doc.rect(15, y - 5, w - 30, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'italic');
  const bannerLines = doc.splitTextToSize(`"${tpl.banner}"`, w - 40);
  doc.text(bannerLines, 20, y + 3);
  y += 25;

  // Client + Prepared by table
  doc.setTextColor(40, 40, 40);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Proposal Details', 15, y); y += 5;
  autoTable(doc, {
    startY: y,
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 1.5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 35 }, 1: { cellWidth: 60 }, 2: { fontStyle: 'bold', cellWidth: 35 }, 3: { cellWidth: 50 } },
    body: [
      ['Client', proposal.client_company || '—', 'Industry', proposal.client_industry || '—'],
      ['Contact', proposal.client_contact_name || '—', 'Email', proposal.client_email || '—'],
      ['Mobile', proposal.client_mobile || '—', 'Currency', proposal.currency],
      ['Template', tpl.label, 'Valid Until', proposal.valid_until ? new Date(proposal.valid_until).toLocaleDateString() : '—'],
    ],
  });
  y = (doc as any).lastAutoTable.finalY + 8;

  // Sections
  for (const sec of sections) {
    if (!sec.content || (!sec.content.body && !sec.content.bullets?.length)) continue;
    ensureSpace(30);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...accent);
    doc.text(sec.title || sec.section_key, 15, y);
    doc.setDrawColor(...accent);
    doc.setLineWidth(0.6);
    doc.line(15, y + 1.5, 15 + doc.getTextWidth(sec.title || sec.section_key), y + 1.5);
    y += 7;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(50, 50, 50);
    if (sec.content.body) {
      const lines = doc.splitTextToSize(String(sec.content.body), w - 30);
      for (const ln of lines) { ensureSpace(5); doc.text(ln, 15, y); y += 4.5; }
    }
    if (Array.isArray(sec.content.bullets)) {
      y += 2;
      for (const b of sec.content.bullets) {
        const lines = doc.splitTextToSize(`•  ${b}`, w - 35);
        for (const ln of lines) { ensureSpace(5); doc.text(ln, 18, y); y += 4.5; }
      }
    }
    y += 6;
  }

  // Products & Services
  if (line_items.length) {
    ensureSpace(40);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...accent);
    doc.text('Products & Services', 15, y); y += 5;
    autoTable(doc, {
      startY: y,
      head: [['#', 'Item', 'Qty', 'Unit Price', 'Disc %', 'Tax %', 'Total']],
      body: line_items.map((it, i) => [
        String(i + 1),
        `${it.name}${it.recurring ? ' (recurring)' : ''}${it.description ? `\n${it.description}` : ''}`,
        String(it.quantity),
        fmtMoney(it.unit_price, proposal.currency),
        `${it.discount_percent || 0}%`,
        `${it.tax_percent || 0}%`,
        fmtMoney(it.line_total, proposal.currency),
      ]),
      headStyles: { fillColor: accent, textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8.5, cellPadding: 2 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: { 0: { cellWidth: 8 }, 2: { halign: 'right', cellWidth: 12 }, 3: { halign: 'right' }, 4: { halign: 'right', cellWidth: 14 }, 5: { halign: 'right', cellWidth: 14 }, 6: { halign: 'right', fontStyle: 'bold' } },
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // Phases / Timeline
  if (phases.length) {
    ensureSpace(40);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...accent);
    doc.text('Project Timeline', 15, y); y += 5;
    autoTable(doc, {
      startY: y,
      head: [['Phase', 'Description', 'Start (D+)', 'Duration']],
      body: phases.map((p) => [
        p.phase_name,
        p.description || '—',
        `Day ${p.start_offset_days || 0}`,
        `${p.duration_days || 0} days`,
      ]),
      headStyles: { fillColor: accent, textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8.5, cellPadding: 2 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // Pricing summary card
  ensureSpace(50);
  const sub = Number(proposal.subtotal || line_items.reduce((s, i) => s + Number(i.line_total || 0), 0));
  const disc = Number(proposal.discount || 0);
  const tax = Number(proposal.tax || 0);
  const total = Number(proposal.total_amount || (sub - disc + tax));
  const recurring = Number(proposal.recurring_amount || 0);

  doc.setFillColor(248, 250, 252);
  doc.rect(w - 90, y, 75, 40, 'F');
  doc.setDrawColor(...accent);
  doc.setLineWidth(0.4);
  doc.rect(w - 90, y, 75, 40);
  doc.setFontSize(9);
  doc.setTextColor(80, 80, 80);
  doc.setFont('helvetica', 'normal');
  doc.text('Subtotal', w - 87, y + 6);
  doc.text(fmtMoney(sub, proposal.currency), w - 18, y + 6, { align: 'right' });
  doc.text('Discount', w - 87, y + 12);
  doc.text(`- ${fmtMoney(disc, proposal.currency)}`, w - 18, y + 12, { align: 'right' });
  doc.text('Tax', w - 87, y + 18);
  doc.text(fmtMoney(tax, proposal.currency), w - 18, y + 18, { align: 'right' });
  doc.setDrawColor(200, 200, 200);
  doc.line(w - 87, y + 22, w - 18, y + 22);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...accent);
  doc.text('Total Investment', w - 87, y + 30);
  doc.text(fmtMoney(total, proposal.currency), w - 18, y + 30, { align: 'right' });
  if (recurring > 0) {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text(`+ ${fmtMoney(recurring, proposal.currency)} recurring`, w - 18, y + 36, { align: 'right' });
  }
  y += 50;

  // Signature block
  ensureSpace(45);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...accent);
  doc.text('Acceptance & Signatures', 15, y); y += 8;

  const sigW = (w - 40) / 2;
  doc.setDrawColor(180, 180, 180);
  doc.line(15, y + 18, 15 + sigW, y + 18);
  doc.line(15 + sigW + 10, y + 18, w - 15, y + 18);
  doc.setFontSize(9);
  doc.setTextColor(80, 80, 80);
  doc.setFont('helvetica', 'normal');
  doc.text('For Customer', 15, y + 23);
  doc.text(proposal.client_company || '', 15, y + 28);
  doc.text('Name / Signature / Date', 15, y + 33);

  doc.text(`For ${brandName}`, 15 + sigW + 10, y + 23);
  doc.text('Authorised Signatory', 15 + sigW + 10, y + 28);
  doc.text('Name / Signature / Date', 15 + sigW + 10, y + 33);

  // Apply frame on every non-cover page
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let p = 2; p <= pageCount; p++) {
    doc.setPage(p);
    addPageFrame(doc, accent, brandName, footerNote, p - 1, totalLabel);
  }

  return doc;
}

export async function downloadProposalV2Pdf(data: ProposalV2PdfData) {
  const doc = await generateProposalV2Pdf(data);
  doc.save(`Proposal-${data.proposal.proposal_number}-${(data.proposal.client_company || 'client').replace(/[^A-Za-z0-9]/g, '_')}.pdf`);
}
