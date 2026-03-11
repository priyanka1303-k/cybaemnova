/**
 * Default module access permissions for each department role.
 * Used when provisioning new tenants or creating roles from templates.
 * 
 * Permission keys: can_view, can_create, can_edit, can_delete, can_approve, can_export, can_bulk_update, can_execute_ai
 */

export interface ModulePermissionDefaults {
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_approve: boolean;
  can_export: boolean;
  can_bulk_update: boolean;
  can_execute_ai: boolean;
}

const FULL_ACCESS: ModulePermissionDefaults = {
  can_view: true, can_create: true, can_edit: true, can_delete: true,
  can_approve: true, can_export: true, can_bulk_update: true, can_execute_ai: true,
};

const VIEW_ONLY: ModulePermissionDefaults = {
  can_view: true, can_create: false, can_edit: false, can_delete: false,
  can_approve: false, can_export: false, can_bulk_update: false, can_execute_ai: false,
};

const VIEW_CREATE_EDIT: ModulePermissionDefaults = {
  can_view: true, can_create: true, can_edit: true, can_delete: false,
  can_approve: false, can_export: true, can_bulk_update: false, can_execute_ai: false,
};

const VIEW_EXPORT: ModulePermissionDefaults = {
  can_view: true, can_create: false, can_edit: false, can_delete: false,
  can_approve: false, can_export: true, can_bulk_update: false, can_execute_ai: false,
};

const NO_ACCESS: ModulePermissionDefaults = {
  can_view: false, can_create: false, can_edit: false, can_delete: false,
  can_approve: false, can_export: false, can_bulk_update: false, can_execute_ai: false,
};

/**
 * Default module permissions per role_key.
 * Admins get FULL_ACCESS to everything — these are only for non-admin department roles.
 */
