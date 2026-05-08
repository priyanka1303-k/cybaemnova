import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { toast } from 'sonner';
import type { FinanceDocType } from '@/lib/finance/docTypes';

export interface DocumentBrand {
  id: string;
  tenant_id: string;
  name: string;
  legal_name: string | null;
  logo_url: string | null;
  signature_url: string | null;
  color_primary: string;
  color_accent: string;
  font_family: string;
  address: Record<string, unknown>;
  gst_number: string | null;
  pan_number: string | null;
  region: string;
  currency: string;
  footer_text: string | null;
  bank_details: Record<string, unknown>;
  upi_id: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface DocumentTemplate {
  id: string;
  tenant_id: string;
  doc_type: FinanceDocType;
  name: string;
  description: string | null;
  theme: string;
  layout_json: { blocks: unknown[] };
  css_overrides: string | null;
  locale: string;
  brand_id: string | null;
  version: number;
  status: 'draft' | 'published' | 'archived';
  is_default: boolean;
  preview_url: string | null;
  created_at: string;
  updated_at: string;
}

export function useBrands() {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['document_brands', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('document_brands')
        .select('*')
        .eq('tenant_id', tenantId!)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as DocumentBrand[];
    },
  });
}

export function useUpsertBrand() {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (brand: Partial<DocumentBrand> & { name: string }) => {
      if (!tenantId) throw new Error('No tenant');
      const payload = { ...brand, tenant_id: tenantId };
      const { data, error } = brand.id
        ? await supabase.from('document_brands').update(payload as never).eq('id', brand.id).select().single()
        : await supabase.from('document_brands').insert(payload as never).select().single();
      if (error) throw error;
      return data as unknown as DocumentBrand;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['document_brands'] });
      toast.success('Brand saved');
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('document_brands').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['document_brands'] });
      toast.success('Brand deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useTemplates(docType?: FinanceDocType) {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['document_templates', tenantId, docType ?? 'all'],
    enabled: !!tenantId,
    queryFn: async () => {
      let q = supabase.from('document_templates').select('*').eq('tenant_id', tenantId!);
      if (docType) q = q.eq('doc_type', docType);
      const { data, error } = await q.order('updated_at', { ascending: false });
      if (error) throw error;
      return data as unknown as DocumentTemplate[];
    },
  });
}

export function useTemplate(id?: string) {
  return useQuery({
    queryKey: ['document_template', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from('document_templates').select('*').eq('id', id!).single();
      if (error) throw error;
      return data as unknown as DocumentTemplate;
    },
  });
}

export function useUpsertTemplate() {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (tpl: Partial<DocumentTemplate> & { doc_type: FinanceDocType; name: string }) => {
      if (!tenantId) throw new Error('No tenant');
      const payload = { ...tpl, tenant_id: tenantId };
      const { data, error } = tpl.id
        ? await supabase.from('document_templates').update(payload as never).eq('id', tpl.id).select().single()
        : await supabase.from('document_templates').insert(payload as never).select().single();
      if (error) throw error;
      return data as unknown as DocumentTemplate;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['document_templates'] });
      qc.invalidateQueries({ queryKey: ['document_template'] });
      toast.success('Template saved');
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('document_templates').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['document_templates'] });
      toast.success('Template deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
