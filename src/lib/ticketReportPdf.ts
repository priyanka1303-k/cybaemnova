import { format } from 'date-fns';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Ticket, STATUS_LABEL, PRIORITY_LABEL } from '@/hooks/useItsmTickets';

export interface TicketReportData {
  ticket: Ticket;
  companyName?: string;
  companyLogo?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWebsite?: string;
  brandColor?: string;
  comments?: Array<{ author_name?: string; content: string; created_at: string; is_internal?: boolean }>;
  assignedEngineers?: string[];
}

const esc = (str: string | null | undefined): string =>
  (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const statusColor = (status: string) => {
  const map: Record<string, { bg: string; text: string }> = {
    open: { bg: '#dbeafe', text: '#1e40af' },
    assigned: { bg: '#e0e7ff', text: '#3730a3' },
    in_progress: { bg: '#fef3c7', text: '#92400e' },
    waiting_customer: { bg: '#f3e8ff', text: '#7c3aed' },
    on_hold: { bg: '#f3f4f6', text: '#4b5563' },
    resolved: { bg: '#dcfce7', text: '#166534' },
    closed: { bg: '#e2e8f0', text: '#334155' },
  };
  return map[status] || { bg: '#e2e8f0', text: '#334155' };
};

const priorityColor = (priority: string) => {
  const map: Record<string, { bg: string; text: string }> = {
    low: { bg: '#f3f4f6', text: '#4b5563' },
    medium: { bg: '#dbeafe', text: '#1e40af' },
    high: { bg: '#fed7aa', text: '#c2410c' },
    critical: { bg: '#fecaca', text: '#991b1b' },
  };
  return map[priority] || { bg: '#dbeafe', text: '#1e40af' };
};

export const generateTicketReportHtml = (data: TicketReportData): string => {
  const accent = data.brandColor || '#1e40af';
  const darkBg = '#0f172a';
  const t = data.ticket;
  const company = data.companyName || 'Cybaem Nova Support';
  const createdDate = t.created_at ? format(new Date(t.created_at), 'dd MMMM yyyy, HH:mm') : '—';
  const generatedAt = format(new Date(), 'dd MMM yyyy, HH:mm');
  const sc = statusColor(t.status);
  const pc = priorityColor(t.priority);
  const breached = t.sla_breached || t.response_breached;
  const clientName = t.client?.business_name || '—';
  const contactPerson = t.contact_person_name || '—';
  const contactPhone = t.contact_person_phone || '—';
  const engineersList = data.assignedEngineers && data.assignedEngineers.length > 0
    ? data.assignedEngineers.join(', ')
    : 'Unassigned';

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', -apple-system, Arial, sans-serif; font-size: 11px; color: #1e293b; line-height: 1.5; width: 794px; background: #fff; }

  /* ===== HEADER ===== */
  .header { background: ${darkBg}; padding: 26px 40px 22px; position: relative; overflow: hidden; }
  .header::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, ${accent}, ${accent}88, transparent); }
  .header-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
  .header-brand { display: flex; align-items: center; gap: 12px; }
  .header-logo { max-height: 40px; max-width: 120px; object-fit: contain; filter: brightness(10); }
  .header-company { font-size: 20px; font-weight: 800; color: #fff; letter-spacing: -0.3px; }
  .header-contact { font-size: 9px; color: #94a3b8; margin-top: 2px; }
  .header-meta { text-align: right; }
  .header-label { font-size: 8px; color: #64748b; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 600; }
  .header-value { font-size: 12px; color: #e2e8f0; font-weight: 700; margin-top: 1px; font-family: monospace; }

  .header-title-row { display: flex; justify-content: space-between; align-items: flex-end; }
  .header-title { font-size: 18px; font-weight: 800; color: #fff; letter-spacing: 0.5px; }
  .header-subtitle { font-size: 11px; color: #94a3b8; margin-top: 3px; }
  .header-badges { display: flex; gap: 8px; align-items: flex-end; }
  .badge { padding: 4px 10px; border-radius: 4px; font-size: 9px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; display: inline-block; }

  /* ===== BODY ===== */
  .body { padding: 22px 40px 30px; }

  /* ===== SUMMARY STRIP ===== */
  .summary-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; margin-bottom: 20px; }
  .summary-item { padding: 10px 14px; border-right: 1px solid #e2e8f0; }
  .summary-item:last-child { border-right: none; }
  .summary-item:nth-child(odd) { background: #f8fafc; }
  .summary-label { font-size: 8px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; font-weight: 600; margin-bottom: 2px; }
  .summary-value { font-size: 11.5px; font-weight: 700; color: #0f172a; }

  /* ===== SECTIONS ===== */
  .section { margin-bottom: 18px; }
  .section-header { display: flex; align-items: center; gap: 0; margin-bottom: 8px; }
  .section-accent { width: 4px; height: 18px; background: ${accent}; border-radius: 2px; margin-right: 10px; flex-shrink: 0; }
  .section-title { font-size: 11px; font-weight: 700; color: ${accent}; text-transform: uppercase; letter-spacing: 0.8px; }

  /* ===== TABLE ===== */
  .data-table { width: 100%; border-collapse: collapse; font-size: 10.5px; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; }
  .data-table th { background: #f1f5f9; color: #475569; font-weight: 600; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; padding: 6px 12px; text-align: left; border-bottom: 2px solid #e2e8f0; }
  .data-table td { padding: 6px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; line-height: 1.4; }
  .data-table tr:nth-child(even) td { background: #fafbfc; }
  .data-table .label { color: #64748b; font-weight: 600; width: 150px; white-space: nowrap; }
  .data-table .value { color: #0f172a; }

  /* ===== CONTENT CARDS ===== */
  .content-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; font-size: 11px; white-space: pre-wrap; line-height: 1.6; color: #334155; }
  .content-card.highlighted { background: linear-gradient(135deg, ${accent}08, ${accent}04); border-color: ${accent}30; border-left: 3px solid ${accent}; }
  .content-card.success { background: #f0fdf4; border-color: #bbf7d040; border-left: 3px solid #22c55e; }

  /* ===== COMMENTS ===== */
  .comment-item { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; margin-bottom: 8px; }
  .comment-author { font-size: 10px; font-weight: 700; color: #0f172a; display: flex; justify-content: space-between; }
  .comment-date { font-size: 9px; color: #94a3b8; font-weight: 400; }
  .comment-body { font-size: 10.5px; color: #334155; margin-top: 4px; white-space: pre-wrap; }

  /* ===== FOOTER ===== */
  .footer { margin-top: 24px; padding: 12px 40px; background: #f8fafc; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
  .footer-left { font-size: 8px; color: #94a3b8; }
  .footer-right { font-size: 8px; color: #94a3b8; text-align: right; }
  .footer-brand { color: ${accent}; font-weight: 700; }
  .footer-conf { background: #fef3c7; color: #92400e; padding: 1px 6px; border-radius: 3px; font-size: 7px; font-weight: 700; letter-spacing: 0.5px; }
</style></head><body>

<!-- HEADER -->
<div class="header">
  <div class="header-top">
    <div class="header-brand">
      ${data.companyLogo ? `<img src="${data.companyLogo}" class="header-logo" alt="Logo"/>` : ''}
      <div>
        <div class="header-company">${esc(company)}</div>
        <div class="header-contact">
          ${[data.companyAddress, data.companyPhone, data.companyEmail, data.companyWebsite].filter(Boolean).map(s => esc(s)).join(' &bull; ')}
        </div>
      </div>
    </div>
    <div class="header-meta">
      <div class="header-label">Ticket Reference</div>
      <div class="header-value">${esc(t.ticket_number)}</div>
      <div style="margin-top: 6px;">
        <div class="header-label">Generated On</div>
        <div class="header-value" style="font-size:10px; font-weight:500;">${generatedAt}</div>
      </div>
    </div>
  </div>
  <div class="header-title-row">
    <div>
      <div class="header-title">Support Ticket Summary</div>
      <div class="header-subtitle">Subject: ${esc(t.subject)}</div>
    </div>
    <div class="header-badges">
      <span class="badge" style="background:${sc.bg}; color:${sc.text};">${STATUS_LABEL[t.status] || t.status}</span>
      <span class="badge" style="background:${pc.bg}; color:${pc.text};">${PRIORITY_LABEL[t.priority] || t.priority}</span>
      ${breached ? `<span class="badge" style="background:#fecaca; color:#991b1b;">SLA BREACHED</span>` : ''}
    </div>
  </div>
</div>

<!-- BODY -->
<div class="body">

<!-- SUMMARY STRIP -->
<div class="summary-strip">
  <div class="summary-item">
    <div class="summary-label">Client</div>
    <div class="summary-value">${esc(clientName)}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Contact Person</div>
    <div class="summary-value">${esc(contactPerson)}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Assigned Engineers</div>
    <div class="summary-value">${esc(engineersList)}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Created Date</div>
    <div class="summary-value">${createdDate}</div>
  </div>
</div>

<!-- TICKET OVERVIEW -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Ticket Information</span>
  </div>
  <table class="data-table">
    <tr><td class="label">Ticket Number</td><td class="value"><strong>${esc(t.ticket_number)}</strong></td><td class="label">Status</td><td class="value"><span class="badge" style="background:${sc.bg}; color:${sc.text};">${STATUS_LABEL[t.status] || t.status}</span></td></tr>
    <tr><td class="label">Priority</td><td class="value"><span class="badge" style="background:${pc.bg}; color:${pc.text};">${PRIORITY_LABEL[t.priority] || t.priority}</span></td><td class="label">SLA Target</td><td class="value">${t.sla_hours} Hours ${breached ? '(Breached)' : '(On Track)'}</td></tr>
    <tr><td class="label">Client / Company</td><td class="value">${esc(clientName)}</td><td class="label">Contact Phone</td><td class="value">${esc(contactPhone)}</td></tr>
    <tr><td class="label">Assigned Engineers</td><td class="value">${esc(engineersList)}</td><td class="label">Escalation Level</td><td class="value">${t.escalation_level > 0 ? `Level ${t.escalation_level}` : 'Standard'}</td></tr>
  </table>
</div>

<!-- DESCRIPTION -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Issue Description</span>
  </div>
  <div class="content-card highlighted">${esc(t.description) || 'No description provided.'}</div>
</div>

<!-- RESOLUTION NOTES -->
${t.resolution_notes ? `
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Resolution Notes</span>
  </div>
  <div class="content-card success">${esc(t.resolution_notes)}</div>
</div>` : ''}

<!-- RECENT COMMENTS -->
${data.comments && data.comments.length > 0 ? `
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Activity &amp; Comments (${data.comments.length})</span>
  </div>
  ${data.comments.slice(0, 5).map(c => `
    <div class="comment-item">
      <div class="comment-author">
        <span>${esc(c.author_name || 'System / User')} ${c.is_internal ? '<span style="color:#7c3aed; font-size:8px; font-weight:600;">[INTERNAL]</span>' : ''}</span>
        <span class="comment-date">${c.created_at ? format(new Date(c.created_at), 'dd MMM yyyy, HH:mm') : ''}</span>
      </div>
      <div class="comment-body">${esc(c.content)}</div>
    </div>
  `).join('')}
</div>` : ''}

</div><!-- end .body -->

<!-- FOOTER -->
<div class="footer">
  <div class="footer-left">
    <span class="footer-brand">${esc(company)}</span> &bull; ITSM Ticket Documentation<br/>
    System-generated PDF report.
  </div>
  <div class="footer-right">
    <span class="footer-conf">CONFIDENTIAL</span><br/>
    Ticket ${esc(t.ticket_number)} &bull; Generated: ${generatedAt}
  </div>
</div>

</body></html>`;
};

export const downloadTicketReportPdf = async (data: TicketReportData): Promise<void> => {
  const html = generateTicketReportHtml(data);
  const ticketNo = (data.ticket.ticket_number || 'TICKET').replace(/[^a-zA-Z0-9-]/g, '_');
  const filename = `Ticket_Report_${ticketNo}.pdf`;

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.top = '-10000px';
  container.style.left = '-10000px';
  container.style.width = '794px';
  container.style.background = '#fff';

  const bodyContent = html.replace(/<!DOCTYPE html>[\s\S]*?<body>/, '').replace(/<\/body>[\s\S]*<\/html>/, '');
  const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
  if (styleMatch) {
    const style = document.createElement('style');
    style.textContent = styleMatch[1];
    container.appendChild(style);
  }
  const inner = document.createElement('div');
  inner.innerHTML = bodyContent;
  container.appendChild(inner);

  document.body.appendChild(container);

  try {
    await new Promise(r => setTimeout(r, 400));

    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      width: 794,
      windowWidth: 794,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = 210;
    const pdfHeight = 297;
    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight;

    while (heightLeft > 0) {
      position -= pdfHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
    }

    pdf.save(filename);
  } finally {
    document.body.removeChild(container);
  }
};
