import { format } from 'date-fns';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import type { FieldServiceVisit } from '@/hooks/useFieldService';

export interface ServiceReportData {
  visit: FieldServiceVisit;
  companyName: string;
  companyLogo?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWebsite?: string;
  brandColor?: string;
}

const esc = (str: string | null | undefined): string =>
  (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const statusColor = (status: string) => {
  const map: Record<string, { bg: string; text: string }> = {
    completed: { bg: '#dcfce7', text: '#166534' },
    scheduled: { bg: '#dbeafe', text: '#1e40af' },
    assigned: { bg: '#e0e7ff', text: '#3730a3' },
    in_transit: { bg: '#f3e8ff', text: '#7c3aed' },
    on_site: { bg: '#fef3c7', text: '#92400e' },
    cancelled: { bg: '#f3f4f6', text: '#6b7280' },
    rescheduled: { bg: '#fce7f3', text: '#be185d' },
  };
  return map[status] || map.scheduled;
};

const priorityColor = (priority: string) => {
  const map: Record<string, { bg: string; text: string }> = {
    low: { bg: '#dbeafe', text: '#1e40af' },
    medium: { bg: '#fef3c7', text: '#92400e' },
    high: { bg: '#fed7aa', text: '#c2410c' },
    critical: { bg: '#fecaca', text: '#991b1b' },
  };
  return map[priority] || map.medium;
};

export const generateServiceReportHtml = (data: ServiceReportData): string => {
  const accent = data.brandColor || '#1e40af';
  const darkBg = '#0f172a';
  const v = data.visit;
  const visitDate = v.visit_date ? format(new Date(v.visit_date), 'dd MMMM yyyy') : '—';
  const visitDateShort = v.visit_date ? format(new Date(v.visit_date), 'dd MMM yyyy') : '—';
  const checkIn = v.check_in_time ? format(new Date(v.check_in_time), 'dd MMM yyyy, HH:mm') : '—';
  const checkOut = v.check_out_time ? format(new Date(v.check_out_time), 'dd MMM yyyy, HH:mm') : '—';
  const visitImages = (v.visit_images as string[] | null) || [];
  const reportId = v.id.slice(0, 8).toUpperCase();
  const generatedAt = format(new Date(), 'dd MMM yyyy, HH:mm');

  const engineerNames = v.assigned_engineers && v.assigned_engineers.length > 0
    ? v.assigned_engineers.map(e => e.name).join(', ')
    : v.engineer_name || '—';

  const sc = statusColor(v.status);
  const pc = priorityColor(v.priority);

  // Duration calculation
  let duration = '—';
  if (v.check_in_time && v.check_out_time) {
    const diff = new Date(v.check_out_time).getTime() - new Date(v.check_in_time).getTime();
    const hrs = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    duration = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  }

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', -apple-system, Arial, sans-serif; font-size: 11px; color: #1e293b; line-height: 1.5; width: 794px; background: #fff; }

  /* ===== COVER HEADER ===== */
  .cover-header { background: ${darkBg}; padding: 28px 44px 24px; position: relative; overflow: hidden; }
  .cover-header::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, ${accent}, ${accent}88, transparent); }
  .cover-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; }
  .cover-brand { display: flex; align-items: center; gap: 14px; }
  .cover-logo { max-height: 42px; max-width: 120px; object-fit: contain; filter: brightness(10); }
  .cover-company { font-size: 20px; font-weight: 800; color: #fff; letter-spacing: -0.3px; }
  .cover-contact { font-size: 9px; color: #94a3b8; margin-top: 3px; line-height: 1.6; }
  .cover-meta { text-align: right; }
  .cover-label { font-size: 8px; color: #64748b; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 600; }
  .cover-value { font-size: 11px; color: #e2e8f0; font-weight: 600; margin-top: 1px; }
  .cover-title-row { display: flex; justify-content: space-between; align-items: flex-end; }
  .cover-title { font-size: 22px; font-weight: 800; color: #fff; letter-spacing: 1px; text-transform: uppercase; }
  .cover-subtitle { font-size: 11px; color: #94a3b8; margin-top: 4px; }
  .cover-badges { display: flex; gap: 8px; align-items: flex-end; }
  .cover-badge { padding: 4px 12px; border-radius: 4px; font-size: 9px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; }

  /* ===== BODY ===== */
  .body { padding: 22px 44px 30px; }

  /* ===== SUMMARY STRIP ===== */
  .summary-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; margin-bottom: 20px; }
  .summary-item { padding: 10px 14px; border-right: 1px solid #e2e8f0; }
  .summary-item:last-child { border-right: none; }
  .summary-item:nth-child(odd) { background: #f8fafc; }
  .summary-label { font-size: 8px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; font-weight: 600; margin-bottom: 2px; }
  .summary-value { font-size: 12px; font-weight: 700; color: #0f172a; }

  /* ===== SECTIONS ===== */
  .section { margin-bottom: 16px; }
  .section-header { display: flex; align-items: center; gap: 0; margin-bottom: 8px; }
  .section-accent { width: 4px; height: 18px; background: ${accent}; border-radius: 2px; margin-right: 10px; flex-shrink: 0; }
  .section-title { font-size: 11px; font-weight: 700; color: ${accent}; text-transform: uppercase; letter-spacing: 0.8px; }

  /* ===== TABLE ===== */
  .data-table { width: 100%; border-collapse: collapse; font-size: 10.5px; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; }
  .data-table th { background: #f1f5f9; color: #475569; font-weight: 600; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; padding: 6px 12px; text-align: left; border-bottom: 2px solid #e2e8f0; }
  .data-table td { padding: 5px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; line-height: 1.4; }
  .data-table tr:nth-child(even) td { background: #fafbfc; }
  .data-table .label { color: #64748b; font-weight: 600; width: 160px; white-space: nowrap; }
  .data-table .value { color: #0f172a; }

  /* ===== CONTENT BLOCKS ===== */
  .content-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; font-size: 11px; white-space: pre-wrap; line-height: 1.65; color: #334155; min-height: 32px; }
  .content-card.highlighted { background: linear-gradient(135deg, ${accent}08, ${accent}04); border-color: ${accent}30; border-left: 3px solid ${accent}; }
  .content-card.warning { background: #fffbeb; border-color: #fbbf2440; border-left: 3px solid #f59e0b; }
  .content-card.success { background: #f0fdf4; border-color: #bbf7d040; border-left: 3px solid #22c55e; }

  /* ===== BADGES ===== */
  .badge { display: inline-block; padding: 2px 10px; border-radius: 10px; font-size: 9px; font-weight: 700; letter-spacing: 0.3px; }

  /* ===== GPS ===== */
  .gps-strip { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-top: 8px; }
  .gps-card { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 8px 10px; }
  .gps-label { font-size: 8px; color: #3b82f6; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 700; margin-bottom: 2px; }
  .gps-value { font-size: 10px; color: #1e3a5f; font-weight: 600; font-family: 'Consolas', monospace; }

  /* ===== IMAGES ===== */
  .images-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 6px; }
  .images-grid img { width: 100%; height: 130px; object-fit: cover; border-radius: 6px; border: 1px solid #e2e8f0; }

  /* ===== SIGNATURES ===== */
  .sig-row { display: flex; justify-content: space-between; margin-top: 32px; gap: 60px; padding-top: 20px; border-top: 2px solid #e2e8f0; }
  .sig-block { flex: 1; text-align: center; }
  .sig-image { max-height: 60px; margin: 0 auto 8px; display: block; }
  .sig-line { border-top: 1.5px solid #94a3b8; margin-top: 50px; padding-top: 8px; }
  .sig-title { font-size: 9px; color: #64748b; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 600; }
  .sig-name { font-size: 11px; font-weight: 700; color: #1e293b; margin-top: 2px; }
  .sig-date { font-size: 9px; color: #94a3b8; margin-top: 1px; }

  /* ===== FOOTER ===== */
  .footer { margin-top: 28px; padding: 14px 44px; background: #f8fafc; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
  .footer-left { font-size: 8px; color: #94a3b8; }
  .footer-right { font-size: 8px; color: #94a3b8; text-align: right; }
  .footer-brand { color: ${accent}; font-weight: 700; }
  .footer-conf { background: #fef3c7; color: #92400e; padding: 1px 6px; border-radius: 3px; font-size: 7px; font-weight: 700; letter-spacing: 0.5px; }
</style></head><body>

<!-- ========== COVER HEADER ========== -->
<div class="cover-header">
  <div class="cover-top">
    <div class="cover-brand">
      ${data.companyLogo ? `<img src="${data.companyLogo}" class="cover-logo" alt="Logo"/>` : ''}
      <div>
        <div class="cover-company">${esc(data.companyName)}</div>
        <div class="cover-contact">
          ${[data.companyAddress, data.companyPhone, data.companyEmail, data.companyWebsite].filter(Boolean).map(s => esc(s)).join(' &bull; ')}
        </div>
      </div>
    </div>
    <div class="cover-meta">
      <div class="cover-label">Report ID</div>
      <div class="cover-value">${reportId}</div>
      <div style="margin-top: 6px;">
        <div class="cover-label">Generated</div>
        <div class="cover-value">${generatedAt}</div>
      </div>
    </div>
  </div>
  <div class="cover-title-row">
    <div>
      <div class="cover-title">Service Visit Report</div>
      <div class="cover-subtitle">${esc(v.visit_title) || 'Field Service Documentation'} &mdash; ${visitDate}</div>
    </div>
    <div class="cover-badges">
      <span class="cover-badge" style="background:${sc.bg}; color:${sc.text};">${(v.status || '').replace(/_/g, ' ').toUpperCase()}</span>
      <span class="cover-badge" style="background:${pc.bg}; color:${pc.text};">${(v.priority || '').toUpperCase()}</span>
      ${v.amc_contract_id ? `<span class="cover-badge" style="background:rgba(99,102,241,0.2); color:#818cf8;">AMC</span>` : ''}
    </div>
  </div>
</div>

<!-- ========== BODY ========== -->
<div class="body">

<!-- SUMMARY STRIP -->
<div class="summary-strip">
  <div class="summary-item">
    <div class="summary-label">Client</div>
    <div class="summary-value">${esc(v.client_name) || '—'}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Engineer(s)</div>
    <div class="summary-value">${esc(engineerNames)}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Visit Date</div>
    <div class="summary-value">${visitDateShort}</div>
  </div>
  <div class="summary-item">
    <div class="summary-label">Duration</div>
    <div class="summary-value">${duration}</div>
  </div>
</div>

<!-- VISIT DETAILS -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Visit Information</span>
  </div>
  <table class="data-table">
    <tr><td class="label">Visit Title</td><td class="value">${esc(v.visit_title) || '—'}</td><td class="label">Visit Type</td><td class="value" style="text-transform:capitalize;">${esc(v.visit_type)}</td></tr>
    <tr><td class="label">Visit Date</td><td class="value">${visitDate}</td><td class="label">Scheduled Time</td><td class="value">${esc(v.scheduled_time) || '—'}</td></tr>
    <tr><td class="label">Priority</td><td class="value"><span class="badge" style="background:${pc.bg}; color:${pc.text};">${(v.priority || '').toUpperCase()}</span></td><td class="label">Expected Duration</td><td class="value">${esc(v.expected_duration) || '—'}</td></tr>
    <tr><td class="label">Status</td><td class="value"><span class="badge" style="background:${sc.bg}; color:${sc.text};">${(v.status || '').replace(/_/g, ' ').toUpperCase()}</span></td><td class="label">Work Order</td><td class="value">${esc(v.work_order_id) || '—'}</td></tr>
  </table>
</div>

<!-- CLIENT & LOCATION -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Client &amp; Location</span>
  </div>
  <table class="data-table">
    <tr><td class="label">Client Name</td><td class="value">${esc(v.client_name) || '—'}</td><td class="label">Location</td><td class="value">${esc(v.location_name || v.location) || '—'}</td></tr>
    ${v.deal_title || v.lead_title ? `<tr>${v.deal_title ? `<td class="label">Linked Deal</td><td class="value">${esc(v.deal_title)}</td>` : '<td class="label"></td><td class="value"></td>'}${v.lead_title ? `<td class="label">Linked Lead</td><td class="value">${esc(v.lead_title)}</td>` : '<td class="label"></td><td class="value"></td>'}</tr>` : ''}
    ${v.amc_title ? `<tr><td class="label">AMC Contract</td><td class="value" colspan="3">${esc(v.amc_title)}</td></tr>` : ''}
  </table>
</div>

<!-- ENGINEER & TRACKING -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Engineer &amp; Time Tracking</span>
  </div>
  <table class="data-table">
    <tr><td class="label">Assigned Engineer(s)</td><td class="value">${esc(engineerNames)}</td><td class="label">Assigned By</td><td class="value">${esc(v.assigned_by_name) || '—'}</td></tr>
    <tr><td class="label">Check-In</td><td class="value">${checkIn}</td><td class="label">Check-Out</td><td class="value">${checkOut}</td></tr>
    <tr><td class="label">Actual Duration</td><td class="value" style="font-weight:700;">${duration}</td><td class="label">Distance Covered</td><td class="value">${v.distance_km != null ? v.distance_km + ' km' : '—'}</td></tr>
  </table>

  ${v.check_in_lat || v.check_out_lat ? `
  <div class="gps-strip">
    ${v.check_in_lat ? `<div class="gps-card"><div class="gps-label">Check-In GPS</div><div class="gps-value">${v.check_in_lat.toFixed(6)}, ${v.check_in_lng?.toFixed(6)}</div></div>` : ''}
    ${v.check_out_lat ? `<div class="gps-card"><div class="gps-label">Check-Out GPS</div><div class="gps-value">${v.check_out_lat.toFixed(6)}, ${v.check_out_lng?.toFixed(6)}</div></div>` : ''}
    ${v.distance_km != null ? `<div class="gps-card"><div class="gps-label">Distance</div><div class="gps-value">${v.distance_km} km</div></div>` : ''}
  </div>` : ''}
</div>

<!-- PROBLEM DESCRIPTION -->
${v.problem_description ? `
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Problem Description</span>
  </div>
  <div class="content-card highlighted">${esc(v.problem_description)}</div>
</div>` : ''}

<!-- INSTRUCTIONS -->
${v.instructions ? `
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Instructions</span>
  </div>
  <div class="content-card">${esc(v.instructions)}</div>
</div>` : ''}

<!-- WORK DONE SUMMARY -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Work Done Summary</span>
  </div>
  <div class="content-card">${esc(v.work_done_summary) || 'No work summary provided.'}</div>
  <table class="data-table" style="margin-top: 8px;">
    <tr>
      <td class="label">Resolution Status</td>
      <td class="value"><span class="badge" style="background:${v.issue_resolved ? '#dcfce7' : '#fef3c7'}; color:${v.issue_resolved ? '#166534' : '#92400e'};">${v.issue_resolved ? 'RESOLVED' : 'PENDING'}</span></td>
      <td class="label">Parts Used</td>
      <td class="value">${esc(v.parts_used) || 'None'}</td>
    </tr>
  </table>
</div>

<!-- ISSUES FOUND -->
${v.issues_found ? `
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Issues Found</span>
  </div>
  <div class="content-card warning">${esc(v.issues_found)}</div>
</div>` : ''}

<!-- RESOLUTION -->
${v.resolution ? `
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Resolution</span>
  </div>
  <div class="content-card success">${esc(v.resolution)}</div>
</div>` : ''}

<!-- REPORT NOTES -->
${v.report_notes ? `
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Additional Notes</span>
  </div>
  <div class="content-card">${esc(v.report_notes)}</div>
</div>` : ''}

<!-- CLIENT FEEDBACK -->
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Client Feedback</span>
  </div>
  <div class="content-card highlighted">${v.client_feedback ? `"${esc(v.client_feedback)}"` : 'No feedback provided.'}</div>
</div>

<!-- VISIT PHOTOS -->
${visitImages.length > 0 ? `
<div class="section">
  <div class="section-header">
    <div class="section-accent"></div>
    <span class="section-title">Visit Documentation (${visitImages.length} Photo${visitImages.length > 1 ? 's' : ''})</span>
  </div>
  <div class="images-grid">
    ${visitImages.map(url => `<img src="${url}" alt="Visit photo"/>`).join('')}
  </div>
</div>` : ''}

<!-- SIGNATURES -->
<div class="sig-row">
  <div class="sig-block">
    <div style="height: 60px;"></div>
    <div class="sig-line">
      <div class="sig-title">Engineer Signature</div>
      <div class="sig-name">${esc(engineerNames)}</div>
      <div class="sig-date">${visitDateShort}</div>
    </div>
  </div>
  <div class="sig-block">
    ${v.customer_signature_url
      ? `<img src="${v.customer_signature_url}" class="sig-image" alt="Client Signature"/>`
      : (v.customer_signature
        ? '<div style="height:60px; display:flex; align-items:center; justify-content:center;"><span style="background:#dcfce7; color:#166534; padding:4px 14px; border-radius:4px; font-size:10px; font-weight:700;">DIGITALLY SIGNED</span></div>'
        : '<div style="height: 60px;"></div>'
      )
    }
    <div class="sig-line">
      <div class="sig-title">Client / Authorized Signatory</div>
      <div class="sig-name">${v.customer_signature_url || v.customer_signature ? 'Verified' : 'Awaiting Signature'}</div>
      <div class="sig-date">${visitDateShort}</div>
    </div>
  </div>
</div>

</div><!-- end .body -->

<!-- FOOTER -->
<div class="footer">
  <div class="footer-left">
    <span class="footer-brand">${esc(data.companyName)}</span> &bull; Confidential Service Report<br/>
    ${[data.companyAddress, data.companyPhone, data.companyEmail].filter(Boolean).map(s => esc(s)).join(' &bull; ')}
  </div>
  <div class="footer-right">
    <span class="footer-conf">CONFIDENTIAL</span><br/>
    Report ID: ${reportId} &bull; Generated: ${generatedAt}<br/>
    This is a system-generated document.
  </div>
</div>

</body></html>`;
};

export const downloadServiceReportPdf = async (data: ServiceReportData): Promise<void> => {
  const html = generateServiceReportHtml(data);
  const clientName = (data.visit.client_name || 'Client').replace(/[^a-zA-Z0-9]/g, '_');
  const visitDate = data.visit.visit_date ? format(new Date(data.visit.visit_date), 'yyyy-MM-dd') : 'undated';
  const filename = `Visit_Report_${clientName}_${visitDate}.pdf`;

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.top = '-10000px';
  container.style.left = '-10000px';
  container.style.width = '794px';
  container.style.background = '#fff';

  // Extract body content only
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
