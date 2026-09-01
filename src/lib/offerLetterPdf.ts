import {
  OFFER_LOGO_BASE64,
  OFFER_ACCENT_BASE64,
  OFFER_WATERMARK_BASE64,
  OFFER_STAMP_BASE64,
} from './offerLetterAssets';

export interface OfferLetterPdfData {
  candidateName: string;
  jobTitle: string;
  department?: string;
  salaryCTC?: string;
  joiningDate?: string;
  validUntilDate?: string;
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
  (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function numberToIndianWords(num: number): string {
  if (!num || isNaN(num)) return '';
  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const inWords = (n: number): string => {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 ? ' ' + a[n % 10] : '');
    if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + inWords(n % 100) : '');
    if (n < 100000) return inWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + inWords(n % 1000) : '');
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + inWords(n % 100000) : '');
    return inWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + inWords(n % 10000000) : '');
  };

  const words = inWords(Math.floor(num));
  return words ? `${words} Rupees` : '';
}

const formatLetterContent = (content?: string) => {
  if (!content) return '';
  let lines = content.split('\n').map(line => line.trim()).filter(Boolean);
  if (lines.length > 0 && /^dear\s+/i.test(lines[0])) {
    lines.shift();
  }
  return lines.map(line => `<p class="body-p">${esc(line.replace(/₹+/g, '₹'))}</p>`).join('');
};

