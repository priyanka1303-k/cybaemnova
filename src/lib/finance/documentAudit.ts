/**
 * Logs a document action (print, pdf, email, delete, etc.) for audit trail.
 * Best-effort: never throws — logging failure must not block the user action.
 */
import { supabase } from '@/integrations/supabase/client';

export type DocumentActionType =
  | 'print'
  | 'pdf_download'
  | 'pdf_preview'
  | 'email'
  | 'whatsapp'
  | 'share_link'
  | 'edit'
  | 'soft_delete'
  | 'restore'
  | 'hard_delete'
  | 'duplicate'
  | 'bulk_export'
  | 'bulk_email'
  | 'bulk_archive'
  | 'bulk_delete';

export async function logDocumentAction(input: {
  tenantId: string;
  docType: string;
  docId: string;
  action: DocumentActionType;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const { data: u } = await supabase.auth.getUser();
    await supabase.from('document_action_log').insert({
      tenant_id: input.tenantId,
      doc_type: input.docType,
      doc_id: input.docId,
      action: input.action,
      performed_by: u.user?.id ?? null,
      metadata: input.metadata ?? {},
    } as never);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('logDocumentAction failed', e);
  }
}
