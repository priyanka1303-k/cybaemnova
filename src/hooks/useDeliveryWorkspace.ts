import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface DeliveryItem {
  id: string;
  closure_id: string;
  payment_received: boolean;
  details_received: boolean;
  start_time: string | null;
  deadline: string | null;
  website_live_time: string | null;
  sla_status: string;
  delivery_start_date: string | null;
  expected_delivery_date: string | null;
  delivery_notes: string | null;
  delivery_status: string | null;
  assigned_delivery_user_id: string | null;
  assignment_timestamp: string | null;
  // Joined closure data (non-financial for delivery role)
  closures?: {
    id: string;
    deal_number: number;
    business_name: string;
    mobile: string;
    client_email: string | null;
    client_category: string;
    website_url: string | null;
    remarks: string | null;
    selected_services: string[] | null;
    industry_id: string | null;
    // Client data
    clients?: {
      id: string;
      business_name: string;
      contact_person: string | null;
      mobile: string;
      email: string | null;
      city: string | null;
      industry_id: string | null;
    } | null;
    // Industry data
    industries?: {
      name: string;
    } | null;
  };
}

export const useDeliveryWorkspace = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { role, user } = useAuth();

  // Fetch delivery items - for delivery role, only assigned items
  const { data: deliveryItems = [], isLoading, error } = useQuery({
    queryKey: ['delivery-workspace', user?.id, role],
    queryFn: async () => {
      let query = supabase
        .from('delivery_sla')
        .select(`
          *,
          closures (
            id,
            deal_number,
            business_name,
            mobile,
            client_email,
            client_category,
            website_url,
            remarks,
            selected_services,
            industry_id,
            clients (
              id,
              business_name,
              contact_person,
              mobile,
              email,
              city,
              industry_id
            ),
            industries (
              name
            )
          )
        `)
        .order('created_at', { ascending: false });

      // For delivery role, only show assigned items
      if (role === 'delivery' && user) {
        query = query.eq('assigned_delivery_user_id', user.id);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as DeliveryItem[];
    },
    enabled: !!user,
  });

  // Update delivery status
  const updateDeliveryStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { data, error } = await supabase
        .from('delivery_sla')
        .update({ delivery_status: status })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-workspace'] });
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      toast({ title: 'Delivery status updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update status', description: error.message, variant: 'destructive' });
    },
  });

  // Update delivery notes
  const updateDeliveryNotes = useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes: string }) => {
      const { data, error } = await supabase
        .from('delivery_sla')
        .update({ delivery_notes: notes })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-workspace'] });
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      toast({ title: 'Notes updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update notes', description: error.message, variant: 'destructive' });
    },
  });

  // Mark details received (delivery action)
  const markDetailsReceived = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('delivery_sla')
        .update({ details_received: true })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-workspace'] });
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      toast({ title: 'Details marked as received' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
    },
  });

  // Mark website live (delivery action)
  const markWebsiteLive = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('delivery_sla')
        .update({ 
          website_live_time: new Date().toISOString(),
          delivery_status: 'completed',
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-workspace'] });
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      toast({ title: 'Website marked as live!' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
    },
  });

  return {
    deliveryItems,
    isLoading,
    error,
    updateDeliveryStatus,
    updateDeliveryNotes,
    markDetailsReceived,
    markWebsiteLive,
  };
};

// Delivery status options
export const DELIVERY_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', variant: 'warning' as const },
  { value: 'in_progress', label: 'In Progress', variant: 'primary' as const },
  { value: 'on_hold', label: 'On Hold', variant: 'muted' as const },
  { value: 'completed', label: 'Completed', variant: 'success' as const },
];
