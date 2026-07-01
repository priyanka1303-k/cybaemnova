import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface LandingPage {
  id: string;
  tenant_id: string;
  name: string;
  slug: string;
  status: 'draft' | 'published' | 'archived';
  template: string;
  headline: string | null;
  subheadline: string | null;
  hero_image_url: string | null;
  cta_label: string | null;
  cta_url: string | null;
  body_content: any;
  form_fields: Array<{ name: string; label: string; type: string; required?: boolean }>;
  theme: { primary?: string; background?: string; text?: string };
  meta_title: string | null;
  meta_description: string | null;
  og_image_url: string | null;
  tracking_pixels: { ga?: string; meta?: string; linkedin?: string };
  campaign_id: string | null;
  form_id: string | null;
  views_count: number;
  submissions_count: number;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

export const useLandingPages = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();

  const list = useQuery({
    queryKey: ['landing_pages'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('marketing_landing_pages')
        .select('*')
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return (data || []) as LandingPage[];
    },
    enabled: !!user,
  });

  const submissions = useQuery({
    queryKey: ['landing_page_submissions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('marketing_landing_page_submissions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const upsert = useMutation({
    mutationFn: async (payload: Partial<LandingPage> & { id?: string }) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const slug = payload.slug || slugify(payload.name || 'landing');
      const record: any = {
        ...payload,
        slug,
        tenant_id: profile?.tenant_id,
        created_by: user!.id,
      };
      if (record.status === 'published' && !record.published_at) record.published_at = new Date().toISOString();
      const { data, error } = payload.id
        ? await supabase.from('marketing_landing_pages').update(record).eq('id', payload.id).select().single()
        : await supabase.from('marketing_landing_pages').insert(record).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['landing_pages'] });
      toast({ title: 'Saved', description: 'Landing page saved successfully.' });
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: LandingPage['status'] }) => {
      const patch: any = { status };
      if (status === 'published') patch.published_at = new Date().toISOString();
      const { error } = await supabase.from('marketing_landing_pages').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['landing_pages'] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('marketing_landing_pages').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['landing_pages'] });
      toast({ title: 'Deleted' });
    },
  });

  const duplicate = useMutation({
    mutationFn: async (id: string) => {
      const src = list.data?.find((p) => p.id === id);
      if (!src) throw new Error('Not found');
      const { id: _i, created_at, updated_at, views_count, submissions_count, published_at, ...rest } = src as any;
      const copy = {
        ...rest,
        name: `${src.name} (Copy)`,
        slug: `${src.slug}-copy-${Math.random().toString(36).slice(2, 6)}`,
        status: 'draft',
      };
      const { error } = await supabase.from('marketing_landing_pages').insert(copy);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['landing_pages'] }),
  });

  return { pages: list.data || [], isLoading: list.isLoading, submissions: submissions.data || [], upsert, setStatus, remove, duplicate };
};

export const DEFAULT_FORM_FIELDS = [
  { name: 'full_name', label: 'Full Name', type: 'text', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'phone', label: 'Phone', type: 'tel', required: false },
  { name: 'company', label: 'Company', type: 'text', required: false },
];

export const LP_TEMPLATES = [
  { value: 'hero-form', label: 'Hero + Form (Lead Capture)' },
  { value: 'product-launch', label: 'Product Launch' },
  { value: 'webinar', label: 'Webinar Registration' },
  { value: 'ebook', label: 'eBook / Content Download' },
  { value: 'coming-soon', label: 'Coming Soon' },
];
