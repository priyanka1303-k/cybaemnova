import { format } from 'date-fns';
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
  const v = data.visit;
  const visitDate = v.visit_date ? format(new Date(v.visit_date), 'dd MMM yyyy') : '—';
  const checkIn = v.check_in_time ? format(new Date(v.check_in_time), 'dd MMM yyyy HH:mm') : '—';
  const checkOut = v.check_out_time ? format(new Date(v.check_out_time), 'dd MMM yyyy HH:mm') : '—';

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<style>
  @page { margin: 15mm; size: A4; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px; color: #1f2937; line-height: 1.5; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid ${accent}; padding-bottom: 16px; margin-bottom: 20px; }
  .header-left { display: flex; align-items: center; gap: 12px; }
  .logo { max-height: 50px; max-width: 140px; object-fit: contain; }
  .company-name { font-size: 20px; font-weight: 700; color: ${accent}; }
  .company-info { font-size: 11px; color: #6b7280; }
  .report-title-box { background: ${accent}; color: white; padding: 10px 20px; border-radius: 6px; text-align: center; margin-bottom: 20px; }
  .report-title-box h2 { font-size: 16px; margin: 0; font-weight: 700; letter-spacing: 1px; }
  .report-title-box p { font-size: 11px; margin: 4px 0 0; opacity: 0.85; }
  .section { margin-bottom: 18px; }
  .section-title { font-size: 13px; font-weight: 700; color: ${accent}; border-bottom: 1.5px solid ${accent}33; padding-bottom: 4px; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 20px; }
  .field { display: flex; gap: 6px; font-size: 12px; padding: 4px 0; }
  .field-label { color: #6b7280; font-weight: 600; min-width: 120px; }
  .field-value { color: #111827; }
  .summary-box { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 12px; font-size: 12px; white-space: pre-wrap; min-height: 40px; }
  .status-badge { display: inline-block; padding: 2px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; }
  .resolved { background: #dcfce7; color: #166534; }
  .pending { background: #fef3c7; color: #92400e; }
  .signature-row { display: flex; justify-content: space-between; margin-top: 40px; gap: 40px; }
  .sig-block { flex: 1; text-align: center; }
  .sig-line { border-top: 1px solid #9ca3af; margin-top: 50px; padding-top: 6px; font-size: 12px; color: #6b7280; }
  .footer { margin-top: 30px; border-top: 2px solid ${accent}22; padding-top: 10px; text-align: center; font-size: 10px; color: #9ca3af; }
  .gps-box { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 10px; margin-top: 8px; }
  .gps-box .field { font-size: 11px; }
  .amc-tag { background: #dbeafe; color: #1e40af; padding: 2px 8px; border-radius: 8px; font-size: 10px; font-weight: 600; margin-left: 8px; }
</style></head><body>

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

<div class="report-title-box">
  <h2>SERVICE REPORT</h2>
  <p>Visit ID: ${esc(v.id.slice(0, 8).toUpperCase())}${v.amc_title ? `<span class="amc-tag">AMC: ${esc(v.amc_title)}</span>` : ''}</p>
</div>

<div class="section">
  <div class="section-title">Visit Details</div>
  <div class="grid">
    <div class="field"><span class="field-label">Visit Title:</span><span class="field-value">${esc(v.visit_title) || '—'}</span></div>
    <div class="field"><span class="field-label">Visit Date:</span><span class="field-value">${visitDate}</span></div>
    <div class="field"><span class="field-label">Visit Type:</span><span class="field-value">${esc(v.visit_type)}</span></div>
    <div class="field"><span class="field-label">Priority:</span><span class="field-value">${esc(v.priority)}</span></div>
    <div class="field"><span class="field-label">Scheduled Time:</span><span class="field-value">${esc(v.scheduled_time) || '—'}</span></div>
    <div class="field"><span class="field-label">Expected Duration:</span><span class="field-value">${esc(v.expected_duration) || '—'}</span></div>
  </div>
</div>

<div class="section">
  <div class="section-title">Client Details</div>
  <div class="grid">
    <div class="field"><span class="field-label">Client Name:</span><span class="field-value">${esc(v.client_name) || '—'}</span></div>
    <div class="field"><span class="field-label">Location:</span><span class="field-value">${esc(v.location) || '—'}</span></div>
    ${v.deal_title ? `<div class="field"><span class="field-label">Deal:</span><span class="field-value">${esc(v.deal_title)}</span></div>` : ''}
    ${v.amc_title ? `<div class="field"><span class="field-label">AMC Contract:</span><span class="field-value">${esc(v.amc_title)}</span></div>` : ''}
  </div>
</div>

<div class="section">
  <div class="section-title">Engineer Details</div>
  <div class="grid">
    <div class="field"><span class="field-label">Engineer(s):</span><span class="field-value">${esc(v.engineer_name) || '—'}</span></div>
    <div class="field"><span class="field-label">Assigned By:</span><span class="field-value">${esc(v.assigned_by_name) || '—'}</span></div>
    <div class="field"><span class="field-label">Check-In:</span><span class="field-value">${checkIn}</span></div>
    <div class="field"><span class="field-label">Check-Out:</span><span class="field-value">${checkOut}</span></div>
  </div>
  ${v.check_in_lat || v.check_out_lat ? `
  <div class="gps-box">
    <div class="grid">
      ${v.check_in_lat ? `<div class="field"><span class="field-label">Check-In GPS:</span><span class="field-value">${v.check_in_lat.toFixed(5)}, ${v.check_in_lng?.toFixed(5)}</span></div>` : ''}
      ${v.check_out_lat ? `<div class="field"><span class="field-label">Check-Out GPS:</span><span class="field-value">${v.check_out_lat.toFixed(5)}, ${v.check_out_lng?.toFixed(5)}</span></div>` : ''}
      ${v.distance_km != null ? `<div class="field"><span class="field-label">Distance:</span><span class="field-value">${v.distance_km} km</span></div>` : ''}
    </div>
  </div>` : ''}
</div>

<div class="section">
  <div class="section-title">Problem Description</div>
  <div class="summary-box">${esc(v.problem_description) || 'N/A'}</div>
</div>

<div class="section">
  <div class="section-title">Work Summary</div>
  <div class="summary-box">${esc(v.work_done_summary) || 'N/A'}</div>
  <div style="margin-top: 10px;">
    <div class="grid">
      <div class="field">
        <span class="field-label">Resolution Status:</span>
        <span class="field-value"><span class="status-badge ${v.issue_resolved ? 'resolved' : 'pending'}">${v.issue_resolved ? 'Resolved' : 'Pending'}</span></span>
      </div>
      <div class="field"><span class="field-label">Parts Used:</span><span class="field-value">${esc(v.parts_used) || 'None'}</span></div>
    </div>
  </div>
</div>

${v.report_notes ? `
<div class="section">
  <div class="section-title">Additional Notes</div>
  <div class="summary-box">${esc(v.report_notes)}</div>
</div>` : ''}

<div class="section">
  <div class="section-title">Client Feedback</div>
  <div class="summary-box">${esc(v.client_feedback) || 'No feedback provided'}</div>
</div>

<div class="signature-row">
  <div class="sig-block">
    <div class="sig-line">Engineer Signature<br/><strong>${esc(v.engineer_name) || '—'}</strong></div>
  </div>
  <div class="sig-block">
    <div class="sig-line">Client Signature<br/>${v.customer_signature ? '<strong style="color: #166534;">✓ Signed</strong>' : '<em style="color: #9ca3af;">Not obtained</em>'}</div>
  </div>
</div>

<div class="footer">
  This is a system-generated service report from ${esc(data.companyName)} · Generated on ${format(new Date(), 'dd MMM yyyy HH:mm')}
</div>

</body></html>`;
};

export const downloadServiceReportPdf = (data: ServiceReportData): void => {
  const html = generateServiceReportHtml(data);
  const clientName = (data.visit.client_name || 'Client').replace(/[^a-zA-Z0-9]/g, '_');
  const visitDate = data.visit.visit_date ? format(new Date(data.visit.visit_date), 'yyyy-MM-dd') : 'undated';
  const filename = `Service_Report_${clientName}_${visitDate}`;

  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.document.title = filename;
  setTimeout(() => win.print(), 500);
};
