import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ReferenceType {
  id: string;
  name: string;
  display_label: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export const useReferenceTypes = () => {
  const { data: referenceTypes = [], isLoading, error } = useQuery({
    queryKey: ['reference-types'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reference_type_config')
        .select('*')
        .eq('is_active', true)
        .order('display_order');
      if (error) throw error;
      return data as ReferenceType[];
    },
  });

  return { referenceTypes, isLoading, error };
};
