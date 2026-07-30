import { supabase } from '@/integrations/supabase/client';

/** 1 year — long-lived signed URLs for content persisted in messages/notes. */
export const LONG_SIGNED_URL_TTL = 60 * 60 * 24 * 365;

/**
 * Create a signed URL for an object in a private bucket.
 * Falls back to `null` when the caller lacks read access.
 */
export async function createSignedUrl(
  bucket: string,
  path: string,
  expiresIn: number = LONG_SIGNED_URL_TTL,
): Promise<string | null> {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
  if (error) return null;
  return data?.signedUrl ?? null;
}

/**
 * Resolve a stored reference to a usable URL.
 * Accepts either a legacy absolute URL (returned as-is) or a
 * `bucket/path/to/file` reference which is signed on demand.
 */
export async function resolveStorageRef(
  ref: string | null | undefined,
  expiresIn: number = 60 * 60,
): Promise<string | null> {
  if (!ref) return null;
  if (/^https?:\/\//i.test(ref)) return ref;

  const slash = ref.indexOf('/');
  if (slash <= 0) return null;
  const bucket = ref.slice(0, slash);
  const path = ref.slice(slash + 1);
  return createSignedUrl(bucket, path, expiresIn);
}
