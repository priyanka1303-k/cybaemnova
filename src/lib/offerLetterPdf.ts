import { formatDate } from './formatters';

export interface OfferLetterPdfData {
  candidateName: string;
  jobTitle: string;
  department?: string;
  salaryCTC?: string;
  joiningDate?: string;
  location?: string;
  reportingManager?: string;
  letterContent: string;

  // Company branding
  companyName: string;
  companyLogo?: string;
  companyAddress?: string;
  companyEmail?: string;
  companyPhone?: string;
  companyWebsite?: string;
  brandColor?: string;

  // Signature
  signatoryName?: string;
  signatoryDesignation?: string;
  signatureDate?: string;
}

const escapeHtml = (str: string) =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const generateOfferLetterHtml = (data: OfferLetterPdfData): string => {
  const accent = data.brandColor || '#1e40af';
  const accentLight = accent + '12';
  const today = data.signatureDate || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });

  const contentParagraphs = data.letterContent
    .split('\n')
    .map(line => {
      const trimmed = line.trim();
      if (!trimmed) return '<div style="height:14px"></div>';
      if (trimmed.startsWith('•') || trimmed.startsWith('-')) {
        return `<div style="padding-left:20px;margin:3px 0;position:relative;">
          <span style="position:absolute;left:6px;">•</span>${escapeHtml(trimmed.replace(/^[•\-]\s*/, ''))}
        </div>`;
      }
      return `<p style="margin:6px 0;line-height:1.75;">${escapeHtml(trimmed)}</p>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Offer Letter — ${escapeHtml(data.candidateName)}</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', -apple-system, Arial, Helvetica, sans-serif;
      color: #1f2937;
      background: #ffffff;
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      position: relative;
    }

    /* ── Header ── */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 32px 48px 20px;
      border-bottom: 3px solid ${accent};
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .header-logo {
      max-height: 52px;
      max-width: 160px;
      object-fit: contain;
    }
    .company-name {
      font-size: 22px;
      font-weight: 700;
      color: ${accent};
      letter-spacing: -0.3px;
    }
    .header-right {
      text-align: right;
      font-size: 11.5px;
      color: #6b7280;
      line-height: 1.65;
    }

    /* ── Title Banner ── */
    .title-banner {
      background: ${accent};
      color: #ffffff;
      text-align: center;
      padding: 14px 48px;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: 3px;
      text-transform: uppercase;
    }

    /* ── Date / Ref ── */
    .date-row {
      padding: 18px 48px 0;
      font-size: 12px;
      color: #6b7280;
      text-align: right;
    }

    /* ── Body ── */
    .body {
      padding: 18px 48px 0;
      font-size: 13.5px;
      line-height: 1.75;
      color: #374151;
    }

    /* ── Details table ── */
    .details-table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0 20px;
    }
    .details-table td {
      padding: 8px 14px;
      font-size: 13px;
      border-bottom: 1px solid #e5e7eb;
    }
    .details-table td:first-child {
      width: 180px;
      font-weight: 600;
      color: #1f2937;
      background: #f9fafb;
    }

    /* ── Signature ── */
    .signature-block {
      margin-top: 48px;
      padding: 0 48px 32px;
    }
    .sig-line {
      width: 200px;
      border-top: 1px solid #9ca3af;
      margin-bottom: 6px;
    }
    .sig-name {
      font-weight: 700;
      font-size: 14px;
      color: #1f2937;
    }
    .sig-designation {
      font-size: 12px;
      color: #6b7280;
    }
    .sig-date {
      margin-top: 4px;
      font-size: 11px;
      color: #9ca3af;
    }

    /* ── Footer ── */
    .footer {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      background: ${accent};
      color: rgba(255,255,255,0.85);
      text-align: center;
      padding: 10px 48px;
      font-size: 10.5px;
      letter-spacing: 0.3px;
    }

    @media print {
      body { width: 100%; margin: 0; }
      .footer { position: fixed; }
    }
  </style>
</head>
<body>

  <!-- Header -->
  <div class="header">
    <div class="header-left">
      ${data.companyLogo ? `<img src="${data.companyLogo}" alt="Logo" class="header-logo" />` : ''}
      <span class="company-name">${escapeHtml(data.companyName)}</span>
    </div>
    <div class="header-right">
      ${data.companyAddress ? `${escapeHtml(data.companyAddress)}<br/>` : ''}
      ${data.companyEmail ? `${escapeHtml(data.companyEmail)}<br/>` : ''}
      ${data.companyPhone ? `${escapeHtml(data.companyPhone)}<br/>` : ''}
      ${data.companyWebsite ? `${escapeHtml(data.companyWebsite)}` : ''}
    </div>
  </div>

  <!-- Title Banner -->
  <div class="title-banner">Offer Letter</div>

  <!-- Date -->
  <div class="date-row">Date: ${today}</div>

  <!-- Body -->
  <div class="body">
    ${contentParagraphs}

    ${(data.department || data.salaryCTC || data.joiningDate || data.location || data.reportingManager) ? `
    <table class="details-table">
      ${data.jobTitle ? `<tr><td>Position</td><td>${escapeHtml(data.jobTitle)}</td></tr>` : ''}
      ${data.department ? `<tr><td>Department</td><td>${escapeHtml(data.department)}</td></tr>` : ''}
      ${data.salaryCTC ? `<tr><td>Annual CTC</td><td>${escapeHtml(data.salaryCTC)}</td></tr>` : ''}
      ${data.joiningDate ? `<tr><td>Joining Date</td><td>${escapeHtml(data.joiningDate)}</td></tr>` : ''}
      ${data.location ? `<tr><td>Work Location</td><td>${escapeHtml(data.location)}</td></tr>` : ''}
      ${data.reportingManager ? `<tr><td>Reporting Manager</td><td>${escapeHtml(data.reportingManager)}</td></tr>` : ''}
    </table>
    ` : ''}
  </div>

  <!-- Signature -->
  <div class="signature-block">
    <div class="sig-line"></div>
    <div class="sig-name">${escapeHtml(data.signatoryName || 'Authorized Signatory')}</div>
    <div class="sig-designation">${escapeHtml(data.signatoryDesignation || 'HR Department')}</div>
    <div class="sig-date">${today}</div>
  </div>

  <!-- Footer -->
  <div class="footer">
    ${escapeHtml(data.companyName)}${data.companyWebsite ? ` &nbsp;|&nbsp; ${escapeHtml(data.companyWebsite)}` : ''}${data.companyEmail ? ` &nbsp;|&nbsp; ${escapeHtml(data.companyEmail)}` : ''}
    <br/>This is a confidential document intended only for the named recipient.
  </div>

</body>
</html>`;
};

export const previewOfferLetter = (data: OfferLetterPdfData): void => {
  const html = generateOfferLetterHtml(data);
  const win = window.open('', '_blank');
  if (!win) {
    alert('Please allow popups to preview the offer letter');
    return;
  }
  win.document.write(html);
  win.document.close();
};

export const downloadOfferLetterPdf = (data: OfferLetterPdfData): void => {
  const html = generateOfferLetterHtml(data);
  const win = window.open('', '_blank');
  if (!win) {
    alert('Please allow popups to download the PDF');
    return;
  }
  win.document.write(html);
  win.document.close();
  win.onload = () => {
    win.print();
  };
};
