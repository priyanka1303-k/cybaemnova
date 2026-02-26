import { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface DeliveryFilters {
  branchId: string;
  departmentId: string;
  projectId: string;
  sprintId: string;
  assigneeId: string;
  status: string;
  priority: string;
}

const EMPTY_FILTERS: DeliveryFilters = {
  branchId: '',
  departmentId: '',
  projectId: '',
  sprintId: '',
  assigneeId: '',
  status: '',
  priority: '',
};

export const useDeliveryFilters = () => {
  const { role, user } = useAuth();
  const [filters, setFilters] = useState<DeliveryFilters>(EMPTY_FILTERS);

  const isAdmin = ['admin', 'founder', 'tenant_admin', 'sales_manager', 'super_admin'].includes(role || '');
  const isBranchManager = role === 'branch_manager';
  const isDeliveryManager = role === 'delivery_manager';
  const isDeliveryUser = role === 'delivery';

  // Can this role see branch filter?
  const canFilterByBranch = isAdmin;
  // Can this role see department filter?
  const canFilterByDepartment = isAdmin || isBranchManager;
  // Can this role see assignee filter?
  const canFilterByAssignee = isAdmin || isBranchManager || isDeliveryManager;

  // Fetch branches
  const { data: branches = [] } = useQuery({
    queryKey: ['delivery_filter_branches'],
    queryFn: async () => {
      const { data, error } = await supabase.from('branches').select('id, name').eq('is_active', true).order('name');
      if (error) throw error;
      return data;
    },
    enabled: canFilterByBranch && !!user,
  });

  // Fetch departments
  const { data: departments = [] } = useQuery({
    queryKey: ['delivery_filter_departments', filters.branchId],
    queryFn: async () => {
      const { data, error } = await supabase.from('departments').select('id, department_name').eq('is_active', true).order('department_name');
      if (error) throw error;
      return data;
    },
    enabled: canFilterByDepartment && !!user,
  });

  // Fetch projects (RLS already filters by role)
  const { data: projects = [] } = useQuery({
    queryKey: ['delivery_filter_projects', filters.branchId, filters.departmentId],
    queryFn: async () => {
      let query = supabase.from('projects').select('id, project_name, branch_id, department_id').is('deleted_at', null).order('project_name');
      if (filters.branchId) query = query.eq('branch_id', filters.branchId);
      if (filters.departmentId) query = query.eq('department_id', filters.departmentId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Fetch sprints for selected project
  const { data: sprints = [] } = useQuery({
    queryKey: ['delivery_filter_sprints', filters.projectId],
    queryFn: async () => {
      let query = supabase.from('sprints').select('id, sprint_name, sprint_status').order('start_date', { ascending: false });
      if (filters.projectId) query = query.eq('project_id', filters.projectId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Fetch assignees (team members visible to role)
  const { data: assignees = [] } = useQuery({
    queryKey: ['delivery_filter_assignees', filters.branchId, filters.departmentId],
    queryFn: async () => {
      let query = supabase.from('profiles').select('id, full_name, branch_id, department_id').eq('is_active', true).order('full_name');
      if (isBranchManager) {
        // Only users in same branch
        const { data: myProfile } = await supabase.from('profiles').select('branch_id').eq('id', user!.id).single();
        if (myProfile?.branch_id) query = query.eq('branch_id', myProfile.branch_id);
      }
      if (isDeliveryManager) {
        const { data: myProfile } = await supabase.from('profiles').select('department_id').eq('id', user!.id).single();
        if (myProfile?.department_id) query = query.eq('department_id', myProfile.department_id);
      }
      if (filters.branchId) query = query.eq('branch_id', filters.branchId);
      if (filters.departmentId) query = query.eq('department_id', filters.departmentId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: canFilterByAssignee && !!user,
  });

  const updateFilter = useCallback((key: keyof DeliveryFilters, value: string) => {
    setFilters(prev => {
      const next = { ...prev, [key]: value };
      // Cascade clear dependent filters
      if (key === 'branchId') {
        next.departmentId = '';
        next.projectId = '';
        next.sprintId = '';
        next.assigneeId = '';
      }
      if (key === 'departmentId') {
        next.projectId = '';
        next.sprintId = '';
      }
      if (key === 'projectId') {
        next.sprintId = '';
      }
      return next;
    });
  }, []);

  const clearFilters = useCallback(() => setFilters(EMPTY_FILTERS), []);

  const activeFilterCount = useMemo(() => 
    Object.values(filters).filter(Boolean).length
  , [filters]);

  return {
    filters,
    updateFilter,
    clearFilters,
    activeFilterCount,
    // Options
    branches,
    departments,
    projects,
    sprints,
    assignees,
    // Permissions
    canFilterByBranch,
    canFilterByDepartment,
    canFilterByAssignee,
    isAdmin,
    isBranchManager,
    isDeliveryManager,
    isDeliveryUser,
  };
};
