import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SECTIONS, RATING_OPTIONS, finalRatingLabel } from '@/lib/appraisal/sections';
import type { Appraisal, AppraisalResponse, AppraisalGoal } from '@/hooks/useAppraisals';

interface Signature { role: string; signer_name: string | null; signature_data_url: string; signed_at: string }
interface Args {
  appraisal: Appraisal;
  cycleName?: string;
  employeeName?: string;
  managerName?: string;
  deptHeadName?: string;
  responses: AppraisalResponse[];
  goals: AppraisalGoal[];
  signatures: Signature[];
}

const ratingLabel = (v: number | null | undefined) =>
  v ? (RATING_OPTIONS.find(o => o.value === Math.round(v))?.label || String(v)) : '—';

export const generateAppraisalPdf = async ({
  appraisal, cycleName, employeeName, managerName, deptHeadName,
  responses, goals, signatures,
}: Args): Promise<jsPDF> => {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  let y = 40;

  doc.setFontSize(16); doc.setFont('helvetica', 'bold');
  doc.text('Performance Appraisal Report', W / 2, y, { align: 'center' });
  y += 18;
  doc.setFontSize(10); doc.setFont('helvetica', 'normal');
  doc.text(cycleName || 'Appraisal Cycle', W / 2, y, { align: 'center' });
  y += 24;

  // Header table
  autoTable(doc, {
    startY: y, theme: 'grid', styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [240, 240, 240], textColor: 20 },
    body: [
      ['Employee', employeeName || appraisal.employee_user_id.slice(0, 8), 'Department', appraisal.department_key || '—'],
      ['Designation', appraisal.designation || '—', 'Status', appraisal.status.replace(/_/g, ' ')],
      ['Manager', managerName || '—', 'Dept Head', deptHeadName || '—'],
    ],
  });
  y = (doc as any).lastAutoTable.finalY + 14;

  // Scores
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
  doc.text('Performance Score Summary', 40, y); y += 8;
  autoTable(doc, {
    startY: y, theme: 'grid', styles: { fontSize: 9, cellPadding: 4, halign: 'center' },
    head: [['Self (20%)','Manager (40%)','Dept Head (20%)','HR (10%)','Attendance (5%)','Learning (5%)','Final','Rating']],
    body: [[
      appraisal.self_score ?? '—', appraisal.manager_score ?? '—', appraisal.dept_head_score ?? '—',
      appraisal.hr_score ?? '—', appraisal.attendance_score ?? '—', appraisal.learning_score ?? '—',
      appraisal.final_score ?? '—', finalRatingLabel(appraisal.final_score),
    ].map(v => String(v))],
  });
  y = (doc as any).lastAutoTable.finalY + 14;

  // KRA Goals
  if (goals.length) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    doc.text('1. Goals / KRA Achievement', 40, y); y += 6;
    autoTable(doc, {
      startY: y, theme: 'striped', styles: { fontSize: 8, cellPadding: 3 },
      head: [['Goal', 'Target', 'Achievement', '%', 'Business Impact', 'Mgr Rating']],
      body: goals.map(g => [
        g.goal_title, g.target || '—', g.achievement || '—',
        g.completion_pct != null ? `${g.completion_pct}%` : '—',
        g.business_impact || '—', g.manager_rating ?? '—',
      ]),
    });
    y = (doc as any).lastAutoTable.finalY + 12;
  }

  // Sections
  for (const s of SECTIONS) {
    if (s.key === 'goals') continue;
    const items = responses.filter(r => r.section_key === s.key);
    if (items.length === 0) continue;
    if (y > 700) { doc.addPage(); y = 40; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    doc.text(s.label, 40, y); y += 6;

    if (s.type === 'rating_grid') {
      autoTable(doc, {
        startY: y, theme: 'striped', styles: { fontSize: 8, cellPadding: 3 },
        head: [['Competency', 'Self Rating', 'Self Comment', 'Mgr Rating', 'Mgr Comment']],
        body: items.map(r => [
          r.item_label || r.item_key,
          ratingLabel(r.self_rating), r.self_comment || '—',
          ratingLabel(r.manager_rating), r.manager_comment || '—',
        ]),
        columnStyles: { 0: { cellWidth: 130 }, 2: { cellWidth: 110 }, 4: { cellWidth: 110 } },
      });
    } else {
      autoTable(doc, {
        startY: y, theme: 'plain', styles: { fontSize: 9, cellPadding: 3 },
        body: items.map(r => [`• ${r.item_label || r.self_comment || '—'}`]),
      });
    }
    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // Reviewer summary
  if (y > 650) { doc.addPage(); y = 40; }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
  doc.text('Reviewer Summary', 40, y); y += 6;
  autoTable(doc, {
    startY: y, theme: 'grid', styles: { fontSize: 9, cellPadding: 4 },
    body: [
      ['Manager Strengths', appraisal.manager_strengths || '—'],
      ['Improvement Areas', appraisal.manager_improvements || '—'],
      ['Manager Comments', appraisal.manager_comments || '—'],
      ['Dept Head Comments', appraisal.dept_head_comments || '—'],
      ['HR Comments', appraisal.hr_comments || '—'],
      ['Promotion Recommended', appraisal.promotion_recommended ? 'Yes' : 'No'],
      ['Increment Recommended', appraisal.increment_recommended_pct != null ? `${appraisal.increment_recommended_pct}%` : '—'],
      ['Employee Acknowledgement', appraisal.employee_acknowledgement || '—'],
    ],
    columnStyles: { 0: { cellWidth: 160, fontStyle: 'bold' } },
  });
  y = (doc as any).lastAutoTable.finalY + 18;

  // Signatures
  if (signatures.length) {
    if (y > 600) { doc.addPage(); y = 40; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    doc.text('Signatures', 40, y); y += 10;
    const colWidth = (W - 80) / Math.min(signatures.length, 3);
    let x = 40; let rowStart = y;
    for (let i = 0; i < signatures.length; i++) {
      const sig = signatures[i];
      if (i > 0 && i % 3 === 0) { y = rowStart + 90; rowStart = y; x = 40; }
      try { doc.addImage(sig.signature_data_url, 'PNG', x, y, colWidth - 10, 40); } catch {}
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
      doc.text(`${sig.role.replace(/_/g, ' ').toUpperCase()}`, x, y + 50);
      doc.text(`${sig.signer_name || ''}`, x, y + 60);
      doc.text(new Date(sig.signed_at).toLocaleString(), x, y + 70);
      x += colWidth;
    }
    y = rowStart + 90;
  }

  // Footer
  const pages = (doc as any).internal.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFontSize(8); doc.setTextColor(120);
    doc.text(`Page ${p} of ${pages}`, W - 40, doc.internal.pageSize.getHeight() - 20, { align: 'right' });
    doc.text(`Generated ${new Date().toLocaleString()}`, 40, doc.internal.pageSize.getHeight() - 20);
  }

  return doc;
};
