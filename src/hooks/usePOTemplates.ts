import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface POTemplate {
  id: string;
  tenant_id: string;
  name: string;
  template_type: string;
  description: string | null;
  structure: Record<string, any>;
  html_content: string | null;
  is_default: boolean;
  is_active: boolean;
}

const DEFAULT_TEMPLATES: Omit<POTemplate, 'id' | 'tenant_id'>[] = [
  {
    name: 'Standard PO',
    template_type: 'standard',
    description: 'Regular product purchase with vendor details, items table, and totals.',
    structure: { sections: ['vendor', 'po_details', 'items', 'totals', 'terms'] },
    html_content: null,
    is_default: true,
    is_active: true,
  },
  {
    name: 'Detailed PO',
    template_type: 'detailed',
    description: 'Complex orders with extended descriptions, tax breakdown, delivery instructions, and payment terms.',
    structure: { sections: ['vendor', 'po_details', 'items_detailed', 'tax_breakdown', 'delivery_instructions', 'totals', 'terms'] },
    html_content: null,
    is_default: false,
    is_active: true,
  },
  {
    name: 'Service PO',
    template_type: 'service',
    description: 'For services like IT support, consulting with service description, duration, and SLA reference.',
    structure: { sections: ['vendor', 'po_details', 'service_details', 'totals', 'terms'] },
    html_content: null,
    is_default: false,
    is_active: true,
  },
  {
    name: 'AMC PO',
    template_type: 'amc',
    description: 'Annual Maintenance Contracts with contract duration, covered services, visit schedule, and support terms.',
    structure: { sections: ['vendor', 'po_details', 'amc_details', 'totals', 'terms'] },
    html_content: null,
    is_default: false,
    is_active: true,
  },
  {
    name: 'Blank / Free Form',
    template_type: 'blank',
    description: 'Full flexibility with rich text editor. Add custom text, tables, headings, and more.',
    structure: { sections: ['vendor', 'po_details', 'custom_content'] },
    html_content: null,
    is_default: false,
    is_active: true,
  },
];

export const usePOTemplates = () => {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ['po_templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('po_templates')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data || []) as unknown as POTemplate[];
    },
    enabled: !!user,
  });

  // Use default templates if no DB templates exist
  const templates: POTemplate[] = query.data && query.data.length > 0
    ? query.data
    : DEFAULT_TEMPLATES.map((t, i) => ({ ...t, id: `default-${i}`, tenant_id: '' })) as POTemplate[];

  return { ...query, templates };
};

export const TEMPLATE_TYPE_LABELS: Record<string, string> = {
  standard: 'Standard PO',
  detailed: 'Detailed PO',
  service: 'Service PO',
  amc: 'AMC PO',
  blank: 'Blank / Free Form',
};

export const TEMPLATE_TYPE_ICONS: Record<string, string> = {
  standard: '📄',
  detailed: '📋',
  service: '🔧',
  amc: '🛡️',
  blank: '✏️',
};
