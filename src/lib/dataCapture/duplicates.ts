import { supabase } from '@/integrations/supabase/client';

export interface DuplicateMatch {
  table: 'leads' | 'vendors' | 'hr_candidates' | 'clients' | 'visitor_logs';
  id: string;
  label: string;
  matchedOn: string;
}

const last10 = (s?: string) => (s || '').replace(/\D/g, '').slice(-10);

/** Cross-module duplicate check against leads, vendors, candidates, clients, visitors. */
export const findDuplicates = async (
  tenantId: string,
  fields: {
    email?: string;
    mobile?: string;
    company_name?: string;
    vendor_name?: string;
    candidate_name?: string;
    customer_name?: string;
    visitor_name?: string;
  },
): Promise<DuplicateMatch[]> => {
  const out: DuplicateMatch[] = [];
  const phone = last10(fields.mobile);

  // Leads
  if (fields.email || phone) {
    const filters: string[] = [];
    if (fields.email) filters.push(`email.ilike.${fields.email}`);
    if (phone) filters.push(`mobile.ilike.%${phone}%`);
    const { data } = await (supabase as any)
      .from('leads')
      .select('id,business_name,email,mobile')
      .eq('tenant_id', tenantId)
      .or(filters.join(','))
      .limit(5);
    (data || []).forEach((r: any) =>
      out.push({
        table: 'leads',
        id: r.id,
        label: r.business_name || r.email || r.mobile,
        matchedOn: r.email === fields.email ? 'email' : 'mobile',
      }),
    );
  }

  // Vendors
  if (fields.email || phone || fields.vendor_name) {
    const filters: string[] = [];
    if (fields.email) filters.push(`email.ilike.${fields.email}`);
    if (phone) filters.push(`phone.ilike.%${phone}%`);
    if (fields.vendor_name) filters.push(`vendor_name.ilike.%${fields.vendor_name}%`);
    const { data } = await (supabase as any)
      .from('vendors')
      .select('id,vendor_name,email,phone')
      .eq('tenant_id', tenantId)
      .or(filters.join(','))
      .limit(5);
    (data || []).forEach((r: any) =>
      out.push({
        table: 'vendors',
        id: r.id,
        label: r.vendor_name || r.email || r.phone,
        matchedOn: r.email === fields.email ? 'email' : 'mobile/name',
      }),
    );
  }

  // Candidates
  if (fields.email || phone) {
    const filters: string[] = [];
    if (fields.email) filters.push(`email.ilike.${fields.email}`);
    if (phone) filters.push(`phone.ilike.%${phone}%`);
    const { data } = await (supabase as any)
      .from('hr_candidates')
      .select('id,full_name,email,phone')
      .eq('tenant_id', tenantId)
      .or(filters.join(','))
      .limit(5);
    (data || []).forEach((r: any) =>
      out.push({
        table: 'hr_candidates',
        id: r.id,
        label: r.full_name || r.email || r.phone,
        matchedOn: r.email === fields.email ? 'email' : 'mobile',
      }),
    );
  }

  // Customers (clients)
  if (fields.email || phone) {
    const filters: string[] = [];
    if (fields.email) filters.push(`email.ilike.${fields.email}`);
    if (phone) filters.push(`mobile.ilike.%${phone}%`);
    const { data } = await (supabase as any)
      .from('clients')
      .select('id,business_name,email,mobile')
      .eq('tenant_id', tenantId)
      .or(filters.join(','))
      .limit(5);
    (data || []).forEach((r: any) =>
      out.push({
        table: 'clients',
        id: r.id,
        label: r.business_name || r.email || r.mobile,
        matchedOn: r.email === fields.email ? 'email' : 'mobile',
      }),
    );
  }

  // Visitors (same mobile in last 30 days = potential duplicate)
  if (phone) {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data } = await (supabase as any)
      .from('visitor_logs')
      .select('id,visitor_name,mobile,check_in_at')
      .eq('tenant_id', tenantId)
      .ilike('mobile', `%${phone}%`)
      .gte('check_in_at', since)
      .limit(5);
    (data || []).forEach((r: any) =>
      out.push({
        table: 'visitor_logs',
        id: r.id,
        label: r.visitor_name || r.mobile,
        matchedOn: 'recent mobile',
      }),
    );
  }

  return out;
};
