/**
 * Global print stylesheet for finance documents.
 * Mounted once via <PrintStyleProvider /> at the FinanceLayout root.
 *
 * Strategy:
 *   - Outside print: .print-only is hidden, .screen-only visible.
 *   - During print: only [data-print-root] tree is shown. App chrome,
 *     sidebar, toolbar etc. are hidden.
 *   - A4 page size, 12mm margins, repeating headers/footers via thead/tfoot.
 */
export const PRINT_CSS = `
@media screen {
  .print-only { display: none !important; }
}

@media print {
  @page {
    size: A4;
    margin: 12mm 12mm 14mm 12mm;
  }

  html, body {
    background: #ffffff !important;
    color: #0f172a !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  /* Hide everything by default… */
  body * { visibility: hidden !important; }

  /* …then show only the print root and its descendants. */
  [data-print-root], [data-print-root] * { visibility: visible !important; }

  [data-print-root] {
    position: absolute !important;
    inset: 0 !important;
    width: 100% !important;
    background: #ffffff !important;
    box-shadow: none !important;
    border: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
  }

  .screen-only { display: none !important; }
  .print-only  { display: block !important; }

  /* Page-break helpers */
  [data-pdf-section] { break-inside: avoid; page-break-inside: avoid; }
  .page-break-before { break-before: page; page-break-before: always; }
  .page-break-after  { break-after: page;  page-break-after: always; }

  /* Repeat table headers/footers on every printed page */
  table { border-collapse: collapse; width: 100%; }
  thead { display: table-header-group; }
  tfoot { display: table-footer-group; }
  tr, td, th { page-break-inside: avoid; }

  /* Tighter typography for paper */
  body, [data-print-root] {
    font-size: 10.5pt;
    line-height: 1.45;
    font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  }
  h1 { font-size: 18pt; }
  h2 { font-size: 14pt; }
  h3 { font-size: 12pt; }
}
`;

/**
 * React component that mounts the print CSS exactly once.
 */
import { useEffect } from 'react';

export function PrintStyleProvider() {
  useEffect(() => {
    const id = '__finance_print_css__';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = PRINT_CSS;
    document.head.appendChild(style);
    return () => {
      // Keep the style tag mounted to ensure print styles persist across navigation
    };
  }, []);
  return null;
}
