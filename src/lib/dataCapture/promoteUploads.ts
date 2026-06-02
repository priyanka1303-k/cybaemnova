import { supabase } from '@/integrations/supabase/client';
import type { DataCaptureUpload } from '@/hooks/useDataCapture';

export type PromoteTarget = 'lead' | 'prospect' | 'contact';

interface PromoteCtx {
  userId: string;
  tenantId: string;
}

const fields = (u: DataCaptureUpload) => {
  const ef = (u.extracted_fields || {}) as Record<string, any>;
  const firstName = ef.first_name || '';
  const lastName = ef.last_name || '';
  const fullName =
    ef.full_name || ef.contact_name || `${firstName} ${lastName}`.trim() || ef.name || '';
  return {
    fullName: fullName || u.file_name,
    company: ef.company_name || ef.company || ef.business_name || 'Unknown',
    mobile: ef.mobile || ef.phone || ef.contact_number || '',
    email: ef.email || '',
    city: ef.city || '',
    title: ef.title || ef.designation || '',
    website: ef.website || '',
  };
};

const markPromoted = async (id: string, ctx: PromoteCtx, patch: Record<string, any>) => {
  await (supabase as any)
    .from('data_capture_uploads')
    .update({
      approval_status: 'approved',
      status: 'approved',
      approved_by: ctx.userId,
      approved_at: new Date().toISOString(),
      is_archived: true,
      archived_at: new Date().toISOString(),
      ...patch,
    })
    .eq('id', id);
};

const promoteOneToLead = async (u: DataCaptureUpload, ctx: PromoteCtx) => {
  const f = fields(u);
  if (!f.mobile && !f.email) throw new Error('No mobile or email found');

  // Reuse existing lead by mobile/email in tenant
  let leadId: string | null = null;
  const { data: existing } = await (supabase as any)
    .from('leads')
    .select('id')
    .eq('tenant_id', ctx.tenantId)
    .or(
      [
        f.mobile ? `mobile.eq.${f.mobile}` : null,
        f.email ? `email.eq.${f.email}` : null,
      ]
        .filter(Boolean)
        .join(','),
    )
    .limit(1)
    .maybeSingle();
  if (existing?.id) leadId = existing.id;

  if (!leadId) {
    const { data, error } = await (supabase as any)
      .from('leads')
      .insert({
        tenant_id: ctx.tenantId,
        assigned_to: ctx.userId,
        created_by: ctx.userId,
        lead_source: 'custom_api',
        business_name: f.company,
        contact_person: f.fullName,
        mobile: f.mobile || 'N/A',
        email: f.email || null,
        city: f.city || 'N/A',
      })
      .select('id')
      .single();
    if (error) throw error;
    leadId = data.id;
  }

  await markPromoted(u.id, ctx, { lead_id: leadId });
  return leadId;
};

const promoteOneToProspect = async (u: DataCaptureUpload, ctx: PromoteCtx) => {
  const f = fields(u);
  if (!f.mobile) throw new Error('Prospect requires mobile');

  const { data: existing } = await (supabase as any)
    .from('prospects')
    .select('id')
    .eq('tenant_id', ctx.tenantId)
    .eq('mobile', f.mobile)
    .limit(1)
    .maybeSingle();

  let id = existing?.id as string | undefined;
  if (!id) {
    const { data, error } = await (supabase as any)
      .from('prospects')
      .insert({
        tenant_id: ctx.tenantId,
        assigned_to: ctx.userId,
        created_by_user_id: ctx.userId,
        business_name: f.company,
        contact_person: f.fullName,
        mobile: f.mobile,
        email: f.email || null,
        city: f.city || null,
        website: f.website || null,
        source: 'manual',
        source_detail: 'data_capture',
      })
      .select('id')
      .single();
    if (error) throw error;
    id = data.id;
  }

  await markPromoted(u.id, ctx, {});
  return id;
};

const promoteOneToContact = async (u: DataCaptureUpload, ctx: PromoteCtx) => {
  const f = fields(u);
  if (!f.mobile && !f.email) throw new Error('No mobile or email found');

  let clientId: string | null = null;
  const orParts = [
    f.mobile ? `mobile.eq.${f.mobile}` : null,
    f.email ? `email.eq.${f.email}` : null,
  ].filter(Boolean) as string[];

  if (orParts.length) {
    const { data: existing } = await (supabase as any)
      .from('clients')
      .select('id')
      .eq('tenant_id', ctx.tenantId)
      .or(orParts.join(','))
      .limit(1)
      .maybeSingle();
    if (existing?.id) clientId = existing.id;
  }

  if (!clientId && f.company) {
    const { data: existing } = await (supabase as any)
      .from('clients')
      .select('id')
      .eq('tenant_id', ctx.tenantId)
      .eq('business_name', f.company)
      .limit(1)
      .maybeSingle();
    if (existing?.id) clientId = existing.id;
  }

  if (!clientId) {
    const { data, error } = await (supabase as any)
      .from('clients')
      .insert({
        tenant_id: ctx.tenantId,
        business_name: f.company,
        contact_person: f.fullName,
        mobile: f.mobile || 'N/A',
        email: f.email || null,
        city: f.city || null,
      })
      .select('id')
      .single();
    if (error) throw error;
    clientId = data.id;
  }

  const dedupe = [
    f.mobile ? `mobile.eq.${f.mobile}` : null,
    f.email ? `email.eq.${f.email}` : null,
  ]
    .filter(Boolean)
    .join(',');

  let contactId: string | undefined;
  if (dedupe) {
    const { data: existingContact } = await (supabase as any)
      .from('client_contacts')
      .select('id')
      .eq('tenant_id', ctx.tenantId)
      .eq('client_id', clientId)
      .or(dedupe)
      .limit(1)
      .maybeSingle();
    contactId = existingContact?.id;
  }

  if (!contactId) {
    const { data, error } = await (supabase as any)
      .from('client_contacts')
      .insert({
        tenant_id: ctx.tenantId,
        client_id: clientId,
        contact_name: f.fullName,
        role_title: f.title || null,
        mobile: f.mobile || null,
        email: f.email || null,
      })
      .select('id')
      .single();
    if (error) throw error;
    contactId = data.id;
  }

  await markPromoted(u.id, ctx, {});
  return contactId;
};


export const bulkPromoteUploads = async (
  uploads: DataCaptureUpload[],
  target: PromoteTarget,
  ctx: PromoteCtx,
  onProgress?: (done: number, total: number) => void,
) => {
  let ok = 0;
  let fail = 0;
  const errors: string[] = [];
  for (let i = 0; i < uploads.length; i++) {
    const u = uploads[i];
    try {
      if (target === 'lead') await promoteOneToLead(u, ctx);
      else if (target === 'prospect') await promoteOneToProspect(u, ctx);
      else await promoteOneToContact(u, ctx);
      ok++;
    } catch (e: any) {
      fail++;
      errors.push(`${u.file_name}: ${e.message || 'failed'}`);
    } finally {
      onProgress?.(i + 1, uploads.length);
    }
  }
  return { ok, fail, errors };
};
