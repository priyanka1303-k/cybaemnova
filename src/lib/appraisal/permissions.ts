/**
 * Self-Appraisal Module — Access Levels & Permission Matrix
 * Implements the 10-role permission spec for the Cybaem Tech Nova
 * Performance Appraisal system.
 */
import { useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';

// ---------------------------------------------------------------------------
// Role taxonomy
// ---------------------------------------------------------------------------

export type AppraisalRole =
  | 'super_admin'
  | 'company_admin'
  | 'hr_admin'
  | 'dept_head'
  | 'manager'
  | 'team_lead'
  | 'employee'
  | 'ceo'
  | 'reviewer_360'
  | 'auditor';

/** Map raw app_role strings to appraisal-specific roles. A user can hold many. */
const APPRAISAL_ROLE_MAP: Record<string, AppraisalRole[]> = {
  super_admin: ['super_admin', 'company_admin', 'hr_admin', 'employee'],
  admin: ['company_admin', 'hr_admin', 'employee'],
  tenant_admin: ['company_admin', 'hr_admin', 'employee'],
  founder: ['company_admin', 'ceo', 'employee'],
  hr_executive: ['hr_admin', 'employee'],
  hr_manager: ['hr_admin', 'employee'],
  sales_manager: ['manager', 'employee'],
  delivery_manager: ['manager', 'employee'],
  marketing_manager: ['manager', 'employee'],
  finance_manager: ['manager', 'employee'],
  purchase_manager: ['manager', 'employee'],
  operations_manager: ['manager', 'employee'],
  it_manager: ['dept_head', 'manager', 'employee'],
  branch_manager: ['dept_head', 'manager', 'employee'],
  itsm_team_lead: ['team_lead', 'employee'],
  project_manager: ['team_lead', 'employee'],
  reviewer_360: ['reviewer_360'],
  auditor: ['auditor'],
};

export const resolveAppraisalRoles = (rawRoles: string[]): AppraisalRole[] => {
  const set = new Set<AppraisalRole>();
  // Default: every authenticated tenant member can act as 'employee'
  set.add('employee');
  rawRoles.forEach((r) => {
    (APPRAISAL_ROLE_MAP[r] || []).forEach((m) => set.add(m));
  });
  return Array.from(set);
};

// ---------------------------------------------------------------------------
// Permission matrix (mirrors the spec)
// ---------------------------------------------------------------------------

export type AppraisalAction =
  | 'create_cycle'
  | 'create_template'
  | 'configure_workflow'
  | 'assign_employees'
  | 'lock_cycle'
  | 'fill_self'
  | 'manager_review'
  | 'department_review'
  | 'hr_review'
  | 'ceo_approve'
  | 'recommend_promotion'
  | 'recommend_increment'
  | 'assign_pip'
  | 'schedule_training'
  | 'view_team_analytics'
  | 'view_dept_analytics'
  | 'view_org_analytics'
  | 'view_succession'
  | 'export_reports'
  | 'audit_logs'
  | 'override_ratings'
  | 'configure_system'
  | 'manage_permissions'
  | 'configure_ai'
  | 'provide_360_feedback'
  | 'acknowledge_final';

type Matrix = Record<AppraisalAction, AppraisalRole[]>;

export const APPRAISAL_PERMISSION_MATRIX: Matrix = {
  create_cycle:        ['super_admin', 'company_admin', 'hr_admin'],
  create_template:     ['super_admin', 'company_admin', 'hr_admin'],
  configure_workflow:  ['super_admin', 'company_admin', 'hr_admin'],
  assign_employees:    ['super_admin', 'company_admin', 'hr_admin'],
  lock_cycle:          ['super_admin', 'company_admin', 'hr_admin'],
  fill_self:           ['employee'],
  manager_review:      ['manager', 'team_lead'],
  department_review:   ['dept_head'],
  hr_review:           ['hr_admin'],
  ceo_approve:         ['ceo'],
  recommend_promotion: ['super_admin', 'company_admin', 'hr_admin', 'dept_head', 'manager', 'ceo'],
  recommend_increment: ['super_admin', 'company_admin', 'hr_admin', 'dept_head', 'manager', 'ceo'],
  assign_pip:          ['hr_admin', 'super_admin', 'company_admin'],
  schedule_training:   ['hr_admin', 'dept_head'],
  view_team_analytics: ['manager', 'team_lead', 'dept_head', 'hr_admin', 'company_admin', 'super_admin', 'ceo'],
  view_dept_analytics: ['dept_head', 'hr_admin', 'company_admin', 'super_admin', 'ceo'],
  view_org_analytics:  ['hr_admin', 'company_admin', 'super_admin', 'ceo', 'auditor'],
  view_succession:     ['hr_admin', 'company_admin', 'super_admin', 'ceo'],
  export_reports:      ['hr_admin', 'company_admin', 'super_admin', 'ceo', 'dept_head', 'auditor'],
  audit_logs:          ['super_admin', 'company_admin', 'hr_admin', 'auditor'],
  override_ratings:    ['super_admin'],
  configure_system:    ['super_admin'],
  manage_permissions:  ['super_admin'],
  configure_ai:        ['super_admin', 'company_admin'],
  provide_360_feedback:['reviewer_360', 'manager', 'team_lead', 'dept_head', 'employee'],
  acknowledge_final:   ['employee'],
};

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export interface AppraisalAccess {
  appraisalRoles: AppraisalRole[];
  hasRole: (r: AppraisalRole | AppraisalRole[]) => boolean;
  can: (action: AppraisalAction) => boolean;
  /** Read-only auditor — UI should disable all edit affordances. */
  isReadOnly: boolean;
  /** True if user can see the HR-style cycle management workspace. */
  canManageCycles: boolean;
  /** True if user is restricted to 360° feedback only. */
  isReviewerOnly: boolean;
}

export const useAppraisalAccess = (): AppraisalAccess => {
  const { roles } = useAuth();
  return useMemo(() => {
    const appraisalRoles = resolveAppraisalRoles(roles as string[]);
    const roleSet = new Set(appraisalRoles);
    const hasRole = (r: AppraisalRole | AppraisalRole[]) =>
      Array.isArray(r) ? r.some((x) => roleSet.has(x)) : roleSet.has(r);
    const can = (action: AppraisalAction) =>
      APPRAISAL_PERMISSION_MATRIX[action].some((r) => roleSet.has(r));
    const isReviewerOnly =
      roleSet.has('reviewer_360') && appraisalRoles.length <= 2; // reviewer + employee default
    const isReadOnly = roleSet.has('auditor') && !hasRole(['super_admin', 'company_admin', 'hr_admin']);
    return {
      appraisalRoles,
      hasRole,
      can,
      isReadOnly,
      isReviewerOnly,
      canManageCycles: can('create_cycle'),
    };
  }, [roles]);
};

// ---------------------------------------------------------------------------
// Route → action mapping for ProtectedRoute / Sidebar gating
// ---------------------------------------------------------------------------

export const APPRAISAL_ROUTE_ACTIONS: Record<string, AppraisalAction> = {
  '/hr/appraisals': 'create_cycle',
  '/hr/appraisals/analytics': 'view_org_analytics',
  '/hr/succession': 'view_succession',
  '/my-appraisals': 'fill_self',
  '/team-appraisals': 'view_team_analytics',
};
