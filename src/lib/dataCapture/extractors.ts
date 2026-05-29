// Rule-based extractors for OCR text — no AI. Refined heuristics for higher accuracy.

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
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
// International phone: optional +CC, separators, 10–14 digits total.
const PHONE_RE =
  /(?:\+?\d{1,3}[\s.\-()]*)?(?:\(?\d{2,4}\)?[\s.\-]*)?\d{3,4}[\s.\-]?\d{3,4}(?:[\s.\-]?\d{1,4})?/;
const URL_RE = /(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/\S*)?/i;
const GST_RE = /\b\d{2}[A-Z]{5}\d{4}[A-Z]\d[A-Z][A-Z\d]\b/;
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/;
const DATE_RE =
  /\b(\d{1,2}[\/\-\.](?:\d{1,2}|[A-Z][a-z]{2,8})[\/\-\.]\d{2,4}|\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2}|(?:\d{1,2}\s+)?(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s*\d{2,4})\b/i;
const AMOUNT_RE =
  /(?:₹|Rs\.?|INR|USD|US\$|\$|€|£|AED|AUD|CAD|SAR|SGD)\s?([\d,]+(?:\.\d{1,2})?)/i;
const PLAIN_AMOUNT_RE = /\b([\d,]{1,3}(?:,\d{3})*(?:\.\d{1,2})|\d+\.\d{2})\b/;
const INVOICE_NO_RE =
  /(?:invoice|bill|receipt)\s*(?:no\.?|number|#|:)?\s*[#:.\-]?\s*([A-Z0-9][A-Z0-9\-\/]{2,})/i;
const PO_NO_RE = /(?:p\.?o\.?\s*(?:no\.?|number|#)?)\s*[:.#\-]?\s*([A-Z0-9][A-Z0-9\-\/]{2,})/i;
const SUBTOTAL_RE = /sub\s*total[^\d]{0,15}([\d,]+(?:\.\d{1,2})?)/i;
const TOTAL_RE = /(?:grand\s*total|total\s*(?:amount|due)?|amount\s*due|balance\s*due)[^\d]{0,15}([\d,]+(?:\.\d{1,2})?)/i;
const TAX_RE = /(?:tax|gst|vat|cgst|sgst|igst|tds)[^\d]{0,15}([\d,]+(?:\.\d{1,2})?)/i;

const TITLE_KEYWORDS =
  /\b(CEO|CTO|CFO|COO|CIO|Director|Co-?Founder|Founder|President|VP|Vice\s?President|Head|Lead|Chief|Manager|Engineer|Architect|Officer|Executive|Consultant|Analyst|Designer|Developer|Specialist|Coordinator|Associate|Partner|Owner|Principal|Sales|Marketing|HR|Finance|Operations|Account|Business|Product|Project|Program|Software|Senior|Junior|Sr\.?|Jr\.?)\b/i;

const COMPANY_KEYWORDS =
  /\b(Pvt\.?\s*Ltd|Limited|Ltd\.?|Inc\.?|LLC|LLP|Corp\.?|Corporation|Company|Co\.?|Technologies|Tech|Solutions|Systems|Services|Group|Industries|Enterprises|Holdings|Ventures|Labs|Studio|Studios|Consulting|Consultancy|Bank|Foundation|Trust|Institute|Associates|International|Global|Worldwide)\b/i;

const ADDRESS_HINTS =
  /\b(Street|St\.?|Road|Rd\.?|Avenue|Ave\.?|Lane|Ln\.?|Block|Sector|Floor|Plot|Building|Tower|Suite|Apt\.?|Apartment|Highway|Hwy|Boulevard|Blvd\.?|Park|Phase|Nagar|Colony|Layout|Cross|Main)\b|\b\d{5,6}\b/i;

const NAME_LIKE = /^[A-Z][A-Za-z'`\-\.]+(\s+[A-Z][A-Za-z'`\-\.]+){1,3}$/;
const ALL_CAPS_NAME = /^[A-Z][A-Z\s.'\-]{4,40}$/;

const COUNTRY_CODES_ALLOW = ['+1', '+44', '+61', '+91', '+971', '+966', '+92', '+880', '+65', '+81', '+86', '+49', '+33', '+34', '+39'];

const firstMatch = (text: string, re: RegExp): string | undefined => {
  const m = text.match(re);
  return m ? (m[1] ?? m[0]).trim() : undefined;
};

const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

const cleanPhone = (raw?: string): string | undefined => {
  if (!raw) return undefined;
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.replace(/^\+/, '').length < 7) return undefined;
  if (digits.replace(/^\+/, '').length > 15) return undefined;
  return digits;
};

const findAllPhones = (text: string): string[] => {
  const out: string[] = [];
  const re = new RegExp(PHONE_RE, 'gi');
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const cleaned = cleanPhone(m[0]);
    if (cleaned && !out.includes(cleaned)) out.push(cleaned);
  }
  return out;
};

const findAllEmails = (text: string): string[] => {
  const re = new RegExp(EMAIL_RE, 'gi');
  const matches = text.match(re) || [];
  return [...new Set(matches.map((m) => m.toLowerCase()))];
};

// ---------- Business card ----------
const extractBusinessCard = (text: string): ExtractedFields => {
  const ls = lines(text);
  const emails = findAllEmails(text);
  const phones = findAllPhones(text);
  const website = firstMatch(text, URL_RE);
  const email = emails[0];

  // Separate mobile vs landline if multiple phones (mobiles usually 10 digits, no parens).
  const mobile =
    phones.find((p) => /^\+?\d{10,13}$/.test(p) && !p.startsWith('+1800')) ||
    phones[0];

  // Strip lines that contain detected atoms.
  const atoms = [...emails, ...phones, website].filter(Boolean) as string[];
  const noisy = (l: string) =>
    atoms.some((a) => l.toLowerCase().includes(a.toLowerCase().slice(0, 10))) ||
    /^(tel|phone|mobile|mob|cell|email|e-?mail|web|www|fax|m:|t:|p:|e:|w:)\b/i.test(l) ||
    /^\+?[\d\s().\-]{6,}$/.test(l); // pure phone lines
  const candidates = ls.filter((l) => !noisy(l));

  // Company line: prefer line with company keyword.
  const companyLine = candidates.find((l) => COMPANY_KEYWORDS.test(l));

  // Title line.
  const titleLine = candidates.find(
    (l) => l !== companyLine && TITLE_KEYWORDS.test(l) && l.length < 80,
  );

  // Person name: pick the most "name-shaped" line that isn't company or title.
  const nameLine =
    candidates.find(
      (l) =>
        l !== companyLine &&
        l !== titleLine &&
        (NAME_LIKE.test(l) || (ALL_CAPS_NAME.test(l) && l.split(/\s+/).length <= 4)) &&
        !COMPANY_KEYWORDS.test(l) &&
        !TITLE_KEYWORDS.test(l) &&
        !ADDRESS_HINTS.test(l),
    ) ||
    // Fallback: first short line near the top.
    candidates.find((l) => l.length >= 3 && l.length <= 40 && /[A-Za-z]/.test(l));

  const cleanName = (nameLine || '').replace(/^(Mr\.?|Ms\.?|Mrs\.?|Dr\.?|Prof\.?)\s+/i, '');
  const nameParts = cleanName.split(/\s+/).filter(Boolean);
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(' ') || undefined;

  // Address: usually multi-line at the bottom with hints.
  const addressLines = candidates.filter(
    (l) =>
      l !== nameLine &&
      l !== titleLine &&
      l !== companyLine &&
      ADDRESS_HINTS.test(l) &&
      l.length > 8,
  );
  const address = addressLines.join(', ') || undefined;

  return {
    first_name: firstName,
    last_name: lastName,
    designation: titleLine,
    company_name: companyLine,
    mobile,
    email,
    website: website?.replace(/^https?:\/\//, '').replace(/^www\./, '') || undefined,
    address,
  };
};

// ---------- Invoice ----------
const extractInvoice = (text: string): ExtractedFields => {
  const ls = lines(text);
  const invoiceNo = firstMatch(text, INVOICE_NO_RE);
  const poNo = firstMatch(text, PO_NO_RE);
  const date = firstMatch(text, DATE_RE);
  const gst = firstMatch(text, GST_RE);
  const pan = firstMatch(text, PAN_RE);

  // Prefer labelled totals; fall back to the largest currency-tagged amount.
  const total =
    firstMatch(text, TOTAL_RE) ||
    (text.match(AMOUNT_RE)?.[1]) ||
    firstMatch(text, PLAIN_AMOUNT_RE);
  const subtotal = firstMatch(text, SUBTOTAL_RE);
  const tax = firstMatch(text, TAX_RE);

  // Vendor: first non-header line near the top that looks like a company.
  const headerSkip = /^(invoice|tax\s*invoice|bill|receipt|estimate|quotation|proforma|statement)/i;
  const vendor =
    ls.slice(0, 12).find((l) => COMPANY_KEYWORDS.test(l)) ||
    ls.slice(0, 8).find((l) => !headerSkip.test(l) && l.length > 4 && /[A-Za-z]{3,}/.test(l));

  // Bill-to: line after "Bill To" / "Customer".
  const billIdx = ls.findIndex((l) => /^(bill\s*to|customer|client|sold\s*to)\b/i.test(l));
  const billTo = billIdx >= 0 ? ls.slice(billIdx + 1, billIdx + 3).join(' ') : undefined;

  return {
    invoice_number: invoiceNo,
    po_number: poNo,
    invoice_date: date,
    vendor_name: vendor,
    bill_to: billTo,
    gst_number: gst,
    pan_number: pan,
    subtotal,
    tax_amount: tax,
    amount: total,
    email: findAllEmails(text)[0],
    mobile: findAllPhones(text)[0],
  };
};

// ---------- Resume ----------
const extractResume = (text: string): ExtractedFields => {
  const ls = lines(text);
  const emails = findAllEmails(text);
  const phones = findAllPhones(text);

  // Name: first line that's name-shaped and not a heading.
  const HEADING = /^(curriculum vitae|cv|resume|profile|summary|objective)/i;
  const name =
    ls.slice(0, 6).find(
      (l) =>
        !HEADING.test(l) &&
        !EMAIL_RE.test(l) &&
        !PHONE_RE.test(l) &&
        (NAME_LIKE.test(l) || ALL_CAPS_NAME.test(l)),
    ) || ls[0];

  // Skills: section between "Skills" header and next blank/heading.
  const sectionEnd = /^(experience|work|employment|education|projects|certifications|achievements|languages|interests|hobbies|references)\b/i;
  const skillsIdx = ls.findIndex((l) => /^(skills|technical\s*skills|core\s*competencies)\b/i.test(l));
  let skills: string | undefined;
  if (skillsIdx >= 0) {
    const tail: string[] = [];
    for (let i = skillsIdx + 1; i < ls.length && i < skillsIdx + 15; i++) {
      if (sectionEnd.test(ls[i])) break;
      tail.push(ls[i]);
    }
    skills = tail.join(', ').replace(/\s*,\s*,/g, ',').slice(0, 500) || undefined;
  }

  // Education: line containing degree keywords.
  const education = ls.find((l) =>
    /\b(B\.?Tech|M\.?Tech|MBA|B\.?Sc|M\.?Sc|B\.?E\.?|M\.?E\.?|PhD|Ph\.?D|Bachelor|Master|Diploma|B\.?A\.?|M\.?A\.?|B\.?Com|M\.?Com|BBA|BCA|MCA)\b/i.test(l),
  );

  // Experience: prefer "X years of experience" phrase.
  const expPhrase = text.match(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:total\s+)?experience/i);
  const experience = expPhrase ? `${expPhrase[1]} years` : undefined;

  // Location: line containing "Location:" or a known city pattern.
  const locLine = ls.find((l) => /^(location|address|city)\s*[:\-]/i.test(l));
  const location = locLine?.split(/[:\-]/).slice(1).join(':').trim();

  // LinkedIn.
  const linkedin = text.match(/linkedin\.com\/in\/[a-z0-9\-_]+/i)?.[0];

  return {
    candidate_name: name,
    email: emails[0],
    mobile: phones[0],
    skills,
    experience,
    education,
    location,
    linkedin_url: linkedin,
  };
};

// ---------- Visitor ----------
const extractVisitor = (text: string): ExtractedFields => {
  const ls = lines(text);
  const emails = findAllEmails(text);
  const phones = findAllPhones(text);

  // Labelled fields take priority.
  const fieldVal = (re: RegExp) => {
    const l = ls.find((x) => re.test(x));
    if (!l) return undefined;
    const m = l.match(re);
    return m?.[1]?.trim() || l.split(/[:\-]/).slice(1).join(':').trim() || undefined;
  };

  const name =
    fieldVal(/^(?:visitor\s*name|name|full\s*name)\s*[:\-]\s*(.+)$/i) ||
    ls.find((l) => NAME_LIKE.test(l));
  const company =
    fieldVal(/^(?:company|organization|organisation|firm)\s*[:\-]\s*(.+)$/i) ||
    ls.find((l) => COMPANY_KEYWORDS.test(l));
  const purpose =
    fieldVal(/^(?:purpose|reason|visit\s*purpose)\s*[:\-]\s*(.+)$/i) ||
    ls.find((l) => /meeting|interview|delivery|service|demo|visit|inquiry|enquiry/i.test(l));
  const host =
    fieldVal(/^(?:host|meeting\s*with|to\s*meet|whom\s*to\s*meet)\s*[:\-]\s*(.+)$/i);

  return {
    visitor_name: name,
    company_name: company,
    mobile: phones[0],
    email: emails[0],
    purpose_of_visit: purpose,
    host_name: host,
  };
};

// ---------- Customer ----------
const extractCustomer = (text: string): ExtractedFields => {
  const ls = lines(text);
  const emails = findAllEmails(text);
  const phones = findAllPhones(text);

  const fieldVal = (re: RegExp) => {
    const l = ls.find((x) => re.test(x));
    if (!l) return undefined;
    const m = l.match(re);
    return m?.[1]?.trim() || undefined;
  };

  const customer =
    fieldVal(/^(?:customer|client|business)\s*name\s*[:\-]\s*(.+)$/i) ||
    ls.find((l) => COMPANY_KEYWORDS.test(l)) ||
    ls[0];
  const contact =
    fieldVal(/^(?:contact\s*person|attn|attention)\s*[:\-]\s*(.+)$/i) ||
    ls.find((l) => NAME_LIKE.test(l));
  const address = ls.filter((l) => ADDRESS_HINTS.test(l)).join(', ') || undefined;

  return {
    customer_name: customer,
    contact_person: contact,
    mobile: phones[0],
    email: emails[0],
    company_name: ls.find((l) => COMPANY_KEYWORDS.test(l)),
    address,
    gst_number: firstMatch(text, GST_RE),
  };
};

const REQUIRED: Record<DocType, string[]> = {
  business_card: ['first_name', 'mobile'],
  invoice: ['invoice_number', 'amount'],
  resume: ['candidate_name', 'mobile'],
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
        email: findAllEmails(text)[0],
        mobile: findAllPhones(text)[0],
        website: firstMatch(text, URL_RE),
      };
  }

  // Strip undefined keys so the UI/Supabase JSON is clean.
  fields = Object.fromEntries(
    Object.entries(fields).filter(([, v]) => v != null && String(v).trim() !== ''),
  );

  const required = REQUIRED[docType];
  const missing = required.filter((k) => !fields[k]);

  // Confidence = required-coverage (60%) + populated-fields ratio (40%).
  const requiredCoverage = required.length
    ? (required.length - missing.length) / required.length
    : 1;
  const totalFields = Math.max(Object.keys(fields).length, 1);
  const populated = Object.values(fields).filter((v) => v && String(v).trim()).length;
  const populationRatio = populated / Math.max(totalFields, required.length || 1);
  const confidence = Math.round((requiredCoverage * 0.6 + populationRatio * 0.4) * 100);

  return { fields, missing, confidence: Math.min(100, confidence) };
};
