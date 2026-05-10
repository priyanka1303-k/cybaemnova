// Minimal WebAuthn helpers (platform authenticator / biometric).
// Stores credentials in `webauthn_credentials` keyed by user.
// NOTE: This is a simplified flow for in-app biometric "quick unlock".
// It complements (does not replace) the existing Supabase password/Google login.
import { supabase } from '@/integrations/supabase/client';

const b64u = {
  encode(buf: ArrayBuffer): string {
    const bytes = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < bytes.byteLength; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  decode(str: string): ArrayBuffer {
    const pad = '='.repeat((4 - (str.length % 4)) % 4);
    const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  },
};

export const isBiometricSupported = () =>
  typeof window !== 'undefined' && !!window.PublicKeyCredential;

export async function enrollBiometric(opts: { userId: string; email: string; tenantId: string; deviceLabel?: string; }) {
  if (!isBiometricSupported()) throw new Error('Biometric not supported on this device');

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userIdBytes = new TextEncoder().encode(opts.userId);

  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: 'Cybaem Nova', id: window.location.hostname },
      user: { id: userIdBytes, name: opts.email, displayName: opts.email },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },   // ES256
        { type: 'public-key', alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
      attestation: 'none',
    },
  })) as PublicKeyCredential | null;

  if (!cred) throw new Error('Enrollment cancelled');

  const att = cred.response as AuthenticatorAttestationResponse;
  const publicKey = att.getPublicKey?.();
  if (!publicKey) throw new Error('Could not extract public key');

  const { error } = await supabase.from('webauthn_credentials').insert({
    user_id: opts.userId,
    tenant_id: opts.tenantId,
    credential_id: b64u.encode(cred.rawId),
    public_key: b64u.encode(publicKey),
    device_label: opts.deviceLabel || (navigator.userAgent.slice(0, 80)),
    transports: (att.getTransports?.() ?? []) as string[],
  } as any);
  if (error) throw error;
}

export async function quickUnlock(userId: string): Promise<boolean> {
  if (!isBiometricSupported()) return false;
  const { data: creds } = await supabase
    .from('webauthn_credentials')
    .select('credential_id, transports')
    .eq('user_id', userId);
  if (!creds || creds.length === 0) return false;

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  try {
    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: creds.map((c: any) => ({
          id: b64u.decode(c.credential_id),
          type: 'public-key',
          transports: (c.transports || undefined) as AuthenticatorTransport[] | undefined,
        })),
        userVerification: 'required',
        timeout: 45000,
      },
    })) as PublicKeyCredential | null;
    if (!assertion) return false;

    // Mark last_used_at
    const usedId = b64u.encode(assertion.rawId);
    await supabase
      .from('webauthn_credentials')
      .update({ last_used_at: new Date().toISOString() })
      .eq('credential_id', usedId);
    return true;
  } catch {
    return false;
  }
}

export async function listCredentials(userId: string) {
  const { data } = await supabase
    .from('webauthn_credentials')
    .select('id, device_label, last_used_at, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return data || [];
}

export async function removeCredential(id: string) {
  const { error } = await supabase.from('webauthn_credentials').delete().eq('id', id);
  if (error) throw error;
}
