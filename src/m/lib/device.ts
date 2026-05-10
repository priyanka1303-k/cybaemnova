import { supabase } from '@/integrations/supabase/client';

const FP_KEY = 'tech.device.fingerprint';

function genFingerprint(): string {
  const existing = localStorage.getItem(FP_KEY);
  if (existing) return existing;
  const fp = crypto.randomUUID();
  localStorage.setItem(FP_KEY, fp);
  return fp;
}

function detectPlatform(): string {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return 'iOS';
  if (/Android/.test(ua)) return 'Android';
  if (/Mac/.test(ua)) return 'macOS';
  if (/Windows/.test(ua)) return 'Windows';
  if (/Linux/.test(ua)) return 'Linux';
  return 'Web';
}

export async function registerDevice() {
  try {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { data: prof } = await supabase.from('profiles').select('tenant_id').eq('id', u.user.id).maybeSingle();
    if (!prof?.tenant_id) return;
    const fp = genFingerprint();
    await supabase.from('mobile_devices').upsert({
      user_id: u.user.id,
      tenant_id: prof.tenant_id,
      device_fingerprint: fp,
      device_label: navigator.userAgent.slice(0, 80),
      platform: detectPlatform(),
      user_agent: navigator.userAgent.slice(0, 240),
      app_version: 'pwa-1.0',
      last_seen_at: new Date().toISOString(),
    } as any, { onConflict: 'user_id,device_fingerprint' });
  } catch {
    // ignore — non-blocking
  }
}

export const getDeviceFingerprint = () => genFingerprint();
