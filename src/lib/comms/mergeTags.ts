/**
 * Merge tag registry and utilities for the Email Campaign Builder.
 * Supports tokens like {{first_name}}, {{email}}, {{company}}.
 */

export interface MergeTag {
  key: string;
  label: string;
  sample: string;
  description?: string;
}

export const MERGE_TAGS: MergeTag[] = [
  { key: 'first_name', label: 'First name', sample: 'Aarav', description: 'Recipient first name' },
  { key: 'last_name', label: 'Last name', sample: 'Sharma' },
  { key: 'full_name', label: 'Full name', sample: 'Aarav Sharma' },
  { key: 'email', label: 'Email', sample: 'aarav@example.com' },
  { key: 'company', label: 'Company', sample: 'Cybaem Tech Nova' },
  { key: 'designation', label: 'Designation', sample: 'Head of Growth' },
  { key: 'phone', label: 'Phone', sample: '+91 98xxxxxx01' },
  { key: 'city', label: 'City', sample: 'Mumbai' },
  { key: 'sender_name', label: 'Sender name', sample: 'Nova' },
  { key: 'unsubscribe_url', label: 'Unsubscribe URL', sample: 'https://example.com/u/abc' },
];

export const TAG_KEYS = MERGE_TAGS.map((t) => t.key);

const TAG_RE = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

/** Replace {{tag}} with values from `data`; unknown tags are left as-is. */
export function applyMergeTags(input: string, data: Record<string, string>): string {
  if (!input) return input;
  return input.replace(TAG_RE, (match, key: string) => {
    const v = data[key];
    return v == null ? match : String(v);
  });
}

/** Sample audience row using each tag's default sample value. */
export function defaultSampleData(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of MERGE_TAGS) out[t.key] = t.sample;
  return out;
}

/** Extract all merge tags referenced in a string. */
export function extractTags(input: string): string[] {
  if (!input) return [];
  const found = new Set<string>();
  let m: RegExpExecArray | null;
  const re = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
  while ((m = re.exec(input))) found.add(m[1]);
  return Array.from(found);
}

/** Return tags that appear in `input` but are not in the known registry. */
export function unknownTags(input: string): string[] {
  const known = new Set(TAG_KEYS);
  return extractTags(input).filter((t) => !known.has(t));
}
