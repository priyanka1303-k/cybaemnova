// Replace {{variable}} placeholders in template body with actual values.
export function renderTemplate(body: string, variables: Record<string, any>): string {
  if (!body) return '';
  return body.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_match, key: string) => {
    const val = variables?.[key];
    if (val === undefined || val === null || val === '') return `{{${key}}}`;
    return String(val);
  });
}

// Convert simple markdown-ish body to safe HTML for PDF rendering.
// Supports: **bold**, headings via lines starting with #, lists with - or *, and tables in pipe format.
// If the body already contains HTML produced by the rich-text editor (TipTap),
// we pass it through directly so formatting is preserved verbatim.
export function bodyToHtml(body: string): string {
  if (!body) return '';
  // Detect rich HTML from the editor — pass through unchanged.
  if (/<(p|h[1-6]|ul|ol|li|table|blockquote|strong|em|u|br|div|span)\b/i.test(body)) {
    return body;
  }
  const lines = body.split('\n');
  const out: string[] = [];
  let inList = false;
  let inTable = false;
  let tableRows: string[][] = [];

  const flushList = () => { if (inList) { out.push('</ul>'); inList = false; } };
  const flushTable = () => {
    if (!inTable) return;
    const [header, _sep, ...rows] = tableRows;
    out.push('<table><thead><tr>');
    header.forEach(h => out.push(`<th>${escape(h.trim())}</th>`));
    out.push('</tr></thead><tbody>');
    rows.forEach(r => {
      out.push('<tr>');
      r.forEach(c => out.push(`<td>${inline(c.trim())}</td>`));
      out.push('</tr>');
    });
    out.push('</tbody></table>');
    inTable = false;
    tableRows = [];
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.startsWith('|') && line.endsWith('|')) {
      flushList();
      if (!inTable) inTable = true;
      tableRows.push(line.slice(1, -1).split('|'));
      continue;
    } else {
      flushTable();
    }

    if (line.trim() === '') {
      flushList();
      out.push('');
      continue;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push(`<li>${inline(line.slice(2))}</li>`);
      continue;
    }
    flushList();
    out.push(`<p>${inline(line)}</p>`);
  }
  flushList();
  flushTable();
  return out.join('\n');
}

function inline(s: string): string {
  return escape(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}
function escape(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
