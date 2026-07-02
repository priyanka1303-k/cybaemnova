import DOMPurify from 'dompurify';

/**
 * Sanitize HTML for use inside the email builder canvas and preview.
 * Removes <script>, event handlers, javascript: URIs, and other unsafe vectors.
 * Preserves inline styles and the tags email clients commonly render.
 */
export function sanitizeEmailHtml(dirty: string): string {
  if (!dirty) return '';
  return DOMPurify.sanitize(dirty, {
    USE_PROFILES: { html: true },
    // Allow inline style attributes (emails rely on them heavily)
    ADD_ATTR: ['target', 'style'],
    // Explicitly forbid script-like elements and handlers
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'link', 'meta'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'onchange', 'srcdoc', 'formaction'],
    ALLOW_DATA_ATTR: false,
  });
}

/**
 * Validate a full-document HTML string. Returns a friendly report:
 * - errors: hard problems (blocks save/send)
 * - warnings: soft problems (allowed, but reported)
 */
export interface HtmlLintReport {
  ok: boolean;
  errors: string[];
  warnings: string[];
  sanitized: string;
}

export function lintEmailHtml(html: string): HtmlLintReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (html == null || html.trim() === '') {
    errors.push('HTML is empty.');
    return { ok: false, errors, warnings, sanitized: '' };
  }

  // Cheap tag-balance check via DOMParser
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const parserErrors = doc.getElementsByTagName('parsererror');
    if (parserErrors.length > 0) {
      errors.push('HTML contains parse errors. Check for unclosed or mismatched tags.');
    }
  } catch (e: any) {
    errors.push(`HTML could not be parsed: ${e?.message || e}`);
  }

  // Warn on known-unsafe patterns before sanitization strips them.
  if (/<script[\s>]/i.test(html)) warnings.push('Script tags were removed for safety.');
  if (/on[a-z]+\s*=\s*("|')/i.test(html)) warnings.push('Inline event handlers (onclick, onerror…) were removed.');
  if (/javascript\s*:/i.test(html)) warnings.push('javascript: URIs were removed.');
  if (/<iframe[\s>]/i.test(html)) warnings.push('<iframe> tags are blocked by most email clients and were removed.');

  const sanitized = sanitizeEmailHtml(html);

  return { ok: errors.length === 0, errors, warnings, sanitized };
}
