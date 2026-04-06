import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface CloudflareZone {
  id: string;
  name: string;
  status: string;
}

export const useCloudflareSetup = () => {
  const [zones, setZones] = useState<CloudflareZone[]>([]);
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);

  const verifyToken = useMutation({
    mutationFn: async (apiToken: string) => {
      const { data, error } = await supabase.functions.invoke('cloudflare-dns-setup', {
        body: { action: 'verify_token', api_token: apiToken },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setTokenValid(data.success);
      if (data.success) toast.success('Cloudflare API token verified!');
      else toast.error('Invalid API token.');
    },
    onError: () => {
      setTokenValid(false);
      toast.error('Failed to verify token.');
    },
  });

  const fetchZones = useMutation({
    mutationFn: async (apiToken: string) => {
      const { data, error } = await supabase.functions.invoke('cloudflare-dns-setup', {
        body: { action: 'list_zones', api_token: apiToken },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setZones(data.zones || []);
      if (!data.zones?.length) toast.warning('No active zones found.');
    },
    onError: () => toast.error('Failed to fetch zones.'),
  });

  const autoConfigure = useMutation({
    mutationFn: async (params: { apiToken: string; zoneId: string; domainId: string; domainName: string }) => {
      const { data, error } = await supabase.functions.invoke('cloudflare-dns-setup', {
        body: {
          action: 'auto_configure',
          api_token: params.apiToken,
          zone_id: params.zoneId,
          domain_id: params.domainId,
          domain_name: params.domainName,
        },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      const allSuccess = data.results?.every((r: any) => r.success);
      if (allSuccess) toast.success('DNS records configured automatically!');
      else toast.warning('Some records failed. Check the results.');
    },
    onError: () => toast.error('Auto DNS configuration failed.'),
  });

  return { verifyToken, fetchZones, autoConfigure, zones, tokenValid, setTokenValid };
};
