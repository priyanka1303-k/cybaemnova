import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { getActiveBrand } from '@/lib/branding/getActiveBrand';
import { applyBrandHeader, applyBrandFooter } from '@/lib/branding/brandedPdf';

export type ExportFormat = 'xlsx' | 'csv' | 'pdf';

export interface ExportOptions {
  filename: string;
  title?: string;
  format: ExportFormat;
  columns: { key: string; label: string }[];
  rows: Record<string, any>[];
}

const sanitize = (val: any): string => {
  if (val == null) return '';
  if (val instanceof Date) return format(val, 'yyyy-MM-dd');
  if (Array.isArray(val)) return val.join(', ');
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
};

const toMatrix = (opts: ExportOptions): string[][] => {
  const header = opts.columns.map(c => c.label);
  const body = opts.rows.map(r => opts.columns.map(c => sanitize(r[c.key])));
  return [header, ...body];
};

export const exportData = async (opts: ExportOptions): Promise<void> => {
  const stamp = format(new Date(), 'yyyyMMdd-HHmm');
  const safeName = `${opts.filename}-${stamp}`;

  if (opts.format === 'csv') {
    const matrix = toMatrix(opts);
    const csv = matrix
      .map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, `${safeName}.csv`);
    return;
  }

  if (opts.format === 'xlsx') {
    const matrix = toMatrix(opts);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(matrix);
    XLSX.utils.book_append_sheet(wb, ws, opts.title?.slice(0, 28) || 'Export');
    XLSX.writeFile(wb, `${safeName}.xlsx`);
    return;
  }

  if (opts.format === 'pdf') {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const brand = await getActiveBrand();
    let startY = 90;
    if (brand) {
      await applyBrandHeader(doc, brand);
      doc.setFontSize(12);
      doc.setTextColor(40);
      doc.text(opts.title || opts.filename, 40, 35);
    } else {
      doc.setFontSize(14);
      doc.text(opts.title || opts.filename, 40, 40);
      doc.setFontSize(9);
      doc.setTextColor(120);
      doc.text(`Generated ${format(new Date(), 'dd MMM yyyy HH:mm')}`, 40, 58);
      startY = 75;
    }
    autoTable(doc, {
      startY,
      head: [opts.columns.map(c => c.label)],
      body: opts.rows.map(r => opts.columns.map(c => sanitize(r[c.key]))),
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: {
        fillColor: hexToRgb(brand?.primary_color) || [99, 102, 241],
        textColor: 255,
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { top: startY, left: 40, right: 40, bottom: 50 },
    });
    if (brand) applyBrandFooter(doc, brand);
    doc.save(`${safeName}.pdf`);
  }
};

const hexToRgb = (hex?: string): [number, number, number] | null => {
  if (!hex) return null;
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m || m.length < 3) return null;
  return [parseInt(m[0], 16), parseInt(m[1], 16), parseInt(m[2], 16)];
};

const triggerDownload = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
