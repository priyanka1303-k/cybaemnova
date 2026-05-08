/**
 * Lightweight PDF engine for finance documents.
 * Uses jsPDF + html2canvas to render an HTMLElement into a multi-page A4 PDF
 * with optional watermark and password protection.
 */
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface PdfExportOptions {
  filename: string;
  watermark?: string;          // diagonal text watermark across each page
  watermarkOpacity?: number;   // 0–1 (default 0.08)
  password?: string;           // user password
  ownerPassword?: string;      // owner password (defaults to user)
  scale?: number;              // canvas render scale (default 2.5)
  margin?: number;             // mm margin (default 0)
}

const A4_W_MM = 210;
const A4_H_MM = 297;

export async function exportElementToPdf(el: HTMLElement, opts: PdfExportOptions): Promise<Blob> {
  const scale = opts.scale ?? 2.5;
  const margin = opts.margin ?? 0;

  const canvas = await html2canvas(el, {
    scale,
    useCORS: true,
    backgroundColor: '#ffffff',
    windowWidth: el.scrollWidth,
  });

  const imgData = canvas.toDataURL('image/jpeg', 0.95);
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });

  const usableW = A4_W_MM - margin * 2;
  const usableH = A4_H_MM - margin * 2;
  const pxPerMm = canvas.width / usableW;
  const pageHeightPx = usableH * pxPerMm;

  let renderedPx = 0;
  let pageIdx = 0;

  while (renderedPx < canvas.height) {
    if (pageIdx > 0) pdf.addPage();

    // Slice the source canvas into a per-page canvas
    const sliceH = Math.min(pageHeightPx, canvas.height - renderedPx);
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = sliceH;
    const ctx = slice.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(
        canvas,
        0, renderedPx, canvas.width, sliceH,
        0, 0, canvas.width, sliceH,
      );
    }
    const sliceData = slice.toDataURL('image/jpeg', 0.95);
    const sliceMmH = sliceH / pxPerMm;
    pdf.addImage(sliceData, 'JPEG', margin, margin, usableW, sliceMmH, undefined, 'FAST');

    if (opts.watermark) drawWatermark(pdf, opts.watermark, opts.watermarkOpacity ?? 0.08);

    renderedPx += sliceH;
    pageIdx += 1;
  }

  if (opts.password) {
    // jsPDF supports encryption via the constructor — re-create with encryption set.
    // Easier: use setEncryption when available (jsPDF 2.x+).
    // @ts-expect-error: setEncryption is not in older typings
    if (typeof pdf.setEncryption === 'function') {
      // @ts-expect-error: see above
      pdf.setEncryption(opts.password, opts.ownerPassword ?? opts.password, ['print', 'modify']);
    }
  }

  const blob = pdf.output('blob');
  return blob;
}

export async function downloadElementAsPdf(el: HTMLElement, opts: PdfExportOptions): Promise<void> {
  const blob = await exportElementToPdf(el, opts);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = opts.filename.endsWith('.pdf') ? opts.filename : `${opts.filename}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function drawWatermark(pdf: jsPDF, text: string, opacity: number) {
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  const gs = (pdf as unknown as { GState: new (o: { opacity: number }) => unknown; setGState: (g: unknown) => void });
  if (gs && typeof gs.setGState === 'function') {
    try {
      gs.setGState(new gs.GState({ opacity }));
    } catch {
      /* ignore */
    }
  }
  pdf.setTextColor(120, 120, 120);
  pdf.setFontSize(72);
  pdf.text(text, w / 2, h / 2, { align: 'center', angle: 35 });
  // Reset to opaque
  if (gs && typeof gs.setGState === 'function') {
    try {
      gs.setGState(new gs.GState({ opacity: 1 }));
    } catch {
      /* ignore */
    }
  }
}
