import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { sendWhatsAppMessage, triggerInternalAlert } from '@/hooks/useAutomations';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { fireNotificationEmail } from '@/lib/notificationEmail';

export const useClosures = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { tenantId } = useTenantFilter();

  // Real-time sync for closures table
  useRealtimeSync({
    table: 'closures',
    queryKeys: [['closures']],
  });
  const { data: closures = [], isLoading, error } = useQuery({
    queryKey: ['closures', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Fetch role for the current user
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userData.user.id)
        .single();

      const userRole = roleData?.role;

      // Sales executives: only deals they created or are assigned to
      if (userRole === 'sales_executive') {
        const { data, error } = await supabase
          .from('closures')
          .select('*, industries(id, name)')
          .eq('tenant_id', tenantId!)
          .eq('is_archived', false)
          .or(`sales_executive_id.eq.${userData.user.id},created_by.eq.${userData.user.id}`)
          .order('created_at', { ascending: false });
        if (error) throw error;
        return data;
      }

      // Admin / branch_manager / others: see all
      const { data, error } = await supabase
        .from('closures')
        .select('*, industries(id, name)')
        .eq('tenant_id', tenantId!)
        .eq('is_archived', false)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createClosure = useMutation({
    mutationFn: async (closureData: any) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Amount must be provided by user - no default value
      if (!closureData.amount || closureData.amount <= 0) {
        throw new Error('Amount is required and must be greater than 0');
      }
      
      // Get tenant_id from profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .single();

      if (!profileData?.tenant_id) throw new Error('No tenant assigned to your profile');

      const { data, error } = await supabase
        .from('closures')
        .insert({ 
          ...closureData, 
          tenant_id: profileData.tenant_id,
          sales_executive_id: userData.user.id,
          created_by: userData.user.id,
          client_id: closureData.client_id || null,
        })
        .select()
        .single();

      if (error) throw error;
      return { closure: data, userId: userData.user.id };
    },
    onSuccess: async ({ closure, userId }) => {
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['clients-selector'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast({ title: 'Deal closed successfully' });

      // If this closure was created from a lead, mark the lead as converted
      if (closure.lead_id) {
        await supabase
          .from('leads')
          .update({ 
            is_converted: true, 
            converted_at: new Date().toISOString(),
            call_status: 'won' 
          })
          .eq('id', closure.lead_id);
      }

      // Trigger WhatsApp message
      await sendWhatsAppMessage('deal_closed', closure.id);
      
      // Check for target met
      await triggerInternalAlert('target_met', undefined, userId);

      // Check for wrong commitment
      if (closure.wrong_commitment) {
        await triggerInternalAlert('wrong_commitment', closure.id);
      }

      // Fire deal closed email notification
      const { data: profile } = await supabase.from('profiles').select('email, full_name').eq('id', userId).single();
      if (profile?.email) {
        fireNotificationEmail({
          event_type: 'deal_closed',
          user_id: userId,
          user_email: profile.email,
          user_name: profile.full_name || undefined,
          title: '🎉 Deal Closed!',
          message: `Deal "${closure.business_name}" (${closure.deal_number}) has been closed successfully.`,
          module: 'deals',
          entity_id: closure.id,
          entity_type: 'closure',
          details: {
            'Business Name': closure.business_name || '',
            'Deal Number': String(closure.deal_number || ''),
            'Amount': String(closure.amount || ''),
          },
        });
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create closure', description: error.message, variant: 'destructive' });
    },
  });

  const updateClosure = useMutation({
    mutationFn: async ({ id, ...closureData }: any) => {
      // Check if closure can be edited (state machine enforcement)
      const { data: existingClosure, error: fetchError } = await supabase
        .from('closures')
        .select('is_locked, is_archived, payment_status, has_partial_payment')
        .eq('id', id)
        .single();

      if (fetchError) throw fetchError;

      // Check if editing is allowed
      if (existingClosure?.is_locked || existingClosure?.is_archived) {
        // Check if user is admin
        const { data: userData } = await supabase.auth.getUser();
        if (userData.user) {
          const { data: userRole } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', userData.user.id)
            .single();

          if (userRole?.role !== 'admin') {
            throw new Error('This closure is locked and cannot be edited');
          }
        }
      }

      // Prevent amount changes after partial payment (unless admin)
      if (existingClosure?.has_partial_payment && closureData.amount) {
        const { data: userData } = await supabase.auth.getUser();
        if (userData.user) {
          const { data: userRole } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', userData.user.id)
            .single();

          if (userRole?.role !== 'admin') {
            throw new Error('Amount cannot be changed after partial payment received');
          }
        }
      }

      const { data: oldClosure } = await supabase.from('closures').select('*').eq('id', id).single();
      const { data, error } = await supabase.from('closures').update(closureData).eq('id', id).select().single();
      if (error) throw error;
      return { closure: data, oldClosure };
    },
    onSuccess: async ({ closure, oldClosure }) => {
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      toast({ title: 'Closure updated successfully' });

      // If payment status changed to paid
      if (oldClosure?.payment_status !== 'paid' && closure.payment_status === 'paid') {
        await sendWhatsAppMessage('payment_received', closure.id);
      }

      // Check for wrong commitment flag change
      if (!oldClosure?.wrong_commitment && closure.wrong_commitment) {
        await triggerInternalAlert('wrong_commitment', closure.id);
      }

      // Fire deal update email notification
      const { data: ud } = await supabase.auth.getUser();
      if (ud.user) {
        const { data: profile } = await supabase.from('profiles').select('email, full_name').eq('id', ud.user.id).single();
        if (profile?.email) {
          const eventType = oldClosure?.payment_status !== closure.payment_status ? 'deal_stage_changed' : 'deal_updated';
          fireNotificationEmail({
            event_type: eventType,
            user_id: ud.user.id,
            user_email: profile.email,
            user_name: profile.full_name || undefined,
            title: eventType === 'deal_stage_changed' ? '📈 Deal Stage Changed' : '📊 Deal Updated',
            message: `Deal "${closure.business_name}" has been updated.${oldClosure?.payment_status !== closure.payment_status ? ` Payment status: ${closure.payment_status}` : ''}`,
            module: 'deals',
            entity_id: closure.id,
            entity_type: 'closure',
            details: {
              'Business Name': closure.business_name || '',
              'Status': closure.payment_status || '',
            },
          });
        }
      }
    },
  });

  // Archive closure (soft delete) - Admin only
  const archiveClosure = useMutation({
    mutationFn: async (id: string) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('archive_entity', {
        p_entity_type: 'closure',
        p_entity_id: id,
        p_user_id: userData.user.id,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      toast({ title: 'Closure archived successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to archive closure', description: error.message, variant: 'destructive' });
    },
  });

  // Mark payment sync failed
  const markSyncFailed = useMutation({
    mutationFn: async ({ id, errorMessage }: { id: string; errorMessage: string }) => {
      const { data, error } = await supabase
        .from('closures')
        .update({ 
          sync_status: 'sync_failed',
          last_sync_error: errorMessage,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['closures'] });
    },
  });

  return { closures, isLoading, error, createClosure, updateClosure, archiveClosure, markSyncFailed };
};
