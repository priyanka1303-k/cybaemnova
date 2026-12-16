/**
 * Helper to validate whether an email address is real, deliverable, and not a soft/permanently deleted or dummy placeholder email.
 */
export const isValidDeliverableEmail = (email?: string | null): boolean => {
  if (!email || typeof email !== 'string') return false;
  const clean = email.trim().toLowerCase();

  // Filter out literal 'undefined', 'null' strings or invalid email format
  if (clean === 'undefined' || clean === 'null' || clean.includes('undefined') || clean.includes('null')) {
    return false;
  }

  // Basic format check
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return false;

  const parts = clean.split('@');
  if (parts.length !== 2) return false;
  const [localPart, domain] = parts;

  // Filter out deleted user placeholders or non-routable domains
  if (
    domain.endsWith('.local') ||
    domain.endsWith('.invalid') ||
    domain.endsWith('.test') ||
    domain.endsWith('.example') ||
    domain === 'example.com' ||
    domain === 'test.com' ||
    domain === 'localhost' ||
    domain === 'removed.local' ||
    domain.includes('removed.local')
  ) {
    return false;
  }

  // Filter out deleted user placeholders in local part
  if (
    localPart.startsWith('deleted_') ||
    localPart.includes('deleted_') ||
    localPart.includes('[deleted')
  ) {
    return false;
  }

  // Filter out common dummy / test local parts (e.g. test@gmail.com, dummy@yahoo.com) that trigger NDR bounces
  const dummyLocalParts = [
    'test',
    'testing',
    'dummy',
    'fake',
    'sample',
    'temp',
    'tmp',
    'noemail',
    'no-email',
    'invalid',
    'unknown',
  ];
  if (dummyLocalParts.includes(localPart)) {
    return false;
  }

  return true;
};
