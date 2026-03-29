import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Invoice {
  id: string;
  closure_id: string;
  invoice_number: number;
  amount: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  status: string;
  due_date: string | null;
  sent_at: string | null;
  paid_at: string | null;
  pdf_url: string | null;
  zoho_invoice_id: string | null;
  zoho_sync_status: string;
  zoho_sync_at: string | null;
  notes: string | null;
  created_by: string;
  created_at: string;
}

export interface Proposal {
  id: string;
  closure_id: string;
  lead_id?: string | null;
  proposal_number: number;
  title: string;
  content: Record<string, any>;
  amount: number;
  currency: string;
  status: string;
  sent_at: string | null;
  accepted_at: string | null;
  pdf_url: string | null;
  created_by: string;
  created_at: string;
}

export const useInvoices = (closureId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['invoices', closureId],
    queryFn: async () => {
      let query = supabase.from('invoices').select('*').order('created_at', { ascending: false });
      if (closureId) {
        query = query.eq('closure_id', closureId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data as Invoice[];
    },
  });

  const createInvoice = useMutation({
    mutationFn: async (invoiceData: {
      closure_id: string;
      amount: number;
      tax_amount?: number;
      currency?: string;
      due_date?: string;
      notes?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const totalAmount = invoiceData.amount + (invoiceData.tax_amount || 0);
      
      const { data, error } = await supabase
        .from('invoices')
        .insert({
          ...invoiceData,
          total_amount: totalAmount,
          created_by: userData.user.id,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast({ title: 'Invoice created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create invoice', description: error.message, variant: 'destructive' });
    },
  });

  const updateInvoiceStatus = useMutation({
    mutationFn: async ({ id, status, paid_at }: { id: string; status: string; paid_at?: string }) => {
      const { data, error } = await supabase
        .from('invoices')
        .update({ status, paid_at })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast({ title: 'Invoice updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update invoice', description: error.message, variant: 'destructive' });
    },
  });

  const markAsSent = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('invoices')
        .update({ status: 'sent', sent_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      toast({ title: 'Invoice marked as sent' });
    },
  });

  return { invoices, isLoading, createInvoice, updateInvoiceStatus, markAsSent };
};

export const useProposals = (closureId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: proposals = [], isLoading } = useQuery({
    queryKey: ['proposals', closureId],
    queryFn: async () => {
      let query = supabase.from('proposals').select('*').order('created_at', { ascending: false });
      if (closureId) {
        query = query.eq('closure_id', closureId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data as Proposal[];
    },
  });

  const createProposal = useMutation({
    mutationFn: async (proposalData: {
      closure_id?: string;
      lead_id?: string;
      title: string;
      content?: Record<string, any>;
      amount: number;
      currency?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const sanitizedAmount = Math.round(Number(proposalData.amount) || 0);
      const { data, error } = await supabase
        .from('proposals')
        .insert({
          ...proposalData,
          amount: sanitizedAmount,
          created_by: userData.user.id,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast({ title: 'Proposal created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create proposal', description: error.message, variant: 'destructive' });
    },
  });

  const updateProposalStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updates: any = { status };
      if (status === 'sent') updates.sent_at = new Date().toISOString();
      if (status === 'accepted') updates.accepted_at = new Date().toISOString();
      
      const { data, error } = await supabase
        .from('proposals')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast({ title: 'Proposal updated' });
    },
  });

  const updateProposal = useMutation({
    mutationFn: async ({ id, ...updateData }: { id: string; [key: string]: any }) => {
      const payload = { ...updateData };
      if ('amount' in payload) {
        payload.amount = Math.round(Number(payload.amount) || 0);
      }

      const { data, error } = await supabase
        .from('proposals')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['proposals'] });
      toast({ title: 'Proposal updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update proposal', description: error.message, variant: 'destructive' });
    },
  });

  return { proposals, isLoading, createProposal, updateProposalStatus, updateProposal };
};
