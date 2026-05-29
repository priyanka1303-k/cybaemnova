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
  business_card: 'contact',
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

/** Resolve or create a fallback "OCR Talent Pool" job opening for the tenant. */
const ensureTalentPoolOpening = async (tenantId: string, userId: string): Promise<string> => {
  const { data: existing } = await (supabase as any)
    .from('job_openings')
    .select('id')
    .eq('tenant_id', tenantId)
    .eq('title', 'OCR Talent Pool')
    .maybeSingle();
  if (existing?.id) return existing.id;

  const { data, error } = await (supabase as any)
    .from('job_openings')
    .insert({
      tenant_id: tenantId,
      title: 'OCR Talent Pool',
      department: 'General',
      status: 'open',
      positions_count: 1,
      created_by: userId,
      description: 'Auto-created bucket for candidates captured via OCR uploads.',
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
};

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
        lead_source: 'custom_api',
        call_status: 'new',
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
  } else if (module === 'candidate') {
    const jobOpeningId = await ensureTalentPoolOpening(tenantId, userId);
    const fullName =
      fields.candidate_name?.trim() ||
      [fields.first_name, fields.last_name].filter(Boolean).join(' ').trim() ||
      'Unnamed Candidate';

    const expStr = (fields.experience || '').match(/\d+(\.\d+)?/)?.[0];
    const { data, error } = await (supabase as any)
      .from('hr_candidates')
      .insert({
        tenant_id: tenantId,
        job_opening_id: jobOpeningId,
        full_name: fullName,
        email: fields.email || null,
        phone: fields.mobile || null,
        skills: fields.skills || null,
        education: fields.education || null,
        experience_years: expStr ? Number(expStr) : null,
        source: 'ocr_capture',
        source_detail: `OCR upload ${uploadId}`,
        recruitment_status: 'application_received',
        created_by: userId,
      })
      .select('id')
      .single();
    if (error) throw error;
    recordId = data.id;
  } else if (module === 'visitor') {
    const { data, error } = await (supabase as any)
      .from('visitor_logs')
      .insert({
        tenant_id: tenantId,
        visitor_name: fields.visitor_name || fields.first_name || 'Unnamed Visitor',
        company_name: fields.company_name || null,
        mobile: fields.mobile || null,
        email: fields.email || null,
        purpose_of_visit: fields.purpose_of_visit || null,
        host_name: fields.host_name || null,
        source: 'ocr_capture',
        source_upload_id: uploadId,
        created_by: userId,
      })
      .select('id')
      .single();
    if (error) throw error;
    recordId = data.id;
  } else if (module === 'customer') {
    const businessName =
      fields.customer_name?.trim() ||
      fields.company_name?.trim() ||
      fields.contact_person?.trim() ||
      'Untitled Customer';
    const mobile = fields.mobile || 'N/A';
    // clients has a unique (mobile, tenant_id) constraint — upsert behavior:
    const { data: existing } = await (supabase as any)
      .from('clients')
      .select('id')
      .eq('tenant_id', tenantId)
      .eq('mobile', mobile)
      .maybeSingle();
    if (existing?.id) {
      recordId = existing.id;
    } else {
      const { data, error } = await (supabase as any)
        .from('clients')
        .insert({
          tenant_id: tenantId,
          business_name: businessName,
          contact_person: fields.contact_person || null,
          mobile,
          email: fields.email || null,
          address: fields.address || null,
          status: 'active',
        })
        .select('id')
        .single();
      if (error) throw error;
      recordId = data.id;
    }
  } else if (module === 'contact') {
    // Contacts require a parent client. Find or create one by company/mobile.
    const businessName =
      fields.company_name?.trim() ||
      [fields.first_name, fields.last_name].filter(Boolean).join(' ').trim() ||
      'Untitled Contact';
    const mobile = fields.mobile || 'N/A';
    let clientId: string | null = null;

    const { data: existingClient } = await (supabase as any)
      .from('clients')
      .select('id')
      .eq('tenant_id', tenantId)
      .eq('mobile', mobile)
      .maybeSingle();
    if (existingClient?.id) {
      clientId = existingClient.id;
    } else {
      const { data: newClient, error: cErr } = await (supabase as any)
        .from('clients')
        .insert({
          tenant_id: tenantId,
          business_name: businessName,
          contact_person:
            [fields.first_name, fields.last_name].filter(Boolean).join(' ').trim() || null,
          mobile,
          email: fields.email || null,
          address: fields.address || null,
          status: 'active',
        })
        .select('id')
        .single();
      if (cErr) throw cErr;
      clientId = newClient.id;
    }

    const contactName =
      [fields.first_name, fields.last_name].filter(Boolean).join(' ').trim() ||
      fields.contact_person ||
      businessName;

    const { data, error } = await (supabase as any)
      .from('client_contacts')
      .insert({
        tenant_id: tenantId,
        client_id: clientId,
        contact_name: contactName,
        role_title: fields.designation || fields.job_title || null,
        mobile: fields.mobile || null,
        email: fields.email || null,
        notes: `Auto-created from OCR upload ${uploadId}`,
      })
      .select('id')
      .single();
    if (error) throw error;
    recordId = data.id;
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
