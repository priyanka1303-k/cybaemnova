/**
 * Lightweight CSV export for ITSM reports.
 * Escapes commas, quotes, and newlines; downloads via blob.
 */
export type CsvColumn<T> = {
  key: keyof T | string;
  label: string;
  format?: (row: T) => string | number | null | undefined;
};

function escapeCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'string' ? value : String(value);
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function rowsToCsv<T extends Record<string, any>>(
  rows: T[],
  columns: CsvColumn<T>[]
): string {
  const header = columns.map((c) => escapeCell(c.label)).join(',');
  const body = rows
    .map((row) =>
      columns
        .map((c) => {
          const v = c.format ? c.format(row) : (row as any)[c.key as string];
          return escapeCell(v);
        })
        .join(',')
    )
    .join('\n');
  return `${header}\n${body}`;
}

export function downloadCsv<T extends Record<string, any>>(
  filename: string,
  rows: T[],
  columns: CsvColumn<T>[]
): void {
  const csv = rowsToCsv(rows, columns);
  // BOM for Excel UTF-8
  const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const ts = new Date().toISOString().slice(0, 10);
  a.download = filename.endsWith('.csv') ? filename : `${filename}-${ts}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function fmtDate(d?: string | null): string {
  if (!d) return '';
  try {
    return new Date(d).toLocaleString();
  } catch {
    return d;
  }
}

export function diffHours(start?: string | null, end?: string | null): number | null {
  if (!start || !end) return null;
  const a = new Date(start).getTime();
  const b = new Date(end).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.max(0, Math.round(((b - a) / 3600000) * 10) / 10);
}
