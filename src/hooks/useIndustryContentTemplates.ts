import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface IndustryContentTemplate {
  id: string;
  tenant_id: string;
  industry_key: string;
  industry_label: string;
  intro_text: string;
  services_text: string;
  cta_text: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const DEFAULT_INDUSTRIES = [
  { key: 'healthcare', label: 'Healthcare', intro: 'We understand the critical importance of patient data security and regulatory compliance in the healthcare industry.', services: 'Our solutions include HIPAA-compliant cloud infrastructure, secure patient data management, and healthcare IT automation.', cta: 'Let us help you build a secure and compliant healthcare IT ecosystem.' },
  { key: 'real_estate', label: 'Real Estate', intro: 'In today\'s competitive real estate market, digital presence and lead generation are key differentiators.', services: 'We specialize in property marketing websites, CRM integration, lead capture automation, and virtual tour solutions.', cta: 'Ready to transform your real estate business with technology? Let\'s connect.' },
  { key: 'it_services', label: 'IT Services', intro: 'As a fellow technology company, we understand the challenges of staying ahead in the rapidly evolving IT landscape.', services: 'Our expertise spans cloud migration, cybersecurity, DevOps automation, and managed IT infrastructure services.', cta: 'Partner with us to elevate your IT capabilities and drive innovation.' },
  { key: 'education', label: 'Education', intro: 'Digital transformation in education requires thoughtful implementation that enhances the learning experience.', services: 'We offer LMS integration, campus network infrastructure, student data management, and e-learning platform development.', cta: 'Let\'s discuss how technology can enhance your educational institution.' },
  { key: 'manufacturing', label: 'Manufacturing', intro: 'Smart manufacturing and Industry 4.0 are reshaping the production landscape with unprecedented efficiency gains.', services: 'Our solutions include IoT-enabled monitoring, ERP implementation, supply chain automation, and predictive maintenance systems.', cta: 'Discover how we can help optimize your manufacturing operations.' },
  { key: 'retail', label: 'Retail & E-commerce', intro: 'The retail landscape demands seamless omnichannel experiences and data-driven decision making.', services: 'We provide e-commerce platform development, POS integration, inventory management systems, and customer analytics solutions.', cta: 'Transform your retail business with our comprehensive technology solutions.' },
  { key: 'finance', label: 'Finance & Banking', intro: 'Financial institutions require robust, secure, and compliant technology solutions to serve their customers effectively.', services: 'Our expertise includes secure payment systems, regulatory compliance tools, fraud detection, and digital banking solutions.', cta: 'Let us help you build secure and innovative financial technology solutions.' },
  { key: 'logistics', label: 'Logistics & Supply Chain', intro: 'Efficient logistics operations depend on real-time visibility and intelligent automation across the supply chain.', services: 'We deliver fleet management systems, warehouse automation, route optimization, and real-time tracking solutions.', cta: 'Optimize your supply chain with our cutting-edge logistics technology.' },
];

export const useIndustryContentTemplates = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['industry_content_templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('industry_content_templates' as any)
        .select('*')
        .order('industry_label');
      if (error) throw error;
      return (data || []) as unknown as IndustryContentTemplate[];
    },
  });

  const upsert = useMutation({
    mutationFn: async (template: Partial<IndustryContentTemplate> & { id?: string }) => {
      if (template.id) {
        const { error } = await (supabase.from('industry_content_templates' as any) as any)
          .update({
            industry_label: template.industry_label,
            intro_text: template.intro_text,
            services_text: template.services_text,
            cta_text: template.cta_text,
            is_active: template.is_active,
          })
          .eq('id', template.id);
        if (error) throw error;
      } else {
        const { data: userData } = await supabase.auth.getUser();
        if (!userData.user) throw new Error('Not authenticated');
        const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();
        if (!profile?.tenant_id) throw new Error('Tenant not found');

        const { error } = await (supabase.from('industry_content_templates' as any) as any)
          .insert({
            tenant_id: profile.tenant_id,
            industry_key: template.industry_key,
            industry_label: template.industry_label,
            intro_text: template.intro_text || '',
            services_text: template.services_text || '',
            cta_text: template.cta_text || '',
            is_active: template.is_active ?? true,
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['industry_content_templates'] });
      toast({ title: 'Industry template saved' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to save', description: err.message, variant: 'destructive' });
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase.from('industry_content_templates' as any) as any)
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['industry_content_templates'] });
      toast({ title: 'Industry template deleted' });
    },
  });

  const seedDefaults = useMutation({
    mutationFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();
      if (!profile?.tenant_id) throw new Error('Tenant not found');

      const inserts = DEFAULT_INDUSTRIES.map(ind => ({
        tenant_id: profile.tenant_id,
        industry_key: ind.key,
        industry_label: ind.label,
        intro_text: ind.intro,
        services_text: ind.services,
        cta_text: ind.cta,
        is_active: true,
      }));

      const { error } = await (supabase.from('industry_content_templates' as any) as any)
        .upsert(inserts, { onConflict: 'tenant_id,industry_key' });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['industry_content_templates'] });
      toast({ title: 'Default industry templates loaded' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to seed defaults', description: err.message, variant: 'destructive' });
    },
  });

  const getContentForIndustry = (industryKey: string) => {
    return templates.find(t => t.industry_key === industryKey && t.is_active);
  };

  return {
    templates,
    isLoading,
    upsert: upsert.mutate,
    remove: remove.mutate,
    seedDefaults: seedDefaults.mutate,
    isSeedingDefaults: seedDefaults.isPending,
    getContentForIndustry,
  };
};
