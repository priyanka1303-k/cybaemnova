import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';
import { SEED_TEMPLATES } from '@/lib/agreements/seedTemplates';

export interface Agreement {
  id: string;
  agreement_number: string;
  agreement_type: string;
  title: string;
  status: string;
  client_id: string | null;
  vendor_id: string | null;
  partner_id: string | null;
  investor_id: string | null;
  deal_id: string | null;
  counterparty_name: string | null;
  counterparty_legal_name: string | null;
  counterparty_email: string | null;
  contract_value: number | null;
  currency: string | null;
  effective_date: string | null;
  start_date: string | null;
  end_date: string | null;
  signed_date: string | null;
  template_id: string | null;
  variables: any;
  branding_config: any;
  created_at: string;
  updated_at: string;
}

export interface AgreementSection {
  id: string;
  agreement_id: string;
  section_key: string;
  section_title: string;
  section_body: string;
  display_order: number;
  is_locked: boolean;
  is_annexure: boolean;
}

export interface AgreementTemplate {
  id: string;
  template_key: string;
  template_name: string;
  agreement_type: string;
  category: string | null;
  description: string | null;
  default_governing_law: string | null;
  default_jurisdiction: string | null;
  is_active: boolean;
  is_system_default: boolean;
}

export const useAgreements = (filters?: { status?: string; type?: string }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();

  // ----- Templates -----
  const templatesQuery = useQuery({
    queryKey: ['agreement-templates', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await (supabase as any)
        .from('agreement_templates')
        .select('*')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .order('category', { ascending: true });
      if (error) throw error;

      // Seed any missing templates (idempotent — checks per template_key)
      const existingKeys = new Set((data || []).map((t: any) => t.template_key));
      const missing = SEED_TEMPLATES.some(t => !existingKeys.has(t.template_key));
      if (!data || data.length === 0 || missing) {
        await seedTemplatesForTenant(tenantId, user?.id);
        const { data: seeded } = await (supabase as any)
          .from('agreement_templates')
          .select('*')
          .eq('tenant_id', tenantId)
          .eq('is_active', true)
          .order('category', { ascending: true });
        return (seeded || []) as AgreementTemplate[];
      }
      return data as AgreementTemplate[];
    },
    enabled: !!tenantId,
  });

  // ----- Agreements list -----
  const agreementsQuery = useQuery({
    queryKey: ['agreements', tenantId, filters],
    queryFn: async () => {
      if (!tenantId) return [];
      let q = (supabase as any)
        .from('agreements')
        .select('*')
        .eq('tenant_id', tenantId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (filters?.status) q = q.eq('status', filters.status);
      if (filters?.type) q = q.eq('agreement_type', filters.type);
      const { data, error } = await q;
      if (error) throw error;
      return data as Agreement[];
    },
    enabled: !!tenantId,
  });

  // ----- Create agreement from template -----
  const createAgreement = useMutation({
    mutationFn: async (input: {
      template_id?: string | null;
      blank?: boolean;
      agreement_type?: string;
      title: string;
      counterparty_type?: string;
      counterparty_name?: string;
      counterparty_legal_name?: string;
      counterparty_email?: string;
      counterparty_address?: string;
      client_id?: string | null;
      vendor_id?: string | null;
      partner_id?: string | null;
      investor_id?: string | null;
      deal_id?: string | null;
      contract_value?: number | null;
      effective_date?: string | null;
      start_date?: string | null;
      end_date?: string | null;
      variables?: Record<string, any>;
    }) => {
      if (!tenantId || !user) throw new Error('Not authenticated');

      // Load template + sections (skip for blank/freeform)
      let template: any = null;
      let tplSections: any[] = [];
      if (!input.blank && input.template_id) {
        const { data: tpl, error: tErr } = await (supabase as any)
          .from('agreement_templates')
          .select('*')
          .eq('id', input.template_id)
          .single();
        if (tErr) throw tErr;
        template = tpl;

        const { data: secs, error: sErr } = await (supabase as any)
          .from('agreement_template_sections')
          .select('*')
          .eq('template_id', input.template_id)
          .order('display_order', { ascending: true });
        if (sErr) throw sErr;
        tplSections = secs || [];
      }

      const resolvedAgreementType = template?.agreement_type ?? input.agreement_type ?? 'custom';

      // Generate agreement number via DB function
      const { data: numData, error: numErr } = await (supabase as any).rpc('generate_agreement_number', {
        p_tenant_id: tenantId,
        p_agreement_type: resolvedAgreementType,
      });
      if (numErr) throw numErr;

      // Create agreement
      const { data: agreement, error: aErr } = await (supabase as any)
        .from('agreements')
        .insert({
          tenant_id: tenantId,
          agreement_number: numData,
          agreement_type: resolvedAgreementType,
          template_id: template?.id ?? null,
          title: input.title,
          status: 'draft',
          counterparty_type: input.counterparty_type ?? null,
          counterparty_name: input.counterparty_name ?? null,
          counterparty_legal_name: input.counterparty_legal_name ?? null,
          counterparty_email: input.counterparty_email ?? null,
          counterparty_address: input.counterparty_address ?? null,
          client_id: input.client_id ?? null,
          vendor_id: input.vendor_id ?? null,
          partner_id: input.partner_id ?? null,
          investor_id: input.investor_id ?? null,
          deal_id: input.deal_id ?? null,
          contract_value: input.contract_value ?? null,
          currency: 'INR',
          effective_date: input.effective_date ?? null,
          start_date: input.start_date ?? null,
          end_date: input.end_date ?? null,
          governing_law: template?.default_governing_law ?? null,
          jurisdiction: template?.default_jurisdiction ?? null,
          variables: input.variables ?? {},
          branding_config: template?.branding_config ?? {},
          created_by: user.id,
        })
        .select()
        .single();
      if (aErr) throw aErr;

      // Copy template sections to agreement_sections, OR seed a single blank section
      if (tplSections && tplSections.length > 0) {
        const rows = tplSections.map((s: any) => ({
          tenant_id: tenantId,
          agreement_id: agreement.id,
          section_key: s.section_key,
          section_title: s.section_title,
          section_body: s.section_body,
          display_order: s.display_order,
          is_locked: s.is_locked,
          is_annexure: s.is_annexure,
        }));
        const { error: secErr } = await (supabase as any).from('agreement_sections').insert(rows);
        if (secErr) throw secErr;
      } else if (input.blank) {
        const { error: secErr } = await (supabase as any).from('agreement_sections').insert([{
          tenant_id: tenantId,
          agreement_id: agreement.id,
          section_key: 'freeform',
          section_title: 'Agreement Body',
          section_body: '# ' + input.title + '\n\nWrite your agreement content here. Use **bold**, lists with - or *, and tables in pipe format.',
          display_order: 1,
          is_locked: false,
          is_annexure: false,
        }]);
        if (secErr) throw secErr;
      }

      return agreement;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agreements'] });
      toast({ title: 'Agreement created', description: 'Draft is ready in the Builder.' });
    },
    onError: (err: any) => {
      toast({ title: 'Failed to create agreement', description: err.message, variant: 'destructive' });
    },
  });

  const deleteAgreement = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('agreements')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agreements'] });
      toast({ title: 'Agreement deleted' });
    },
  });

  return {
    agreements: agreementsQuery.data ?? [],
    isLoading: agreementsQuery.isLoading,
    templates: templatesQuery.data ?? [],
    templatesLoading: templatesQuery.isLoading,
    createAgreement,
    deleteAgreement,
  };
};

