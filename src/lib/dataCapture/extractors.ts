// Rule-based extractors for OCR text — no AI, regex-only.

export type DocType =
  | 'business_card'
  | 'invoice'
  | 'resume'
  | 'visitor_form'
  | 'customer_form'
  | 'other';

export interface ExtractedFields {
  [key: string]: string | undefined;
}

export interface ExtractionResult {
  fields: ExtractedFields;
  missing: string[];
  confidence: number; // 0–100
}

// ---------- Pattern library ----------
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/i;
const PHONE_RE = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)?\d{3,4}[\s-]?\d{3,4}/;
const URL_RE = /(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+\.[a-z]{2,}(?:\/\S*)?/i;
const GST_RE = /\b\d{2}[A-Z]{5}\d{4}[A-Z]\d[A-Z][A-Z\d]\b/;
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/;
const DATE_RE = /\b(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}|\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})\b/;
const AMOUNT_RE = /(?:₹|Rs\.?|INR|USD|\$|€|£)\s?([\d,]+(?:\.\d{1,2})?)/i;
const INVOICE_NO_RE = /(?:invoice\s*(?:no\.?|number|#)|inv[\s\-#]*)[\s:]*([A-Z0-9\-\/]+)/i;

const firstMatch = (text: string, re: RegExp): string | undefined => {
  const m = text.match(re);
  return m ? (m[1] ?? m[0]).trim() : undefined;
};

const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

// ---------- Business card ----------
const extractBusinessCard = (text: string): ExtractedFields => {
  const ls = lines(text);
  const email = firstMatch(text, EMAIL_RE);
  const phone = firstMatch(text, PHONE_RE);
  const website = firstMatch(text, URL_RE);

  // Heuristics: first non-phone/email/url line is usually the name.
  const skip = new Set([email, phone, website].filter(Boolean));
  const cleanLines = ls.filter((l) => ![...skip].some((s) => l.includes(s!)));
  const name = cleanLines[0] || '';
  const [firstName, ...rest] = name.split(/\s+/);
  const lastName = rest.join(' ');

  // Designation = line containing common keywords
  const desigLine = cleanLines.find((l) =>
    /\b(CEO|CTO|CFO|COO|Director|Manager|Engineer|Founder|President|Head|Lead|Officer|Executive|Consultant|Analyst|Designer|Developer)\b/i.test(
      l,
    ),
  );

  // Company = line that looks like a company (often Pvt Ltd, Inc, LLC)
  const companyLine = cleanLines.find((l) =>
    /\b(Pvt\.?\s*Ltd|Limited|Inc\.?|LLC|LLP|Corp\.?|Technologies|Solutions|Systems|Group|Industries|Enterprises)\b/i.test(
      l,
    ),
  );

  // Address = remaining longer line
  const addressLine = cleanLines
    .slice(1)
    .find(
      (l) =>
        l !== desigLine &&
        l !== companyLine &&
        l.length > 15 &&
        /\d/.test(l) &&
        !/^[A-Z\s]+$/.test(l),
    );

  return {
    first_name: firstName || undefined,
    last_name: lastName || undefined,
    designation: desigLine,
    company_name: companyLine,
    mobile: phone,
    email,
    website,
    address: addressLine,
  };
};

const extractInvoice = (text: string): ExtractedFields => {
  const invoiceNo = firstMatch(text, INVOICE_NO_RE);
  const date = firstMatch(text, DATE_RE);
  const gst = firstMatch(text, GST_RE);
  const amountMatch = text.match(AMOUNT_RE);
  const amount = amountMatch ? amountMatch[1] : undefined;

  // Vendor = first significant line
  const ls = lines(text);
  const vendor = ls.find((l) => l.length > 3 && !/invoice|bill|tax/i.test(l));

  // Tax line
  const taxLine = ls.find((l) => /tax|gst|vat/i.test(l) && AMOUNT_RE.test(l));
  const tax = taxLine?.match(AMOUNT_RE)?.[1];

  return {
    invoice_number: invoiceNo,
    invoice_date: date,
    vendor_name: vendor,
    gst_number: gst,
    amount,
    tax_amount: tax,
  };
};

const extractResume = (text: string): ExtractedFields => {
  const email = firstMatch(text, EMAIL_RE);
  const phone = firstMatch(text, PHONE_RE);
  const ls = lines(text);
  const name = ls[0];

  // Skills section
  const skillsIdx = ls.findIndex((l) => /^skills?\s*[:\-]?$/i.test(l));
  const skills =
    skillsIdx >= 0
      ? ls.slice(skillsIdx + 1, skillsIdx + 5).join(', ').slice(0, 300)
      : undefined;

  // Experience years heuristic
  const expMatch = text.match(/(\d+)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience/i);
  const experience = expMatch ? `${expMatch[1]} years` : undefined;

  // Education line
  const education = ls.find((l) =>
    /\b(B\.?Tech|M\.?Tech|MBA|B\.?Sc|M\.?Sc|B\.?E\.?|M\.?E\.?|PhD|Bachelor|Master|Diploma)\b/i.test(l),
  );

  return {
    candidate_name: name,
    email,
    mobile: phone,
    skills,
    experience,
    education,
  };
};

const extractVisitor = (text: string): ExtractedFields => {
  const ls = lines(text);
  return {
    visitor_name: ls[0],
    company_name: ls.find((l) => /pvt|ltd|inc|llc/i.test(l)),
    mobile: firstMatch(text, PHONE_RE),
    email: firstMatch(text, EMAIL_RE),
    purpose_of_visit: ls.find((l) => /meeting|interview|delivery|service|demo|visit/i.test(l)),
  };
};

const extractCustomer = (text: string): ExtractedFields => {
  const ls = lines(text);
  return {
    customer_name: ls[0],
    contact_person: ls[1],
    mobile: firstMatch(text, PHONE_RE),
    email: firstMatch(text, EMAIL_RE),
    company_name: ls.find((l) => /pvt|ltd|inc|llc/i.test(l)),
    address: ls.slice(2).find((l) => l.length > 15 && /\d/.test(l)),
  };
};

const REQUIRED: Record<DocType, string[]> = {
  business_card: ['first_name', 'mobile', 'email'],
  invoice: ['invoice_number', 'amount', 'vendor_name'],
  resume: ['candidate_name', 'email', 'mobile'],
  visitor_form: ['visitor_name', 'mobile'],
  customer_form: ['customer_name', 'mobile'],
  other: [],
};

export const extractByDocType = (docType: DocType, ocrText: string): ExtractionResult => {
  const text = ocrText || '';
  let fields: ExtractedFields = {};
  switch (docType) {
    case 'business_card': fields = extractBusinessCard(text); break;
    case 'invoice':       fields = extractInvoice(text); break;
    case 'resume':        fields = extractResume(text); break;
    case 'visitor_form':  fields = extractVisitor(text); break;
    case 'customer_form': fields = extractCustomer(text); break;
    default:
      fields = {
        email: firstMatch(text, EMAIL_RE),
        mobile: firstMatch(text, PHONE_RE),
        website: firstMatch(text, URL_RE),
      };
  }

  const required = REQUIRED[docType];
  const missing = required.filter((k) => !fields[k]);
  const populated = Object.values(fields).filter((v) => v && v.trim().length > 0).length;
  const total = Math.max(Object.keys(fields).length, 1);
  const confidence = Math.round((populated / total) * 100);

  return { fields, missing, confidence };
};
