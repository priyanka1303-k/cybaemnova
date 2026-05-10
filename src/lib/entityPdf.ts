/**
 * entityPdf.ts — Generates branded single-record PDFs for Leads and Prospects.
 */
import jsPDF from 'jspdf';
import { getActiveBrand } from './branding/getActiveBrand';
import { applyBrandHeader, applyBrandFooter } from './branding/brandedPdf';

type Row = { label: string; value: string | number | null | undefined };

const BRAND = {
  primary: [79, 70, 229] as [number, number, number], // indigo
  text: [17, 24, 39] as [number, number, number],
  muted: [107, 114, 128] as [number, number, number],
  border: [229, 231, 235] as [number, number, number],
};

function fmt(v: any): string {
  if (v === null || v === undefined || v === '') return '—';
  if (v instanceof Date) return v.toLocaleString();
  if (typeof v === 'number') return String(v);
  return String(v);
}

function drawHeader(doc: jsPDF, title: string, subtitle: string) {
  doc.setFillColor(...BRAND.primary);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(title, 14, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(subtitle, 14, 22);
  doc.setFontSize(9);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 196, 14, { align: 'right' });
}

function drawSection(doc: jsPDF, title: string, rows: Row[], startY: number): number {
  let y = startY;
  doc.setTextColor(...BRAND.primary);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(title, 14, y);
  y += 2;
  doc.setDrawColor(...BRAND.border);
  doc.line(14, y, 196, y);
  y += 6;

  doc.setFontSize(9.5);
  rows.forEach(({ label, value }) => {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...BRAND.muted);
    doc.text(label, 14, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...BRAND.text);
    const text = fmt(value);
    const wrapped = doc.splitTextToSize(text, 110);
    doc.text(wrapped, 70, y);
    y += Math.max(6, wrapped.length * 5);
  });
  return y + 6;
}

function drawFooter(doc: jsPDF) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(...BRAND.muted);
    doc.text(`Page ${i} of ${pages}`, 196, 290, { align: 'right' });
    doc.text('Cybaem Nova CRM', 14, 290);
  }
}

export async function downloadLeadPDF(lead: any) {
  const doc = new jsPDF();
  const brand = await getActiveBrand();
  if (brand) {
    await applyBrandHeader(doc, brand);
  } else {
    drawHeader(doc, `Lead #${lead.lead_number ?? ''}`, lead.business_name || lead.contact_person || 'Lead Record');
  }

  let y = brand ? 26 : 38;
  if (brand) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text(`Lead #${lead.lead_number ?? ''}`, 14, y); y += 5;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...BRAND.muted);
    doc.text(lead.business_name || lead.contact_person || 'Lead Record', 14, y);
    doc.setTextColor(...BRAND.text); y += 6;
  }
  y = drawSection(doc, 'Contact', [
    { label: 'Contact Person', value: lead.contact_person },
    { label: 'Business Name', value: lead.business_name },
    { label: 'Email', value: lead.email },
    { label: 'Mobile', value: lead.mobile },
    { label: 'Alt Phone', value: lead.alt_phone },
    { label: 'Website', value: lead.website },
  ], y);

  y = drawSection(doc, 'Location', [
    { label: 'Address', value: lead.address },
    { label: 'City', value: lead.city },
    { label: 'State', value: lead.state },
    { label: 'Country', value: lead.country },
    { label: 'Pincode', value: lead.pincode },
  ], y);

  y = drawSection(doc, 'Status & Pipeline', [
    { label: 'Call Status', value: lead.call_status },
    { label: 'Lead Source', value: lead.lead_source },
    { label: 'Priority', value: lead.lead_priority },
    { label: 'Lead Score', value: lead.lead_score },
    { label: 'Service Category', value: lead.service_category },
    { label: 'Expected Amount', value: lead.expected_amount },
    { label: 'Campaign', value: lead.campaign_name },
  ], y);

  y = drawSection(doc, 'Notes & Activity', [
    { label: 'Notes', value: lead.notes },
    { label: 'Last Comment', value: lead.last_comment },
    { label: 'Next Follow-up', value: lead.next_follow_up_date },
    { label: 'Created At', value: lead.created_at ? new Date(lead.created_at).toLocaleString() : '' },
    { label: 'Updated At', value: lead.updated_at ? new Date(lead.updated_at).toLocaleString() : '' },
  ], y);

  if (brand) applyBrandFooter(doc, brand); else drawFooter(doc);
  doc.save(`Lead_${lead.lead_number || lead.id}.pdf`);
}

export async function downloadProspectPDF(prospect: any) {
  const doc = new jsPDF();
  const brand = await getActiveBrand();
  if (brand) {
    await applyBrandHeader(doc, brand);
  } else {
    drawHeader(doc, `Prospect ${prospect.prospect_number ? '#' + prospect.prospect_number : ''}`, prospect.business_name || prospect.contact_person || 'Prospect Record');
  }

  let y = brand ? 26 : 38;
  if (brand) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
    doc.text(`Prospect ${prospect.prospect_number ? '#' + prospect.prospect_number : ''}`, 14, y); y += 5;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...BRAND.muted);
    doc.text(prospect.business_name || prospect.contact_person || 'Prospect Record', 14, y);
    doc.setTextColor(...BRAND.text); y += 6;
  }
  y = drawSection(doc, 'Contact', [
    { label: 'Business Name', value: prospect.business_name },
    { label: 'Contact Person', value: prospect.contact_person },
    { label: 'Designation', value: prospect.designation },
    { label: 'Email', value: prospect.email },
    { label: 'Mobile', value: prospect.mobile },
    { label: 'Website', value: prospect.website },
  ], y);

  y = drawSection(doc, 'Location', [
    { label: 'Address', value: prospect.address },
    { label: 'City', value: prospect.city },
    { label: 'State', value: prospect.state },
    { label: 'Country', value: prospect.country },
    { label: 'Pincode', value: prospect.pincode },
  ], y);

  y = drawSection(doc, 'Classification', [
    { label: 'Status', value: prospect.status },
    { label: 'Source', value: prospect.source || prospect.prospect_source },
    { label: 'Service Category', value: prospect.service_category },
    { label: 'Tier', value: prospect.tier },
    { label: 'Industry', value: prospect.industry },
    { label: 'Tags', value: Array.isArray(prospect.tags) ? prospect.tags.join(', ') : prospect.tags },
  ], y);

  y = drawSection(doc, 'Notes & Activity', [
    { label: 'Description', value: prospect.description },
    { label: 'Notes', value: prospect.notes },
    { label: 'Last Contacted', value: prospect.last_contacted_at ? new Date(prospect.last_contacted_at).toLocaleString() : '' },
    { label: 'Created At', value: prospect.created_at ? new Date(prospect.created_at).toLocaleString() : '' },
    { label: 'Updated At', value: prospect.updated_at ? new Date(prospect.updated_at).toLocaleString() : '' },
  ], y);

  if (brand) applyBrandFooter(doc, brand); else drawFooter(doc);
  doc.save(`Prospect_${prospect.prospect_number || prospect.id}.pdf`);
}