export const useAgreement = (id: string | undefined) => {
  const queryClient = useQueryClient();
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();

  const agreementQuery = useQuery({
    queryKey: ['agreement', id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('agreements')
        .select('*')
        .eq('id', id!)
        .single();
      if (error) throw error;
      return data as Agreement;
    },
    enabled: !!id,
  });

  const sectionsQuery = useQuery({
    queryKey: ['agreement-sections', id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('agreement_sections')
        .select('*')
        .eq('agreement_id', id!)
        .order('display_order', { ascending: true });
      if (error) throw error;
      return data as AgreementSection[];
    },
    enabled: !!id,
  });

  const partiesQuery = useQuery({
    queryKey: ['agreement-parties', id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('agreement_parties')
        .select('*')
        .eq('agreement_id', id!)
        .order('signing_order', { ascending: true });
      if (error) throw error;
      return data as any[];
    },
    enabled: !!id,
  });

  const updateAgreement = useMutation({
    mutationFn: async (updates: Partial<Agreement>) => {
      const { data, error } = await (supabase as any)
        .from('agreements')
        .update(updates)
        .eq('id', id!)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agreement', id] });
      queryClient.invalidateQueries({ queryKey: ['agreements'] });
      toast({ title: 'Saved' });
    },
    onError: (err: any) => {
      toast({ title: 'Save failed', description: err.message, variant: 'destructive' });
    },
  });

  const updateSection = useMutation({
    mutationFn: async ({ sectionId, body }: { sectionId: string; body: string }) => {
      const { error } = await (supabase as any)
        .from('agreement_sections')
        .update({ section_body: body, updated_at: new Date().toISOString() })
        .eq('id', sectionId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agreement-sections', id] });
    },
    onError: (err: any) => {
      toast({ title: 'Save failed', description: err.message, variant: 'destructive' });
    },
  });

  return {
    agreement: agreementQuery.data,
    sections: sectionsQuery.data ?? [],
    parties: partiesQuery.data ?? [],
    isLoading: agreementQuery.isLoading || sectionsQuery.isLoading,
    updateAgreement,
    updateSection,
  };
};

// ---------- Seeding ----------
async function seedTemplatesForTenant(tenantId: string, userId?: string) {
  for (const tpl of SEED_TEMPLATES) {
    const { data: existing } = await (supabase as any)
      .from('agreement_templates')
      .select('id')
      .eq('tenant_id', tenantId)
      .eq('template_key', tpl.template_key)
      .maybeSingle();
    if (existing) continue;

    const { data: created, error: tErr } = await (supabase as any)
      .from('agreement_templates')
      .insert({
        tenant_id: tenantId,
        template_key: tpl.template_key,
        template_name: tpl.template_name,
        agreement_type: tpl.agreement_type,
        category: tpl.category,
        description: tpl.description,
        default_governing_law: tpl.default_governing_law,
        default_jurisdiction: tpl.default_jurisdiction,
        is_active: true,
        is_system_default: true,
        version: '1.0',
        created_by: userId ?? null,
      })
      .select()
      .single();
    if (tErr || !created) continue;

    const sectionRows = tpl.sections.map((s) => ({
      tenant_id: tenantId,
      template_id: created.id,
      section_key: s.section_key,
      section_title: s.section_title,
      section_body: s.section_body,
      display_order: s.display_order,
      is_locked: s.is_locked ?? false,
      is_annexure: s.is_annexure ?? false,
      is_required: s.is_required ?? false,
    }));
    await (supabase as any).from('agreement_template_sections').insert(sectionRows);
  }
}
