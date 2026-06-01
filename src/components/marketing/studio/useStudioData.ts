import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface BrandKit {
  id: string;
  tenant_id: string;
  name: string;
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  accent_color: string | null;
  colors: any;
  fonts: any;
  guidelines: string | null;
  social_handles: any;
  website: string | null;
  is_default: boolean;
  created_at: string;
}

export interface MarketingAsset {
  id: string;
  tenant_id: string;
  title: string | null;
  prompt: string;
  enriched_prompt: string | null;
  asset_type: string;
  platform: string | null;
  width: number | null;
  height: number | null;
  image_url: string | null;
  thumbnail_url: string | null;
  variants: any;
  brand_kit_id: string | null;
  status: string;
  business_type: string | null;
  industry: string | null;
  target_audience: string | null;
  style: string | null;
  language: string | null;
  model: string | null;
  created_by: string | null;
  created_at: string;
}

export const useBrandKits = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['marketing-brand-kits', tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<BrandKit[]> => {
      const { data, error } = await (supabase as any)
        .from('marketing_brand_kits')
        .select('*')
        .eq('tenant_id', tenantId!)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as BrandKit[];
    },
  });
};

export const useMarketingAssets = (filters?: { platform?: string; assetType?: string }) => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['marketing-assets', tenantId, filters],
    enabled: !!tenantId,
    queryFn: async (): Promise<MarketingAsset[]> => {
      let q = (supabase as any)
        .from('marketing_assets')
        .select('*')
        .eq('tenant_id', tenantId!)
        .order('created_at', { ascending: false })
        .limit(200);
      if (filters?.platform) q = q.eq('platform', filters.platform);
      if (filters?.assetType) q = q.eq('asset_type', filters.assetType);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as MarketingAsset[];
    },
  });
};
