import { supabase } from '@/integrations/supabase/client';

export interface DependencyResult {
  entity_type: string;
  entity_count: number;
  sample_ids: string[];
}

export interface DependencyCheckResult {
  hasDependencies: boolean;
  dependencies: DependencyResult[];
  totalCount: number;
  message: string;
}

const ENTITY_LABELS: Record<string, string> = {
  leads: 'Active Leads',
  closures: 'Open Deals',
  active_sla: 'Active Projects (SLA)',
  assignment_rules: 'Delivery Assignment Rules',
  commission_rules: 'Commission Rules',
};

export const useSettingsDependencies = () => {
  const checkServiceDependencies = async (serviceId: string): Promise<DependencyCheckResult> => {
    const { data, error } = await supabase
      .rpc('check_service_dependencies', { p_service_id: serviceId });

    if (error) {
      console.error('Error checking service dependencies:', error);
      return {
        hasDependencies: false,
        dependencies: [],
        totalCount: 0,
        message: 'Unable to check dependencies',
      };
    }

    const dependencies = (data || []) as DependencyResult[];
    const totalCount = dependencies.reduce((sum, d) => sum + d.entity_count, 0);
    
    if (dependencies.length === 0) {
      return {
        hasDependencies: false,
        dependencies: [],
        totalCount: 0,
        message: '',
      };
    }

    const parts = dependencies.map(d => 
      `${d.entity_count} ${ENTITY_LABELS[d.entity_type] || d.entity_type}`
    );
    
    const message = `This service is used in ${parts.join(', ')}. Disabling or deleting it may affect these records.`;

    return {
      hasDependencies: true,
      dependencies,
      totalCount,
      message,
    };
  };

  const checkIndustryDependencies = async (industryId: string): Promise<DependencyCheckResult> => {
    const { data, error } = await supabase
      .rpc('check_industry_dependencies', { p_industry_id: industryId });

    if (error) {
      console.error('Error checking industry dependencies:', error);
      return {
        hasDependencies: false,
        dependencies: [],
        totalCount: 0,
        message: 'Unable to check dependencies',
      };
    }

    const dependencies = (data || []) as DependencyResult[];
    const totalCount = dependencies.reduce((sum, d) => sum + d.entity_count, 0);
    
    if (dependencies.length === 0) {
      return {
        hasDependencies: false,
        dependencies: [],
        totalCount: 0,
        message: '',
      };
    }

    const parts = dependencies.map(d => 
      `${d.entity_count} ${ENTITY_LABELS[d.entity_type] || d.entity_type}`
    );
    
    const message = `This category is used in ${parts.join(', ')}. Disabling or deleting it may affect these records.`;

    return {
      hasDependencies: true,
      dependencies,
      totalCount,
      message,
    };
  };

  return {
    checkServiceDependencies,
    checkIndustryDependencies,
  };
};
