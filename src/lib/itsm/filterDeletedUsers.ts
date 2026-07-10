/** Filters out soft-deleted profile records from user selection lists. */
export const isDeletedUser = (p: { full_name?: string | null; email?: string | null } | null | undefined) => {
  if (!p) return false;
  return p.full_name === '[Deleted User]' || (p.email || '').endsWith('@removed.local');
};

export const filterActiveUsers = <T extends { full_name?: string | null; email?: string | null }>(rows: T[] | null | undefined): T[] => {
  return (rows || []).filter((p) => !isDeletedUser(p));
};
