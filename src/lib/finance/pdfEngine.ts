/**
 * Section-based PDF engine for finance documents.
 *
 * Uses jsPDF + html2canvas to render a print-ready DOM into a multi-page
 * A4 PDF. Captures elements marked `data-pdf-section` individually so
 * sections never get cut in half. Falls back to whole-element rendering
 * with intelligent slicing when no sections are present.
 *
 * Standards (per project memory):
 *   - 2.5x render scale
 *   - 60% page-height threshold for section vs slice decision
 *   - Watermark + password support
 *   - Section gap 4mm, default page margin 12mm
 */
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface PdfExportOptions {
  filename: string;
  watermark?: string;
  watermarkOpacity?: number;
  password?: string;
  ownerPassword?: string;
  scale?: number;
  margin?: number;          // mm
  sectionGap?: number;      // mm
  orientation?: 'portrait' | 'landscape';
  format?: 'a4' | 'letter';
  /** When true, splits the captured DOM at fixed intervals (legacy fallback). */
  forceSlice?: boolean;
}

const PAGE_SIZES = {
  a4: { w: 210, h: 297 },
  letter: { w: 216, h: 279 },
} as const;

/**
 * Render an element into a multi-page PDF Blob.
 * Looks for `[data-pdf-section]` children. If found, captures each section
 * separately and intelligently flows them across pages. Otherwise falls
 * back to whole-element capture with slicing.
 */
export async function exportElementToPdf(el: HTMLElement, opts: PdfExportOptions): Promise<Blob> {
  const scale = opts.scale ?? 2.5;
  const margin = opts.margin ?? 12;
  const sectionGap = opts.sectionGap ?? 4;
  const fmt = opts.format ?? 'a4';
  const orient = opts.orientation ?? 'portrait';
  const { w: pageW, h: pageH } = orient === 'portrait' ? PAGE_SIZES[fmt] : { w: PAGE_SIZES[fmt].h, h: PAGE_SIZES[fmt].w };
  const usableW = pageW - margin * 2;
  const usableH = pageH - margin * 2;

  const pdf = new jsPDF({ unit: 'mm', format: fmt, orientation: orient });

  const sections = !opts.forceSlice
    ? Array.from(el.querySelectorAll<HTMLElement>('[data-pdf-section]'))
    : [];

  if (sections.length > 0) {
    let y = margin;
    let firstPage = true;

    for (const section of sections) {
      const canvas = await html2canvas(section, {
        scale,
        useCORS: true,
        backgroundColor: '#ffffff',
        windowWidth: section.scrollWidth,
      });
      const sectionMmH = (canvas.height / canvas.width) * usableW;
      const remaining = pageH - margin - y;

      if (sectionMmH > remaining && y > margin) {
        pdf.addPage();
        y = margin;
        firstPage = false;
      }

      // If a single section is taller than a full page, slice it.
      if (sectionMmH > usableH) {
        if (!firstPage) { pdf.addPage(); y = margin; }
        sliceCanvasAcrossPages(pdf, canvas, margin, usableW, usableH, pageH, opts.watermark, opts.watermarkOpacity ?? 0.08);
        y = margin;
        firstPage = false;
        continue;
      }

      const img = canvas.toDataURL('image/jpeg', 0.95);
      pdf.addImage(img, 'JPEG', margin, y, usableW, sectionMmH, undefined, 'FAST');
      y += sectionMmH + sectionGap;
      if (firstPage && opts.watermark) drawWatermark(pdf, opts.watermark, opts.watermarkOpacity ?? 0.08);
      firstPage = false;
    }

    if (opts.watermark) {
      // Apply watermark to subsequent pages too
      const total = pdf.getNumberOfPages();
      for (let i = 2; i <= total; i++) {
        pdf.setPage(i);
        drawWatermark(pdf, opts.watermark, opts.watermarkOpacity ?? 0.08);
      }
    }
  } else {
    // Fallback: whole-element slice mode
    const canvas = await html2canvas(el, {
      scale,
      useCORS: true,
      backgroundColor: '#ffffff',
      windowWidth: el.scrollWidth,
    });
    sliceCanvasAcrossPages(pdf, canvas, margin, usableW, usableH, pageH, opts.watermark, opts.watermarkOpacity ?? 0.08);
  }

  if (opts.password) {
    // @ts-expect-error setEncryption optional in older typings
    if (typeof pdf.setEncryption === 'function') {
      // @ts-expect-error see above
      pdf.setEncryption(opts.password, opts.ownerPassword ?? opts.password, ['print', 'modify']);
    }
  }

  return pdf.output('blob');
}

function sliceCanvasAcrossPages(
  pdf: jsPDF,
  canvas: HTMLCanvasElement,
  margin: number,
  usableW: number,
  usableH: number,
  pageH: number,
  watermark?: string,
  watermarkOpacity = 0.08,
) {
  const pxPerMm = canvas.width / usableW;
  const pageHeightPx = usableH * pxPerMm;
  let renderedPx = 0;
  let pageIdx = 0;

  while (renderedPx < canvas.height) {
    if (pageIdx > 0) pdf.addPage();
    const sliceH = Math.min(pageHeightPx, canvas.height - renderedPx);
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = sliceH;
    const ctx = slice.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, renderedPx, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
    }
    pdf.addImage(slice.toDataURL('image/jpeg', 0.95), 'JPEG', margin, margin, usableW, sliceH / pxPerMm, undefined, 'FAST');
    if (watermark) drawWatermark(pdf, watermark, watermarkOpacity);
    renderedPx += sliceH;
    pageIdx += 1;
  }
}

function drawWatermark(pdf: jsPDF, text: string, opacity: number) {
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  const gs = pdf as unknown as { GState?: new (o: { opacity: number }) => unknown; setGState?: (g: unknown) => void };
  if (gs.GState && gs.setGState) {
    try { gs.setGState(new gs.GState({ opacity })); } catch { /* ignore */ }
  }
  pdf.setTextColor(120, 120, 120);
  pdf.setFontSize(72);
  pdf.text(text, w / 2, h / 2, { align: 'center', angle: 35 });
  if (gs.GState && gs.setGState) {
    try { gs.setGState(new gs.GState({ opacity: 1 })); } catch { /* ignore */ }
  }
}

export async function downloadElementAsPdf(el: HTMLElement, opts: PdfExportOptions): Promise<Blob> {
  const blob = await exportElementToPdf(el, opts);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = opts.filename.endsWith('.pdf') ? opts.filename : `${opts.filename}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return blob;
}

/** Open a generated PDF in a new tab for native preview / browser print. */
export async function previewElementAsPdf(el: HTMLElement, opts: PdfExportOptions): Promise<void> {
  const blob = await exportElementToPdf(el, opts);
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
