import { supabase } from '@/integrations/supabase/client';

export const uploadTechnicianFile = async (userId: string, blob: Blob, filename: string): Promise<string> => {
  const path = `${userId}/${Date.now()}-${filename}`;
  const { error } = await supabase.storage.from('technician-uploads').upload(path, blob, { upsert: false });
  if (error) throw error;
  const { data } = await supabase.storage.from('technician-uploads').createSignedUrl(path, 60 * 60 * 24 * 7);
  return data?.signedUrl || path;
};

export const dataUrlToBlob = async (dataUrl: string): Promise<Blob> => {
  const res = await fetch(dataUrl);
  return res.blob();
};
