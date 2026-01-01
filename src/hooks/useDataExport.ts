import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface DataExportLog {
  id: string;
  user_id: string;
  export_type: string;
  entity_type: string;
  filters?: Record<string, any>;
  record_count?: number;
  file_url?: string;
  status: 'processing' | 'completed' | 'failed';
  started_at: string;
  completed_at?: string;
  expires_at?: string;
}

export const useDataExport = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch user's export logs
  const { data: exports = [], isLoading } = useQuery({
    queryKey: ['data-exports'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('data_export_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      return data as DataExportLog[];
    },
  });

  // Create a new export request
  const createExport = useMutation({
    mutationFn: async (exportData: {
      export_type: 'csv' | 'excel' | 'json';
      entity_type: 'leads' | 'closures' | 'payments' | 'chat_logs';
      filters?: Record<string, any>;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('data_export_logs')
        .insert({
          user_id: userData.user.id,
          export_type: exportData.export_type,
          entity_type: exportData.entity_type,
          filters: exportData.filters || {},
          status: 'processing',
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['data-exports'] });
      toast({ 
        title: 'Export started', 
        description: 'Your export is being processed. Check back shortly.' 
      });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Export failed', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Export leads data
  const exportLeads = async (filters?: Record<string, any>) => {
    return createExport.mutateAsync({
      export_type: 'csv',
      entity_type: 'leads',
      filters,
    });
  };

  // Export closures data
  const exportClosures = async (filters?: Record<string, any>) => {
    return createExport.mutateAsync({
      export_type: 'csv',
      entity_type: 'closures',
      filters,
    });
  };

  // Export payments data
  const exportPayments = async (filters?: Record<string, any>) => {
    return createExport.mutateAsync({
      export_type: 'csv',
      entity_type: 'payments',
      filters,
    });
  };

  // Export chat logs
  const exportChatLogs = async (filters?: Record<string, any>) => {
    return createExport.mutateAsync({
      export_type: 'json',
      entity_type: 'chat_logs',
      filters,
    });
  };

  return {
    exports,
    isLoading,
    createExport,
    exportLeads,
    exportClosures,
    exportPayments,
    exportChatLogs,
    isExporting: createExport.isPending,
  };
};
