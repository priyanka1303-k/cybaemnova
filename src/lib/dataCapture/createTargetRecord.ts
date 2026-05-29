import { supabase } from '@/integrations/supabase/client';
import type { DocType, ExtractedFields } from './extractors';

export type TargetModule =
  | 'lead'
  | 'vendor'
  | 'candidate'
  | 'visitor'
  | 'contact'
  | 'customer';

export const DEFAULT_TARGET: Record<DocType, TargetModule | null> = {
  business_card: 'lead',
  invoice: 'vendor',
  resume: 'candidate',
  visitor_form: 'visitor',
  customer_form: 'customer',
  other: null,
};

interface CreateArgs {
  tenantId: string;
  userId: string;
  uploadId: string;
  module: TargetModule;
  fields: ExtractedFields;
}

interface CreateResult {
  recordId: string;
  module: TargetModule;
}

/** Creates a record in the matching CRM table from extracted fields. */
export const createTargetRecord = async ({
  tenantId,
  userId,
  uploadId,
  module,
  fields,
}: CreateArgs): Promise<CreateResult> => {
  let recordId: string | null = null;

  if (module === 'lead') {
    const businessName =
      fields.company_name?.trim() ||
      [fields.first_name, fields.last_name].filter(Boolean).join(' ').trim() ||
      'Untitled Lead';
    const contactPerson =
      [fields.first_name, fields.last_name].filter(Boolean).join(' ').trim() ||
      businessName;

    const { data, error } = await (supabase as any)
      .from('leads')
      .insert({
        tenant_id: tenantId,
        assigned_to: userId,
        created_by: userId,
        lead_source: 'OCR Capture',
        call_status: 'New',
        business_name: businessName,
        contact_person: contactPerson,
        mobile: fields.mobile || 'N/A',
        email: fields.email || null,
        website: fields.website || null,
        city: 'Unknown',
        remarks: `Auto-created from OCR upload ${uploadId}`,
      })
      .select('id')
      .single();
    if (error) throw error;
    recordId = data.id;
  } else if (module === 'vendor') {
    const { data, error } = await (supabase as any)
      .from('vendors')
      .insert({
        tenant_id: tenantId,
        created_by: userId,
        vendor_name: fields.vendor_name || fields.company_name || 'Unnamed Vendor',
        email: fields.email || null,
        phone: fields.mobile || null,
        address: fields.address || null,
      })
      .select('id')
      .single();
    if (error) throw error;
    recordId = data.id;
  } else {
    // Fallback: log to data_capture_records only.
    recordId = null;
  }

  // Always log a link row, even when the target module is not yet wired.
  const { data: link, error: linkErr } = await (supabase as any)
    .from('data_capture_records')
    .insert({
      upload_id: uploadId,
      tenant_id: tenantId,
      target_module: module,
      target_record_id: recordId,
      action: 'create',
      payload: fields,
      created_by: userId,
    })
    .select('id, target_record_id')
    .single();
  if (linkErr) throw linkErr;

  return { recordId: recordId ?? link.id, module };
};
