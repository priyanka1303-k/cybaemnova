/** Simple CSV import/export utilities for the pricing library. */

export interface CsvLibraryRow {
  category: string;
  name: string;
  description?: string;
  unit?: string;
  default_cost: number;
  default_markup_percent?: number;
  currency?: string;
  vendor?: string;
}

const escape = (v: any) => {
  const s = String(v ?? '');
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
};

export const exportLibraryToCsv = (rows: CsvLibraryRow[]): string => {
  const headers = ['category', 'name', 'description', 'unit', 'default_cost', 'default_markup_percent', 'currency', 'vendor'];
  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push(headers.map(h => escape((r as any)[h])).join(','));
  }
  return lines.join('\n');
};

export const downloadCsv = (filename: string, csv: string) => {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const parseCsvLine = (line: string): string[] => {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else cur += c;
    } else {
      if (c === ',') { out.push(cur); cur = ''; }
      else if (c === '"') inQuotes = true;
      else cur += c;
    }
  }
  out.push(cur);
  return out;
};

export const parseLibraryCsv = (text: string): CsvLibraryRow[] => {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return [];
  const headers = parseCsvLine(lines[0]).map(h => h.trim().toLowerCase());
  return lines.slice(1).map(line => {
    const cells = parseCsvLine(line);
    const row: any = {};
    headers.forEach((h, idx) => { row[h] = cells[idx]?.trim() ?? ''; });
    row.default_cost = Number(row.default_cost) || 0;
    row.default_markup_percent = Number(row.default_markup_percent) || 0;
    return row as CsvLibraryRow;
  });
};
