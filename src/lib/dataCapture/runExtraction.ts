import { supabase } from '@/integrations/supabase/client';
import type { ExtractedFields } from '@/lib/dataCapture/extractors';
import type { DataCaptureUpload } from '@/hooks/useDataCapture';

const REQUIRED_BY_DOC: Record<string, string[]> = {
  business_card: ['first_name', 'mobile'],
  invoice: ['invoice_number', 'amount'],
  resume: ['candidate_name', 'mobile'],
  visitor_form: ['visitor_name', 'mobile'],
  customer_form: ['customer_name', 'mobile'],
  other: [],
};

export interface ExtractionResult {
  raw_text: string;
  confidence: number;
  fields: ExtractedFields;
  missing: string[];
}

export async function runExtractionForUpload(
  upload: Pick<DataCaptureUpload, 'id' | 'tenant_id' | 'file_path' | 'file_type' | 'doc_type'>,
): Promise<ExtractionResult> {
  const { data: signed, error: signErr } = await supabase.storage
    .from('data-capture')
    .createSignedUrl(upload.file_path, 3600);
  if (signErr || !signed?.signedUrl) throw new Error('Could not get file URL');

  const { data, error } = await supabase.functions.invoke('data-capture-ocr', {
    body: {
      file_url: signed.signedUrl,
      mime_type: upload.file_type,
      doc_type: upload.doc_type,
      upload_id: upload.id,
      tenant_id: upload.tenant_id,
    },
  });
  if (error) throw error;
  if ((data as any)?.error) throw new Error((data as any).error);

  const raw_text: string = (data as any).raw_text || '';
  const fields: ExtractedFields = (data as any).fields || {};
  const confidence: number = (data as any).confidence ?? 0;
  const required = REQUIRED_BY_DOC[upload.doc_type] || [];
  const missing = required.filter((k) => !fields[k]);

  await (supabase as any)
    .from('data_capture_uploads')
    .update({
      ocr_text: raw_text,
      ocr_confidence: confidence,
      ocr_engine: 'gemini-2.5-flash',
      extracted_fields: fields,
      missing_fields: missing,
      status: 'extracted',
    })
    .eq('id', upload.id);

  return { raw_text, confidence, fields, missing };
}
