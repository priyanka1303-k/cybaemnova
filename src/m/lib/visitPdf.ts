import jsPDF from 'jspdf';
import { getActiveBrand } from '@/lib/branding/getActiveBrand';
import { applyBrandHeader, applyBrandFooter } from '@/lib/branding/brandedPdf';

export interface VisitPdfData {
  visitId: string;
  title: string;
  technicianName?: string;
  clientName?: string;
  location?: string;
  visitDate?: string;
  checkIn?: string;
  checkOut?: string;
  problem?: string;
  workSummary?: string;
  partsUsed?: string;
  signatureUrl?: string;
  photoUrls?: string[];
  withinGeofence?: boolean | null;
  distanceM?: number | null;
}

const fmt = (s?: string | null) => (s ? new Date(s).toLocaleString() : '—');

async function imageToDataUrl(url: string): Promise<string | null> {
  try {
    const r = await fetch(url);
    const blob = await r.blob();
    return await new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result as string);
      fr.onerror = () => res(null);
      fr.readAsDataURL(blob);
    });
  } catch { return null; }
}

export async function generateVisitPdf(d: VisitPdfData): Promise<Blob> {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210; const M = 18;
  let y = M;
  const brand = await getActiveBrand();

  if (brand) {
    await applyBrandHeader(pdf, brand);
    pdf.setTextColor(255);
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8);
    pdf.text(`Visit ${d.visitId.slice(0, 8).toUpperCase()}`, W - M, 11, { align: 'right' });
    y = 24;
  } else {
    pdf.setFillColor(67, 56, 202);
    pdf.rect(0, 0, W, 22, 'F');
    pdf.setTextColor(255);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(14);
    pdf.text('Field Service Work Order', M, 10);
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9);
    pdf.text(`Visit ID: ${d.visitId.slice(0, 8).toUpperCase()}`, M, 16);
    pdf.text(new Date().toLocaleDateString(), W - M, 16, { align: 'right' });
    y = 30;
  }
  pdf.setTextColor(20);

  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(12);
  pdf.text(d.title || 'Visit', M, y); y += 6;

  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9);
  const rows: [string, string][] = [
    ['Client', d.clientName || '—'],
    ['Location', d.location || '—'],
    ['Technician', d.technicianName || '—'],
    ['Visit date', d.visitDate || '—'],
    ['Check-in', fmt(d.checkIn)],
    ['Check-out', fmt(d.checkOut)],
    ['Geofence', d.withinGeofence == null ? 'n/a' : d.withinGeofence ? `OK (${d.distanceM ?? 0} m)` : `Outside (${d.distanceM ?? 0} m)`],
  ];
  rows.forEach(([k, v]) => {
    pdf.setTextColor(110); pdf.text(k, M, y);
    pdf.setTextColor(20); pdf.text(String(v), M + 32, y);
    y += 5;
  });
  y += 3;

  const section = (label: string, body: string) => {
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.setTextColor(67, 56, 202);
    pdf.text(label, M, y); y += 4;
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9); pdf.setTextColor(20);
    const lines = pdf.splitTextToSize(body || '—', W - 2 * M);
    pdf.text(lines, M, y); y += lines.length * 4 + 4;
  };

  section('Problem reported', d.problem || '');
  section('Work performed', d.workSummary || '');
  if (d.partsUsed) section('Parts used', d.partsUsed);

  // Photos
  if (d.photoUrls && d.photoUrls.length) {
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.setTextColor(67, 56, 202);
    pdf.text('Photo proof', M, y); y += 4;
    let x = M;
    for (const url of d.photoUrls.slice(0, 6)) {
      const data = await imageToDataUrl(url);
      if (!data) continue;
      try { pdf.addImage(data, 'JPEG', x, y, 32, 32); } catch { /* ignore */ }
      x += 36; if (x > W - M - 32) { x = M; y += 36; }
    }
    y += 36;
  }

  // Signature
  if (y > 230) { pdf.addPage(); y = M; }
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.setTextColor(67, 56, 202);
  pdf.text('Customer signature', M, y); y += 4;
  if (d.signatureUrl) {
    const sigData = await imageToDataUrl(d.signatureUrl);
    if (sigData) {
      try { pdf.addImage(sigData, 'PNG', M, y, 60, 22); } catch { /* ignore */ }
    }
  } else {
    pdf.setDrawColor(180); pdf.line(M, y + 18, M + 80, y + 18);
  }
  y += 28;
  if (brand) {
    applyBrandFooter(pdf, brand);
  } else {
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(110);
    pdf.text(`Generated ${new Date().toLocaleString()} · Cybaem Nova ITSM`, M, 290);
  }

  return pdf.output('blob');
}

export async function downloadVisitPdf(d: VisitPdfData) {
  const blob = await generateVisitPdf(d);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `work-order-${d.visitId.slice(0, 8)}.pdf`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
