export interface OfferLetterPdfData {
  candidateName: string;
  jobTitle: string;
  department?: string;
  salaryCTC?: string;
  joiningDate?: string;
  location?: string;
  reportingManager?: string;
  letterContent?: string;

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

const esc = (str: string) =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const formatLetterContent = (content?: string) => {
  if (!content) return '';
  return content
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => `<p>${esc(line)}</p>`)
    .join('');
};

export const generateOfferLetterHtml = (data: OfferLetterPdfData): string => {
  const accent = data.brandColor || '#1e40af';
  const today = data.signatureDate || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Offer Letter — ${esc(data.candidateName)}</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: Arial, Helvetica, sans-serif;
    margin: 0;
    padding: 0;
    color: #333;
    background: #fff;
    width: 210mm;
    min-height: 297mm;
    margin: 0 auto;
    position: relative;
  }
  .page-wrap {
    padding: 40px 48px 80px;
    min-height: 297mm;
    position: relative;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding-bottom: 16px;
    border-bottom: 3px solid ${accent};
    margin-bottom: 0;
  }
  .header-left {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .logo {
    max-width: 140px;
    max-height: 56px;
    object-fit: contain;
  }
  .company-name-header {
    font-size: 22px;
    font-weight: 700;
    color: ${accent};
  }
  .company-details {
    text-align: right;
    font-size: 11px;
    color: #666;
    line-height: 1.7;
  }
  .title-bar {
    background: ${accent};
    color: #fff;
    text-align: center;
    padding: 12px 48px;
    font-size: 20px;
    font-weight: 700;
    letter-spacing: 4px;
    text-transform: uppercase;
    margin: 0 -48px;
    width: calc(100% + 96px);
  }
  .date-line {
    text-align: right;
    margin-top: 20px;
    font-size: 12px;
    color: #888;
  }
  .content {
    margin-top: 24px;
    line-height: 1.7;
    font-size: 13.5px;
    color: #374151;
  }
  .content p {
    margin: 8px 0;
  }
  .section {
    margin-top: 18px;
  }
  .section strong {
    color: #1f2937;
  }
  .details-table {
    width: 100%;
    border-collapse: collapse;
    margin: 14px 0 6px;
  }
  .details-table td {
    padding: 9px 16px;
    font-size: 13px;
    border-bottom: 1px solid #e5e7eb;
    vertical-align: top;
  }
  .details-table td:first-child {
    width: 180px;
    font-weight: 600;
    color: #1f2937;
    background: #f9fafb;
  }
  .terms-list {
    margin: 6px 0 0 6px;
    padding: 0;
    list-style: none;
  }
  .terms-list li {
    padding: 2px 0 2px 16px;
    position: relative;
  }
  .terms-list li::before {
    content: '–';
    position: absolute;
    left: 0;
    color: #999;
  }
  .closing {
    margin-top: 24px;
    font-style: italic;
    color: #555;
  }
  .footer-sig {
    margin-top: 48px;
  }
  .sig-line {
    width: 200px;
    border-top: 1px solid #9ca3af;
    margin-bottom: 6px;
  }
  .sig-name {
    font-weight: 700;
    font-size: 14px;
  }
  .sig-role {
    font-size: 12px;
    color: #666;
  }
  .sig-date {
    font-size: 11px;
    color: #999;
    margin-top: 4px;
  }
  .page-footer {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: ${accent};
    color: rgba(255,255,255,0.9);
    text-align: center;
    padding: 10px 48px;
    font-size: 10px;
    letter-spacing: 0.3px;
  }
  @media print {
    body { width: 100%; margin: 0; }
    .page-footer { position: fixed; }
  }
</style>
</head>
<body>

<div class="page-wrap">

  <div class="header">
    <div class="header-left">
      ${data.companyLogo ? `<img src="${data.companyLogo}" class="logo" alt="Logo"/>` : ''}
    </div>
    <div class="company-details">
      <strong>${esc(data.companyName)}</strong><br/>
      ${data.companyAddress ? `${esc(data.companyAddress)}<br/>` : ''}
      ${[data.companyEmail, data.companyPhone].filter(Boolean).join(' | ')}
      ${data.companyWebsite ? `<br/>${esc(data.companyWebsite)}` : ''}
    </div>
  </div>

  <div class="title-bar">Offer Letter</div>

  <div class="date-line">Date: ${today}</div>

  <div class="content">
    ${data.letterContent ? formatLetterContent(data.letterContent) : `
    <p>Dear <strong>${esc(data.candidateName)}</strong>,</p>

    <p>
      We are pleased to offer you the position of
      <strong>${esc(data.jobTitle)}</strong> at <strong>${esc(data.companyName)}</strong>.
    </p>

    <div class="section">
      <strong>Job Details:</strong>
      <table class="details-table">
        <tr><td>Position</td><td>${esc(data.jobTitle)}</td></tr>
        ${data.department ? `<tr><td>Department</td><td>${esc(data.department)}</td></tr>` : ''}
        ${data.reportingManager ? `<tr><td>Reporting Manager</td><td>${esc(data.reportingManager)}</td></tr>` : ''}
        ${data.location ? `<tr><td>Work Location</td><td>${esc(data.location)}</td></tr>` : ''}
        ${data.joiningDate ? `<tr><td>Joining Date</td><td>${esc(data.joiningDate)}</td></tr>` : ''}
      </table>
    </div>

    ${data.salaryCTC ? `
    <div class="section">
      <strong>Compensation:</strong><br/>
      Your total CTC will be <strong>${esc(data.salaryCTC)}</strong> per annum, as per company policies.
    </div>` : ''}

    <div class="section">
      <strong>Terms &amp; Conditions:</strong>
      <ul class="terms-list">
        <li>Employment is subject to company policies and guidelines</li>
        <li>Confidentiality of proprietary information must be maintained</li>
        <li>Probation period of 3–6 months as applicable</li>
        <li>This offer is valid for 7 days from the date of issuance</li>
      </ul>
    </div>

    <p class="closing">
      We look forward to having you as a valuable member of our team and wish you great success in your career with us.
    </p>`}
  </div>

  <div class="footer-sig">
    <p style="margin-bottom:4px;font-size:12px;color:#888;">Regards,</p>
    <div style="height:8px"></div>
    <div class="sig-line"></div>
    <div class="sig-name">${esc(data.signatoryName || 'Authorized Signatory')}</div>
    <div class="sig-role">${esc(data.signatoryDesignation || 'HR Department')}</div>
    <div class="sig-date">${today}</div>
  </div>

</div>

<div class="page-footer">
  ${esc(data.companyName)}${data.companyWebsite ? ` &nbsp;|&nbsp; ${esc(data.companyWebsite)}` : ''}${data.companyEmail ? ` &nbsp;|&nbsp; ${esc(data.companyEmail)}` : ''}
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
