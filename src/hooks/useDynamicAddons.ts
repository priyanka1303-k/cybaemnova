import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface DynamicAddon {
  id: string;
  addon_key: string;
  addon_name: string;
  description: string | null;
  category: string;
  price_per_user: number;
  currency: string;
  module_keys: string[];
  sidebar_groups: string[];
  features: { label: string; included: boolean }[];
  trial_included: boolean;
  is_active: boolean;
  display_order: number;
  icon: string | null;
}

/**
 * Fetches the live add-on catalog from `addons_master`.
 * Single source of truth shared between the public pricing page and Super Admin.
 */
export const useDynamicAddons = () => {
  const [addons, setAddons] = useState<DynamicAddon[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAddons = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('addons_master')
      .select('*')
      .eq('is_active', true)
      .order('display_order');
    setAddons((data || []) as unknown as DynamicAddon[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAddons();
  }, [fetchAddons]);

  return { addons, loading, refetch: fetchAddons };
};
