import { supabase } from '@/integrations/supabase/client';

export interface DuplicateMatch {
  table: 'leads' | 'vendors';
  id: string;
  label: string;
  matchedOn: string;
}

/** Cheap regex check against leads & vendors using email + mobile. */
export const findDuplicates = async (
  tenantId: string,
  fields: { email?: string; mobile?: string; company_name?: string; vendor_name?: string },
): Promise<DuplicateMatch[]> => {
  const out: DuplicateMatch[] = [];

  if (fields.email || fields.mobile) {
    const filters: string[] = [];
    if (fields.email) filters.push(`email.ilike.${fields.email}`);
    if (fields.mobile) filters.push(`mobile.ilike.%${fields.mobile.replace(/\D/g, '').slice(-10)}%`);
    if (filters.length) {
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
  }

  if (fields.email || fields.mobile || fields.vendor_name) {
    const filters: string[] = [];
    if (fields.email) filters.push(`email.ilike.${fields.email}`);
    if (fields.mobile) filters.push(`phone.ilike.%${fields.mobile.replace(/\D/g, '').slice(-10)}%`);
    if (fields.vendor_name) filters.push(`vendor_name.ilike.%${fields.vendor_name}%`);
    if (filters.length) {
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
  }

  return out;
};
