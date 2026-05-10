/**
 * Branded PDF helpers — apply brand logo, colors, footer, watermark to jsPDF docs.
 * Use after constructing the PDF body to wrap it with brand identity.
 */
import type { jsPDF } from 'jspdf';

export interface BrandPdfTheme {
  name?: string;
  logo_url?: string | null;
  primary_color?: string;
  secondary_color?: string;
  footer_text?: string | null;
  support_email?: string | null;
}

function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m) return [0, 0, 0];
  return [parseInt(m[0], 16), parseInt(m[1], 16), parseInt(m[2], 16)];
}

async function loadImageDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { mode: 'cors' });
    const blob = await res.blob();
    return await new Promise(resolve => {
      const r = new FileReader();
      r.onloadend = () => resolve(r.result as string);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** Add a brand header bar with logo + brand name */
export async function applyBrandHeader(doc: jsPDF, brand: BrandPdfTheme) {
  const w = doc.internal.pageSize.getWidth();
  const [r, g, b] = hexToRgb(brand.primary_color || '#4F46E5');
  doc.setFillColor(r, g, b);
  doc.rect(0, 0, w, 18, 'F');

  if (brand.logo_url) {
    const dataUrl = await loadImageDataUrl(brand.logo_url);
    if (dataUrl) {
      try { doc.addImage(dataUrl, 'PNG', 8, 3, 12, 12); } catch {}
    }
  }

  if (brand.name) {
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(brand.name, brand.logo_url ? 24 : 8, 11);
  }
  doc.setTextColor(0, 0, 0);
}

/** Add a brand footer on every page */
export function applyBrandFooter(doc: jsPDF, brand: BrandPdfTheme) {
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  const pages = (doc as any).internal.getNumberOfPages();
  const footer =
    brand.footer_text ||
    `© ${new Date().getFullYear()} ${brand.name || 'Your Company'}` +
      (brand.support_email ? ` · ${brand.support_email}` : '');

  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    const [r, g, b] = hexToRgb(brand.secondary_color || '#7C3AED');
    doc.setDrawColor(r, g, b);
    doc.setLineWidth(0.3);
    doc.line(8, h - 10, w - 8, h - 10);
    doc.setFontSize(7);
    doc.setTextColor(120, 120, 120);
    doc.text(footer, 8, h - 5);
    doc.text(`Page ${i} / ${pages}`, w - 8, h - 5, { align: 'right' });
  }
  doc.setTextColor(0, 0, 0);
}

/** Diagonal watermark text on every page */
export function applyBrandWatermark(doc: jsPDF, text: string, opacity = 0.08) {
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  const pages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    const gState = (doc as any).GState ? new (doc as any).GState({ opacity }) : null;
    if (gState) (doc as any).setGState(gState);
    doc.setFontSize(60);
    doc.setTextColor(180, 180, 180);
    doc.text(text, w / 2, h / 2, { angle: 45, align: 'center' });
    if (gState) {
      const reset = new (doc as any).GState({ opacity: 1 });
      (doc as any).setGState(reset);
    }
  }
  doc.setTextColor(0, 0, 0);
}