export const generateOfferLetterHtml = (data: OfferLetterPdfData): string => {
  const today = data.signatureDate || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const candidateNameVal = data.candidateName && data.candidateName !== 'Employee Name'
    ? esc(data.candidateName)
    : '(Employee Name)';
  const jobTitleVal = data.jobTitle && data.jobTitle !== 'Designation'
    ? esc(data.jobTitle)
    : '(Designation)';
  const locationVal = esc(data.location || 'Pune');
  const joiningDateVal = data.joiningDate && data.joiningDate !== 'Joining Date'
    ? esc(data.joiningDate)
    : '(Joining Date)';
  const signatoryNameVal = esc(data.signatoryName || 'Rohan Bhosale');
  const signatoryTitleVal = esc(data.signatoryDesignation || 'Chief Executive Officer');
  const companyNameVal = esc(data.companyName || 'Cybaem Tech.');

  const numericCtc = data.salaryCTC
    ? parseFloat(data.salaryCTC.replace(/[^0-9.]/g, ''))
    : 0;
  const ctcWords = numericCtc ? numberToIndianWords(numericCtc) : '';
  const formattedCtcVal = numericCtc
    ? `₹${numericCtc.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${ctcWords})`
    : '₹0,00,000.00 (_ Lakh _ Thousand _ Hundred and _ Rupees)';

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Offer Letter — ${candidateNameVal}</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 210mm;
    height: 297mm;
    margin: 0 auto;
    padding: 0;
    background: #fff;
    color: #000;
    font-family: 'Times New Roman', Times, serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page-wrap {
    width: 210mm;
    height: 297mm;
    max-height: 297mm;
    padding: 42px 55px 45px 55px;
    position: relative;
    background: #fff;
    overflow: hidden;
  }

  /* Exact Original Top Right Decorative Accent Graphic */
  .top-right-accent {
    position: absolute;
    top: 0;
    right: 0;
    width: 140px;
    height: 114px;
    object-fit: contain;
    pointer-events: none;
    z-index: 1;
  }

  /* Exact Original Center Background Watermark Graphic */
  .watermark-container {
    position: absolute;
    top: 48%;
    left: 50%;
    transform: translate(-50%, -50%);
    opacity: 0.35;
    pointer-events: none;
    z-index: 0;
    user-select: none;
    width: 82%;
    text-align: center;
  }
  .watermark-img {
    width: 100%;
    height: auto;
    object-fit: contain;
  }

  /* Header */
  .header-row {
    position: relative;
    z-index: 2;
    margin-bottom: 28px;
  }
  .logo-box {
    display: flex;
    align-items: center;
  }
  .logo-img {
    height: 52px;
    width: auto;
    object-fit: contain;
  }

  /* To and Date row */
  .recipient-date-row {
    position: relative;
    z-index: 2;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    font-size: 16px;
    line-height: 1.4;
    margin-bottom: 2px;
  }
  .to-text {
    font-size: 16px;
  }
  .date-text {
    font-size: 16px;
    font-weight: bold;
    color: #000;
  }
  .candidate-name-header {
    position: relative;
    z-index: 2;
    font-size: 16px;
    font-weight: bold;
    margin-bottom: 22px;
  }

  .subject-row {
    position: relative;
    z-index: 2;
    font-size: 16px;
    margin-bottom: 18px;
  }
  .salutation-row {
    position: relative;
    z-index: 2;
    font-size: 16px;
    margin-bottom: 18px;
  }

  /* Main Body Text */
  .body-content {
    position: relative;
    z-index: 2;
    font-size: 15px;
    line-height: 1.6;
    color: #000;
  }
  .body-p {
    margin-bottom: 14px;
    text-align: justify;
  }

  /* Document Checklist */
  .checklist-container {
    margin: 14px 0 18px 0;
    font-size: 14.5px;
    line-height: 1.65;
  }
  .checklist-line {
    margin-bottom: 2px;
  }

  .closing-p {
    margin-top: 14px;
    margin-bottom: 22px;
    font-size: 15px;
  }

  /* Signatory Section */
  .signatory-block {
    position: relative;
    z-index: 2;
    margin-top: 12px;
    font-size: 15px;
    line-height: 1.35;
  }
  .stamp-wrapper {
    position: relative;
    width: 110px;
    height: 90px;
    margin-bottom: 6px;
  }
  .stamp-img {
    width: 110px;
    height: auto;
    mix-blend-mode: multiply;
    object-fit: contain;
  }
  .sig-person-name {
    font-weight: bold;
  }
  .sig-person-title {
    font-weight: bold;
  }
  .sig-person-company {
    font-weight: bold;
  }

  /* Footer */
  .page-footer-container {
    position: absolute;
    bottom: 22px;
    left: 0;
    right: 0;
    text-align: center;
    font-size: 12px;
    color: #222;
    line-height: 1.45;
    z-index: 2;
    width: calc(100% - 110px);
    margin: 0 auto;
  }

  @media print {
    body { width: 100%; margin: 0; }
    .page-footer-container { position: absolute; bottom: 22px; }
  }
</style>
</head>
<body>

<div class="page-wrap">

  <!-- Exact Original Top Right Decorative Accent Graphic -->
  <img src="${OFFER_ACCENT_BASE64}" class="top-right-accent" alt="" />

  <!-- Exact Original Center Background Watermark Graphic -->
  <div class="watermark-container">
    <img src="${OFFER_WATERMARK_BASE64}" class="watermark-img" alt="" />
  </div>

  <!-- Header -->
  <div class="header-row">
    <div class="logo-box">
      <img src="${data.companyLogo || OFFER_LOGO_BASE64}" class="logo-img" alt="CYBAEM TECH" />
    </div>
  </div>

  <!-- To and Date -->
  <div class="recipient-date-row">
    <div class="to-text">To,</div>
    <div class="date-text"><strong>Date: ${today}</strong></div>
  </div>
  <div class="candidate-name-header">
    <strong>${candidateNameVal},</strong>
  </div>

  <!-- Subject -->
  <div class="subject-row">
    Subject: <strong>Offer of Employment.</strong>
  </div>

  <!-- Salutation -->
  <div class="salutation-row">
    Dear <strong>${candidateNameVal}</strong>,
  </div>

  <!-- Body Content -->
  <div class="body-content">
    <p class="body-p">
      Further to the discussion you had with us, we are pleased to offer you the position of <strong>${jobTitleVal}</strong> at our <strong>${locationVal}</strong> office.
    </p>

    <p class="body-p">
      Your <strong>Annual Cost to Company (CTC)</strong> will be <strong>${formattedCtcVal} Only per annum</strong>, payable in accordance with the Company's salary structure.
    </p>

    <p class="body-p">
      You will be on <strong>probation for a period of six (6) months</strong> from your date of joining. During this period, your performance, conduct, and suitability for the role will be evaluated. Upon successful completion of the probation period, your employment will be confirmed in writing, <strong>subject to satisfactory performance</strong>.<br/>
      This offer of employment is valid until <strong>${joiningDateVal}</strong>. You are required to join the Company on <strong>${joiningDateVal}</strong> as a <strong>${jobTitleVal}</strong>.
    </p>

    <p class="body-p">
      A detailed <strong>Appointment Letter</strong> outlining the terms and conditions of your employment will be issued within <strong>7 working days</strong> from your date of joining.
    </p>

    <p class="body-p">
      We are excited to welcome you to <strong>Cybaem Tech</strong> and look forward to your valuable contribution and a long-term professional association with the organization.
    </p>

    <div class="checklist-container">
      <div class="checklist-line">1)Aadhar Card.</div>
      <div class="checklist-line">2)PAN Card.</div>
      <div class="checklist-line">3)All Educational Certificates.</div>
      <div class="checklist-line">4)Present residential Address Proof (Light bill for own house and rent agreement for rented house).</div>
      <div class="checklist-line">5) Appointment Letter of previous organization.</div>
      <div class="checklist-line">6) Reliving Letter of previous organization.</div>
      <div class="checklist-line">7) Last 3 salary slips.</div>
      <div class="checklist-line">8) 2 Passport size photo.</div>
    </div>

    <p class="closing-p">
      We welcome you to Cybaem Tech family and look forward for a long term and mutually beneficial association
    </p>
  </div>

  <!-- Signatory Section -->
  <div class="signatory-block">
    <div class="stamp-wrapper">
      <img src="${OFFER_STAMP_BASE64}" class="stamp-img" alt="Official Stamp" />
    </div>
    <div class="sig-person-name"><strong>${signatoryNameVal},</strong></div>
    <div class="sig-person-title"><strong>${signatoryTitleVal}</strong></div>
    <div class="sig-person-company"><strong>${companyNameVal}</strong></div>
  </div>

  <!-- Footer -->
  <div class="page-footer-container">
    Suratwwala Mark Plazzo, Office no.304, 3rd Floor, Hinjewadi Phase 1, Pune<br/>
    Maharashtra 411057. +91 8530171515 |www.cybaemtech.com
  </div>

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
