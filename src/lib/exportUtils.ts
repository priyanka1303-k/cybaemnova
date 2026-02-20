/**
 * exportUtils.ts — CSV and PDF export utilities for Reports
 */

// ─── CSV Export ────────────────────────────────────────────────────────────────
export function exportToCSV(data: Record<string, unknown>[], filename: string) {
  if (!data || data.length === 0) {
    alert('No data available to export.');
    return;
  }

  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map(row =>
      headers.map(h => {
        const val = row[h];
        const str = val === null || val === undefined ? '' : String(val);
        // Escape commas and quotes
        return str.includes(',') || str.includes('"') || str.includes('\n')
          ? `"${str.replace(/"/g, '""')}"`
          : str;
      }).join(',')
    ),
  ];

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${filename}.csv`);
}

// ─── PDF Export (print-based, no external lib needed) ─────────────────────────
export function exportToPDF(elementId: string, filename: string) {
  const element = document.getElementById(elementId);
  if (!element) {
    alert('Report content not found. Please try again.');
    return;
  }

  // Open a new window with just the report content for printing
  const printWindow = window.open('', '_blank', 'width=1200,height=800');
  if (!printWindow) {
    alert('Popup blocked. Please allow popups to export PDF.');
    return;
  }

  // Get all stylesheets
  const styleSheets = Array.from(document.styleSheets)
    .map(ss => {
      try {
        return Array.from(ss.cssRules).map(r => r.cssText).join('\n');
      } catch {
        return '';
      }
    })
    .join('\n');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>${filename}</title>
      <style>
        ${styleSheets}
        body { background: white !important; color: black !important; padding: 20px; }
        @media print {
          body { margin: 0; }
          @page { margin: 15mm; size: A4 landscape; }
        }
      </style>
    </head>
    <body>
      <h2 style="margin-bottom:16px; font-family:sans-serif; font-size:18px;">${filename}</h2>
      ${element.innerHTML}
    </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.focus();

  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 500);
}

// ─── Schedule Email stub ───────────────────────────────────────────────────────
export function scheduleEmail() {
  alert('Email scheduling can be configured in Settings → Notifications.');
}

// ─── trigger download helper ──────────────────────────────────────────────────
function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── build CSV data from report data ─────────────────────────────────────────
export function buildLeadsCSV(leads: any[]): Record<string, unknown>[] {
  return leads.map(l => ({
    ID: l.id,
    Status: l.call_status ?? '',
    Source: l.lead_source ?? '',
    'Expected Amount': l.expected_amount ?? 0,
    'Created At': l.created_at ? new Date(l.created_at).toLocaleDateString() : '',
    Priority: l.lead_priority ?? '',
  }));
}

export function buildClosuresCSV(closures: any[]): Record<string, unknown>[] {
  return closures.map(c => ({
    ID: c.id,
    'Business Name': c.business_name ?? '',
    Amount: c.amount ?? 0,
    Currency: c.currency ?? 'INR',
    'Payment Status': c.payment_status ?? '',
    'Created At': c.created_at ? new Date(c.created_at).toLocaleDateString() : '',
  }));
}
