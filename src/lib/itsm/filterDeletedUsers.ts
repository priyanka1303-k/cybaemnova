import { isValidDeliverableEmail } from '@/lib/emailValidation';

export { isValidDeliverableEmail };

/** Filters out soft-deleted profile records from user selection lists. */
export const isDeletedUser = (p: { full_name?: string | null; email?: string | null; is_active?: boolean | null; deleted_at?: string | null; lifecycle_state?: string | null } | null | undefined) => {
  if (!p) return true;
  const name = String(p.full_name || '').trim();
  const email = String(p.email || '').trim().toLowerCase();
  return name === '[Deleted User]' ||
    name.includes('[Deleted') ||
    email.endsWith('@removed.local') ||
    email.includes('removed.local') ||
    email.endsWith('.local') ||
    email.startsWith('deleted_') ||
    email.includes('deleted_') ||
    p.is_active === false ||
    !!p.deleted_at ||
    p.lifecycle_state === 'exited' ||
    p.lifecycle_state === 'disabled';
};

export const filterActiveUsers = <T extends { full_name?: string | null; email?: string | null; is_active?: boolean | null; deleted_at?: string | null; lifecycle_state?: string | null }>(rows: T[] | null | undefined): T[] => {
  return (rows || []).filter((p) => !isDeletedUser(p));
};