export const ROLE_DEFAULT_PERMISSIONS: Record<string, Record<string, ModulePermissionDefaults>> = {
  // ─── Project Manager ───────────────────────────────────────
  project_manager: {
    dashboard: VIEW_ONLY,
    leads: VIEW_ONLY,
    prospects: NO_ACCESS,
    closures: VIEW_ONLY,
    delivery: FULL_ACCESS,
    projects: FULL_ACCESS,
    tasks: FULL_ACCESS,
    calling_tracker: NO_ACCESS,
    performance: VIEW_EXPORT,
    targets: VIEW_ONLY,
    incentives: VIEW_ONLY,
    invoices: VIEW_ONLY,
    reports: VIEW_EXPORT,
    clients: VIEW_ONLY,
    support_tickets: VIEW_CREATE_EDIT,
    marketing: NO_ACCESS,
    settings: NO_ACCESS,
    integrations: NO_ACCESS,
    ai_insights: { ...VIEW_ONLY, can_execute_ai: true },
  },

  // ─── Technical Engineer ────────────────────────────────────
  technical_engineer: {
    dashboard: VIEW_ONLY,
    leads: NO_ACCESS,
    prospects: NO_ACCESS,
    closures: NO_ACCESS,
    delivery: VIEW_CREATE_EDIT,
    projects: VIEW_CREATE_EDIT,
    tasks: { ...FULL_ACCESS, can_approve: false },
    calling_tracker: NO_ACCESS,
    performance: VIEW_ONLY,
    targets: VIEW_ONLY,
    incentives: VIEW_ONLY,
    invoices: NO_ACCESS,
    reports: VIEW_ONLY,
    clients: VIEW_ONLY,
    support_tickets: VIEW_CREATE_EDIT,
    marketing: NO_ACCESS,
    settings: NO_ACCESS,
    integrations: NO_ACCESS,
    ai_insights: VIEW_ONLY,
  },

  // ─── Finance ───────────────────────────────────────────────
  finance: {
    dashboard: VIEW_ONLY,
    leads: NO_ACCESS,
    prospects: NO_ACCESS,
    closures: VIEW_EXPORT,
    delivery: VIEW_ONLY,
    projects: VIEW_ONLY,
    tasks: NO_ACCESS,
    calling_tracker: NO_ACCESS,
    performance: VIEW_EXPORT,
    targets: VIEW_EXPORT,
    incentives: FULL_ACCESS,
    invoices: FULL_ACCESS,
    reports: FULL_ACCESS,
    clients: VIEW_EXPORT,
    support_tickets: NO_ACCESS,
    marketing: NO_ACCESS,
    settings: NO_ACCESS,
    integrations: VIEW_ONLY,
    ai_insights: VIEW_ONLY,
  },

  // ─── Digital Marketing Executive ───────────────────────────
  digital_marketing: {
    dashboard: VIEW_ONLY,
    leads: VIEW_EXPORT,
    prospects: VIEW_CREATE_EDIT,
    closures: NO_ACCESS,
    delivery: NO_ACCESS,
    projects: NO_ACCESS,
    tasks: VIEW_CREATE_EDIT,
    calling_tracker: NO_ACCESS,
    performance: VIEW_ONLY,
    targets: VIEW_ONLY,
    incentives: VIEW_ONLY,
    invoices: NO_ACCESS,
    reports: VIEW_EXPORT,
    clients: VIEW_ONLY,
    support_tickets: NO_ACCESS,
    marketing: FULL_ACCESS,
    settings: NO_ACCESS,
    integrations: VIEW_ONLY,
    ai_insights: { ...VIEW_ONLY, can_execute_ai: true },
  },

  // ─── Support / ITSM Team ──────────────────────────────────
  support_itsm: {
    dashboard: VIEW_ONLY,
    leads: NO_ACCESS,
    prospects: NO_ACCESS,
    closures: NO_ACCESS,
    delivery: VIEW_ONLY,
    projects: VIEW_ONLY,
    tasks: VIEW_CREATE_EDIT,
    calling_tracker: NO_ACCESS,
    performance: VIEW_ONLY,
    targets: VIEW_ONLY,
    incentives: NO_ACCESS,
    invoices: NO_ACCESS,
    reports: VIEW_ONLY,
    clients: VIEW_CREATE_EDIT,
    support_tickets: FULL_ACCESS,
    marketing: NO_ACCESS,
    settings: NO_ACCESS,
    integrations: NO_ACCESS,
    ai_insights: VIEW_ONLY,
  },

  // ─── HR Executive ─────────────────────────────────────────
  hr_executive: {
    dashboard: VIEW_ONLY,
    leads: NO_ACCESS,
    prospects: NO_ACCESS,
    closures: NO_ACCESS,
    delivery: NO_ACCESS,
    projects: NO_ACCESS,
    tasks: VIEW_CREATE_EDIT,
    calling_tracker: NO_ACCESS,
    performance: NO_ACCESS,
    targets: NO_ACCESS,
    incentives: NO_ACCESS,
    invoices: NO_ACCESS,
    reports: VIEW_EXPORT,
    clients: NO_ACCESS,
    support_tickets: NO_ACCESS,
    marketing: NO_ACCESS,
    settings: NO_ACCESS,
    integrations: NO_ACCESS,
    ai_insights: VIEW_ONLY,
    hr: FULL_ACCESS,
  },

  // ─── Purchase Manager ─────────────────────────────────────
  purchase_manager: {
    dashboard: VIEW_ONLY,
    leads: NO_ACCESS,
    prospects: NO_ACCESS,
    closures: NO_ACCESS,
    delivery: NO_ACCESS,
    projects: NO_ACCESS,
    tasks: VIEW_CREATE_EDIT,
    calling_tracker: NO_ACCESS,
    performance: NO_ACCESS,
    targets: NO_ACCESS,
    incentives: NO_ACCESS,
    invoices: VIEW_EXPORT,
    reports: VIEW_EXPORT,
    clients: VIEW_ONLY,
    support_tickets: NO_ACCESS,
    marketing: NO_ACCESS,
    settings: NO_ACCESS,
    integrations: NO_ACCESS,
    ai_insights: VIEW_ONLY,
    purchase: FULL_ACCESS,
  },

  // ─── Purchase Executive ───────────────────────────────────
  purchase_executive: {
    dashboard: VIEW_ONLY,
    leads: NO_ACCESS,
    prospects: NO_ACCESS,
    closures: NO_ACCESS,
    delivery: NO_ACCESS,
    projects: NO_ACCESS,
    tasks: VIEW_CREATE_EDIT,
    calling_tracker: NO_ACCESS,
    performance: NO_ACCESS,
    targets: NO_ACCESS,
    incentives: NO_ACCESS,
    invoices: VIEW_ONLY,
    reports: VIEW_ONLY,
    clients: VIEW_ONLY,
    support_tickets: NO_ACCESS,
    marketing: NO_ACCESS,
    settings: NO_ACCESS,
    integrations: NO_ACCESS,
    ai_insights: VIEW_ONLY,
    purchase: VIEW_CREATE_EDIT,
  },
};

/**
 * Get the default permissions for a given role and module.
 * Returns NO_ACCESS if the role or module is not defined.
 */
export const getDefaultPermissions = (roleKey: string, moduleKey: string): ModulePermissionDefaults => {
  return ROLE_DEFAULT_PERMISSIONS[roleKey]?.[moduleKey] || NO_ACCESS;
};

/**
 * Get all module permissions for a role as an array suitable for DB insertion.
 */
export const getRoleModuleAccessEntries = (roleKey: string, tenantId: string) => {
  const rolePerms = ROLE_DEFAULT_PERMISSIONS[roleKey];
  if (!rolePerms) return [];

  return Object.entries(rolePerms).map(([moduleKey, perms]) => ({
    tenant_id: tenantId,
    role_key: roleKey,
    module_key: moduleKey,
    ...perms,
  }));
};
