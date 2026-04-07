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
  brandColor?: string;
}

const esc = (str: string | null | undefined): string =>
  (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const generateServiceReportHtml = (data: ServiceReportData): string => {
  const accent = data.brandColor || '#1e40af';
  const accentLight = accent + '15';
  const v = data.visit;
  const visitDate = v.visit_date ? format(new Date(v.visit_date), 'dd MMM yyyy') : '—';
  const checkIn = v.check_in_time ? format(new Date(v.check_in_time), 'dd MMM yyyy HH:mm') : '—';
  const checkOut = v.check_out_time ? format(new Date(v.check_out_time), 'dd MMM yyyy HH:mm') : '—';
  const visitImages = (v.visit_images as string[] | null) || [];

  const engineerNames = v.assigned_engineers && v.assigned_engineers.length > 0
    ? v.assigned_engineers.map(e => e.name).join(', ')
    : v.engineer_name || '—';

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, Helvetica, sans-serif; font-size: 12px; color: #1f2937; line-height: 1.55; width: 794px; padding: 40px 44px; background: #fff; }

  .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 14px; }
  .header-left { display: flex; align-items: center; gap: 14px; }
  .logo { max-height: 48px; max-width: 140px; object-fit: contain; }
  .company-name { font-size: 22px; font-weight: 800; color: ${accent}; letter-spacing: -0.3px; }
  .company-info { font-size: 10px; color: #6b7280; margin-top: 2px; }

  .title-bar { background: ${accent}; color: white; padding: 10px 18px; border-radius: 6px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; }
  .title-bar h2 { font-size: 15px; margin: 0; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; }
  .title-bar .meta { font-size: 10px; opacity: 0.85; text-align: right; }
  .amc-tag { background: rgba(255,255,255,0.2); padding: 2px 8px; border-radius: 8px; font-size: 9px; font-weight: 600; margin-left: 10px; }

  .divider { border: none; border-top: 2px solid ${accent}22; margin: 0 0 18px; }

  .section { margin-bottom: 16px; }
  .section-header { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; padding-bottom: 5px; border-bottom: 2px solid ${accent}; }
  .section-icon { font-size: 14px; }
  .section-title { font-size: 12px; font-weight: 700; color: ${accent}; text-transform: uppercase; letter-spacing: 0.8px; }

  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; }
  .info-row { display: flex; gap: 8px; font-size: 11px; padding: 4px 0; border-bottom: 1px solid #f3f4f6; }
  .info-label { color: #6b7280; font-weight: 600; min-width: 130px; flex-shrink: 0; }
  .info-value { color: #111827; }

  .content-box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px 16px; font-size: 11.5px; white-space: pre-wrap; min-height: 36px; line-height: 1.6; }
  .content-box.accent { background: ${accentLight}; border-color: ${accent}33; }

  .status-badge { display: inline-block; padding: 3px 12px; border-radius: 12px; font-size: 10px; font-weight: 700; letter-spacing: 0.3px; }
  .resolved { background: #dcfce7; color: #166534; }
  .pending { background: #fef3c7; color: #92400e; }

  .gps-box { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 12px; margin-top: 8px; }
  .gps-box .info-row { border-bottom: none; font-size: 10px; }

  .images-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
  .images-grid img { width: 100%; height: 120px; object-fit: cover; border-radius: 6px; border: 1px solid #e5e7eb; }

  .signature-row { display: flex; justify-content: space-between; margin-top: 30px; gap: 50px; }
  .sig-block { flex: 1; text-align: center; }
  .sig-image { max-height: 70px; margin: 0 auto 6px; display: block; }
  .sig-line { border-top: 1px solid #9ca3af; margin-top: 10px; padding-top: 8px; font-size: 11px; color: #6b7280; }
  .sig-name { font-weight: 600; color: #374151; font-size: 11px; margin-top: 2px; }

  .footer { margin-top: 28px; border-top: 2px solid ${accent}22; padding-top: 10px; text-align: center; font-size: 9px; color: #9ca3af; }
  .footer-brand { color: ${accent}; font-weight: 600; }
</style></head><body>

<!-- HEADER -->
<div class="header">
  <div class="header-left">
    ${data.companyLogo ? `<img src="${data.companyLogo}" class="logo" alt="Logo"/>` : ''}
    <div>
      <div class="company-name">${esc(data.companyName)}</div>
      <div class="company-info">
        ${data.companyAddress ? esc(data.companyAddress) + '<br/>' : ''}
        ${data.companyPhone ? 'Phone: ' + esc(data.companyPhone) : ''} ${data.companyEmail ? ' | ' + esc(data.companyEmail) : ''}
      </div>
    </div>
  </div>
</div>

<!-- TITLE BAR -->
<div class="title-bar">
  <h2>SERVICE VISIT REPORT${v.amc_title ? `<span class="amc-tag">AMC: ${esc(v.amc_title)}</span>` : ''}</h2>
  <div class="meta">
    Report ID: ${esc(v.id.slice(0, 8).toUpperCase())}<br/>
    ${visitDate}
  </div>
</div>

<!-- VISIT DETAILS -->
<div class="section">
  <div class="section-header">
    <span class="section-title">VISIT DETAILS</span>
  </div>
  <div class="info-grid">
    <div class="info-row"><span class="info-label">Visit Title:</span><span class="info-value">${esc(v.visit_title) || '—'}</span></div>
    <div class="info-row"><span class="info-label">Visit Date:</span><span class="info-value">${visitDate}</span></div>
    <div class="info-row"><span class="info-label">Visit Type:</span><span class="info-value" style="text-transform:capitalize;">${esc(v.visit_type)}</span></div>
    <div class="info-row"><span class="info-label">Priority:</span><span class="info-value" style="text-transform:capitalize;">${esc(v.priority)}</span></div>
    <div class="info-row"><span class="info-label">Scheduled Time:</span><span class="info-value">${esc(v.scheduled_time) || '—'}</span></div>
    <div class="info-row"><span class="info-label">Expected Duration:</span><span class="info-value">${esc(v.expected_duration) || '—'}</span></div>
    <div class="info-row"><span class="info-label">Status:</span><span class="info-value" style="text-transform:capitalize;">${esc(v.status)}</span></div>
  </div>
</div>

<!-- CLIENT DETAILS -->
<div class="section">
  <div class="section-header">
    <span class="section-title">CLIENT DETAILS</span>
  </div>
  <div class="info-grid">
    <div class="info-row"><span class="info-label">Client Name:</span><span class="info-value">${esc(v.client_name) || '—'}</span></div>
    <div class="info-row"><span class="info-label">Location:</span><span class="info-value">${esc(v.location_name || v.location) || '—'}</span></div>
    ${v.deal_title ? `<div class="info-row"><span class="info-label">Linked Deal:</span><span class="info-value">${esc(v.deal_title)}</span></div>` : ''}
    ${v.lead_title ? `<div class="info-row"><span class="info-label">Linked Lead:</span><span class="info-value">${esc(v.lead_title)}</span></div>` : ''}
    ${v.amc_title ? `<div class="info-row"><span class="info-label">AMC Contract:</span><span class="info-value">${esc(v.amc_title)}</span></div>` : ''}
  </div>
</div>

<!-- ENGINEER DETAILS -->
<div class="section">
  <div class="section-header">
    <span class="section-title">ENGINEER DETAILS</span>
  </div>
  <div class="info-grid">
    <div class="info-row"><span class="info-label">Engineer(s):</span><span class="info-value">${esc(engineerNames)}</span></div>
    <div class="info-row"><span class="info-label">Assigned By:</span><span class="info-value">${esc(v.assigned_by_name) || '—'}</span></div>
    <div class="info-row"><span class="info-label">Check-In:</span><span class="info-value">${checkIn}</span></div>
    <div class="info-row"><span class="info-label">Check-Out:</span><span class="info-value">${checkOut}</span></div>
  </div>
  ${v.check_in_lat || v.check_out_lat ? `
  <div class="gps-box">
    <div class="info-grid">
      ${v.check_in_lat ? `<div class="info-row"><span class="info-label">Check-In GPS:</span><span class="info-value">${v.check_in_lat.toFixed(5)}, ${v.check_in_lng?.toFixed(5)}</span></div>` : ''}
      ${v.check_out_lat ? `<div class="info-row"><span class="info-label">Check-Out GPS:</span><span class="info-value">${v.check_out_lat.toFixed(5)}, ${v.check_out_lng?.toFixed(5)}</span></div>` : ''}
      ${v.distance_km != null ? `<div class="info-row"><span class="info-label">Distance:</span><span class="info-value">${v.distance_km} km</span></div>` : ''}
    </div>
  </div>` : ''}
</div>

<!-- PROBLEM DESCRIPTION -->
${v.problem_description ? `
<div class="section">
  <div class="section-header">
    <span class="section-title">PROBLEM DESCRIPTION</span>
  </div>
  <div class="content-box">${esc(v.problem_description)}</div>
</div>` : ''}

<!-- WORK SUMMARY -->
<div class="section">
  <div class="section-header">
    <span class="section-title">WORK SUMMARY</span>
  </div>
  <div class="content-box">${esc(v.work_done_summary) || 'N/A'}</div>
  <div style="margin-top: 10px;">
    <div class="info-grid">
      <div class="info-row">
        <span class="info-label">Resolution Status:</span>
        <span class="info-value"><span class="status-badge ${v.issue_resolved ? 'resolved' : 'pending'}">${v.issue_resolved ? 'Resolved' : 'Pending'}</span></span>
      </div>
      <div class="info-row"><span class="info-label">Parts Used:</span><span class="info-value">${esc(v.parts_used) || 'None'}</span></div>
    </div>
  </div>
</div>

<!-- ISSUES FOUND -->
${v.issues_found ? `
<div class="section">
  <div class="section-header">
    <span class="section-title">ISSUES FOUND</span>
  </div>
  <div class="content-box accent">${esc(v.issues_found)}</div>
</div>` : ''}

<!-- RESOLUTION -->
${v.resolution ? `
<div class="section">
  <div class="section-header">
    <span class="section-title">RESOLUTION</span>
  </div>
  <div class="content-box">${esc(v.resolution)}</div>
</div>` : ''}

<!-- ADDITIONAL NOTES -->
${v.report_notes ? `
<div class="section">
  <div class="section-header">
    <span class="section-title">ADDITIONAL NOTES</span>
  </div>
  <div class="content-box">${esc(v.report_notes)}</div>
</div>` : ''}

<!-- CLIENT FEEDBACK -->
<div class="section">
  <div class="section-header">
    <span class="section-title">CLIENT FEEDBACK</span>
  </div>
  <div class="content-box accent">${esc(v.client_feedback) || 'No feedback provided'}</div>
</div>

<!-- VISIT IMAGES -->
${visitImages.length > 0 ? `
<div class="section">
  <div class="section-header">
    <span class="section-title">VISIT PHOTOS (${visitImages.length})</span>
  </div>
  <div class="images-grid">
    ${visitImages.map(url => `<img src="${url}" alt="Visit photo"/>`).join('')}
  </div>
</div>` : ''}

<!-- SIGNATURES -->
<div class="signature-row">
  <div class="sig-block">
    ${v.customer_signature_url ? '' : '<div style="height:70px;"></div>'}
    <div class="sig-line">Engineer Signature</div>
    <div class="sig-name">${esc(engineerNames)}</div>
  </div>
  <div class="sig-block">
    ${v.customer_signature_url
      ? `<img src="${v.customer_signature_url}" class="sig-image" alt="Client Signature"/>`
      : (v.customer_signature
        ? '<div style="height:70px; display:flex; align-items:center; justify-content:center;"><span style="color:#166534; font-weight:700;">Signed</span></div>'
        : '<div style="height:70px;"></div>'
      )
    }
    <div class="sig-line">Client Signature</div>
    <div class="sig-name">${v.customer_signature_url || v.customer_signature ? 'Verified' : 'Not obtained'}</div>
  </div>
</div>

<!-- FOOTER -->
<div class="footer">
  <span class="footer-brand">${esc(data.companyName)}</span> &middot; System-Generated Service Report &middot; ${format(new Date(), 'dd MMM yyyy HH:mm')}
</div>

</body></html>`;
};

export const downloadServiceReportPdf = async (data: ServiceReportData): Promise<void> => {
  const html = generateServiceReportHtml(data);
  const clientName = (data.visit.client_name || 'Client').replace(/[^a-zA-Z0-9]/g, '_');
  const visitDate = data.visit.visit_date ? format(new Date(data.visit.visit_date), 'yyyy-MM-dd') : 'undated';
  const filename = `Visit_Report_${clientName}_${visitDate}.pdf`;

  // Create a hidden container to render the HTML
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.top = '-10000px';
  container.style.left = '-10000px';
  container.style.width = '794px'; // A4 width at 96dpi
  container.style.background = '#fff';
  container.innerHTML = html.replace(/<!DOCTYPE html>[\s\S]*?<body>/, '').replace(/<\/body>[\s\S]*<\/html>/, '');

  // Apply body styles
  const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
  if (styleMatch) {
    const style = document.createElement('style');
    style.textContent = styleMatch[1];
    container.prepend(style);
  }

  document.body.appendChild(container);

  try {
    // Wait for fonts/images to load
    await new Promise(r => setTimeout(r, 300));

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
