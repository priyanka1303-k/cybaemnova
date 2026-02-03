import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Json } from '@/integrations/supabase/types';

export interface ProformaLineItem {
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface ProformaInvoice {
  id: string;
  proforma_number: number;
  tenant_id: string | null;
  quotation_id: string | null;
  closure_id: string | null;
  client_id: string | null;
  business_name: string;
  contact_person: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  line_items: ProformaLineItem[];
  amount: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  proforma_owner_id: string | null;
  created_by: string;
  share_with_client: boolean;
  shared_at: string | null;
  shared_via: string | null;
  payment_link: string | null;
  payment_link_type: string | null;
  payment_status: string;
  payment_received: number;
  notes: string | null;
  valid_till: string | null;
  pdf_url: string | null;
  created_at: string;
  updated_at: string;
  proforma_owner?: { id: string; full_name: string; email: string } | null;
  creator?: { id: string; full_name: string; email: string } | null;
  quotation?: { id: string; formatted_number: string } | null;
}

export const useProformaInvoices = (quotationId?: string, closureId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: proformas = [], isLoading } = useQuery({
    queryKey: ['proforma-invoices', quotationId, closureId],
    queryFn: async () => {
      let query = supabase
        .from('proforma_invoices')
        .select(`
          *,
          proforma_owner:profiles!proforma_invoices_proforma_owner_id_fkey(id, full_name, email),
          creator:profiles!proforma_invoices_created_by_fkey(id, full_name, email),
          quotation:quotations(id, formatted_number)
        `)
        .order('created_at', { ascending: false });

      if (quotationId) {
        query = query.eq('quotation_id', quotationId);
      }
      if (closureId) {
        query = query.eq('closure_id', closureId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as unknown as ProformaInvoice[];
    },
  });

  const createFromQuotation = useMutation({
    mutationFn: async (quotationId: string) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Get quotation data
      const { data: quotation, error: quotationError } = await supabase
        .from('quotations')
        .select('*')
        .eq('id', quotationId)
        .single();

      if (quotationError) throw quotationError;
      if (!quotation) throw new Error('Quotation not found');

      // Check if quotation is approved
      if (quotation.approval_status !== 'approved' && quotation.requires_approval) {
        throw new Error('Quotation must be approved before creating proforma');
      }

      const proformaData = {
        quotation_id: quotationId,
        closure_id: quotation.closure_id,
        client_id: quotation.client_id,
        business_name: quotation.business_name,
        contact_person: quotation.contact_person,
        contact_email: quotation.contact_email,
        contact_phone: quotation.contact_phone,
        line_items: quotation.line_items,
        amount: quotation.amount,
        discount_amount: quotation.discount_amount,
        tax_amount: quotation.tax_amount,
        total_amount: quotation.total_amount,
        currency: quotation.currency,
        proforma_owner_id: quotation.quotation_owner_id,
        created_by: userData.user.id,
        valid_till: quotation.valid_till,
      };

      const { data, error } = await supabase
        .from('proforma_invoices')
        .insert(proformaData)
        .select()
        .single();

      if (error) throw error;

      // Log audit
      await supabase.from('quotation_audit_log').insert({
        quotation_id: quotationId,
        action_type: 'proforma_created',
        action_by: userData.user.id,
        new_values: { proforma_id: data.id } as unknown as Json,
        notes: `Proforma Invoice #${data.proforma_number} created from quotation`,
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proforma-invoices'] });
      queryClient.invalidateQueries({ queryKey: ['quotation-audit'] });
      toast({ title: 'Proforma invoice created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create proforma', description: error.message, variant: 'destructive' });
    },
  });

  const createProforma = useMutation({
    mutationFn: async (data: {
      closure_id?: string;
      client_id?: string;
      business_name: string;
      contact_person?: string;
      contact_email?: string;
      contact_phone?: string;
      line_items?: ProformaLineItem[];
      amount: number;
      discount_amount?: number;
      tax_amount?: number;
      currency?: string;
      proforma_owner_id?: string;
      valid_till?: string;
      notes?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const totalAmount = data.amount - (data.discount_amount || 0) + (data.tax_amount || 0);

      const { data: result, error } = await supabase
        .from('proforma_invoices')
        .insert({
          ...data,
          line_items: data.line_items as unknown as Json,
          total_amount: totalAmount,
          created_by: userData.user.id,
          proforma_owner_id: data.proforma_owner_id || userData.user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proforma-invoices'] });
      toast({ title: 'Proforma invoice created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create proforma', description: error.message, variant: 'destructive' });
    },
  });

  const updateProforma = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<Omit<ProformaInvoice, 'line_items'>> & { line_items?: ProformaLineItem[] }) => {
      const updatePayload: Record<string, unknown> = { 
        ...updates, 
        updated_at: new Date().toISOString() 
      };
      if (updates.line_items) {
        updatePayload.line_items = updates.line_items as unknown as Json;
      }
      const { data, error } = await supabase
        .from('proforma_invoices')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proforma-invoices'] });
      toast({ title: 'Proforma updated' });
    },
  });

  const shareProforma = useMutation({
    mutationFn: async ({ id, channel }: { id: string; channel: 'email' | 'portal' | 'whatsapp' }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('proforma_invoices')
        .update({
          share_with_client: true,
          shared_at: new Date().toISOString(),
          shared_via: channel,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['proforma-invoices'] });
      toast({ title: `Proforma shared via ${variables.channel}` });
    },
  });

  const addPaymentLink = useMutation({
    mutationFn: async ({ 
      id, 
      payment_link, 
      payment_link_type 
    }: { 
      id: string; 
      payment_link: string; 
      payment_link_type: 'razorpay' | 'stripe' | 'upi' | 'custom';
    }) => {
      const { data, error } = await supabase
        .from('proforma_invoices')
        .update({ payment_link, payment_link_type, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proforma-invoices'] });
      toast({ title: 'Payment link added' });
    },
  });

  const updatePaymentStatus = useMutation({
    mutationFn: async ({ 
      id, 
      payment_status, 
      payment_received 
    }: { 
      id: string; 
      payment_status: 'pending' | 'partial' | 'paid';
      payment_received?: number;
    }) => {
      const { data, error } = await supabase
        .from('proforma_invoices')
        .update({ 
          payment_status, 
          payment_received: payment_received || 0,
          updated_at: new Date().toISOString() 
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proforma-invoices'] });
      toast({ title: 'Payment status updated' });
    },
  });

  return {
    proformas,
    isLoading,
    createFromQuotation,
    createProforma,
    updateProforma,
    shareProforma,
    addPaymentLink,
    updatePaymentStatus,
  };
};
