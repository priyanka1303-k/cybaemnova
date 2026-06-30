export type AppRole = 'admin' | 'sales_executive' | 'sales_manager' | 'delivery' | 'delivery_manager' | 'branch_manager' | 'client' | 'super_admin' | 'founder' | 'accounts' | 'lead_partner' | 'tenant_admin' | 'lead_generator' | 'project_manager' | 'technical_engineer' | 'finance' | 'digital_marketing' | 'support_itsm' | 'hr_executive' | 'purchase_manager' | 'purchase_executive' | 'finance_manager' | 'accounts_executive' | 'operations_manager' | 'operations_executive' | 'marketing_manager' | 'legal' | 'it_manager' | 'support_engineer' | 'field_engineer' | 'itsm_team_lead' | 'itsm_system_admin' | 'data_uploader' | 'reviewer_360' | 'auditor';

/** Roles with full administrative access (tenant-wide super-user equivalents) */
export const FULL_ACCESS_ROLES: readonly string[] = ['admin', 'tenant_admin', 'founder', 'super_admin'];

/** Roles with manager-level access (tenant-scoped global view) */
export const MANAGER_ROLES: readonly string[] = [
  ...FULL_ACCESS_ROLES,
  'branch_manager',
  'sales_manager',
  'delivery_manager',
  'project_manager',
  'marketing_manager',
  'purchase_manager',
  'finance_manager',
  'operations_manager',
  'it_manager',
  'itsm_team_lead',
  'itsm_system_admin',
];

/** Roles with full administrative access within the ITSM module (tenant-scoped) */
export const ITSM_ADMIN_ROLES: readonly string[] = [
  ...FULL_ACCESS_ROLES,
  'itsm_system_admin',
];

/** Roles that lead an ITSM team (manage engineers, assignments, SLAs) */
export const ITSM_LEAD_ROLES: readonly string[] = [
  ...ITSM_ADMIN_ROLES,
  'it_manager',
  'itsm_team_lead',
  'operations_manager',
];

/** All ITSM-related roles (used for module access / sidebar visibility) */
export const ITSM_ROLES: readonly string[] = [
  ...ITSM_LEAD_ROLES,
  'support_engineer',
  'support_itsm',
  'field_engineer',
  'technical_engineer',
];

/** Helper: Check if a role has ITSM admin (full module) access */
export const isItsmAdminRole = (role: AppRole | string | null): boolean =>
  !!role && ITSM_ADMIN_ROLES.includes(role);

/** Helper: Check if a role is an ITSM team lead / manager */
export const isItsmLeadRole = (role: AppRole | string | null): boolean =>
  !!role && ITSM_LEAD_ROLES.includes(role);

/** Helper: Check if a role belongs to the ITSM department */
export const isItsmRole = (role: AppRole | string | null): boolean =>
  !!role && ITSM_ROLES.includes(role);

/** Roles that can view financial data (amounts, payments, revenue) */
export const FINANCE_ROLES: readonly string[] = [
  'admin', 'tenant_admin', 'founder', 'super_admin',
  'accounts', 'finance', 'finance_manager', 'accounts_executive',
];

/** Helper: Check if a role belongs to the HR department */
export const isHRRole = (role: AppRole | string | null): boolean =>
  !!role && (role === 'hr_executive' || role === 'hr_manager' || FULL_ACCESS_ROLES.includes(role));

/** Helper: Check if a role has full admin access */
export const isAdminRole = (role: AppRole | string | null): boolean =>
  !!role && FULL_ACCESS_ROLES.includes(role);

/** Helper: Check if a role has manager-level access */
export const isManagerRole = (role: AppRole | string | null): boolean =>
  !!role && MANAGER_ROLES.includes(role);

/** Helper: Check if a role can view financial data (amounts, payments, revenue) */
export const isFinanceRole = (role: AppRole | string | null): boolean =>
  !!role && FINANCE_ROLES.includes(role);

/** Helper: Check if a role belongs to the delivery/engineering department */
export const isDeliveryDeptRole = (role: AppRole | string | null): boolean =>
  role === 'delivery' || role === 'delivery_manager' || role === 'project_manager' || role === 'technical_engineer';

/** Helper: Check if a role belongs to the support/ITSM department */
export const isSupportRole = (role: AppRole | string | null): boolean =>
  role === 'support_itsm';

/** Helper: Check if a role belongs to the Purchase department */
export const isPurchaseRole = (role: AppRole | string | null): boolean =>
  role === 'purchase_manager' || role === 'purchase_executive' || (!!role && FULL_ACCESS_ROLES.includes(role));

export type LeadSource = 'google_ads' | 'meta' | 'telecalling' | 'whatsapp' | 'referral' | 'calling';

export type ClientCategory = 'local_service' | 'clinic' | 'real_estate' | 'restaurant' | 'coaching' | 'manufacturer';

export type CallStatus = 'new' | 'not_connected' | 'contacted' | 'interested' | 'not_interested' | 'qualified' | 'follow_up' | 'proposal_sent' | 'negotiation' | 'won' | 'lost' | 'customer_not_responding' | 'requirement_discussion' | 'proposal_required' | 'converted_to_deal';

export type PaymentStatus = 'pending' | 'partial' | 'paid';

export type PaymentMode = 'upi' | 'bank' | 'cash';

export type SlaStatus = 'pending' | 'on_time' | 'delayed';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
}

export interface Lead {
  id: string;
  lead_number: number;
  created_at: string;
  assigned_to: string;
  lead_source: LeadSource;
  client_category: ClientCategory;
  business_name: string;
  contact_person: string;
  mobile: string;
  city: string;
  call_status: CallStatus;
  next_followup_date: string | null;
  remarks: string | null;
  updated_at: string;
  profiles?: Profile;
}

export interface Closure {
  id: string;
  deal_number: number;
  created_at: string;
  assigned_to: string;
  lead_id: string | null;
  client_category: ClientCategory;
  business_name: string;
  mobile: string;
  amount: number;
  payment_status: PaymentStatus;
  payment_mode: PaymentMode | null;
  wrong_commitment: boolean;
  remarks: string | null;
  updated_at: string;
  profiles?: Profile;
}

export interface DeliverySla {
  id: string;
  closure_id: string;
  payment_received: boolean;
  details_received: boolean;
  start_time: string | null;
  deadline: string | null;
  website_live_time: string | null;
  sla_status: SlaStatus;
  created_at: string;
  updated_at: string;
  closures?: Closure;
}

export interface Incentive {
  id: string;
  assigned_to: string;
  month: string;
  deals_closed: number;
  incentive_amount: number;
  created_at: string;
  updated_at: string;
  profiles?: Profile;
}

export interface PerformanceData {
  salesExecutiveId: string;
  salesExecutiveName: string;
  dealsToday: number;
  revenueToday: number;
  targetMet: boolean;
  monthlyDeals: number;
  monthlyRevenue: number;
  monthlyIncentive: number;
}

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  google_ads: 'Google Ads',
  meta: 'Meta',
  telecalling: 'Telecalling',
  whatsapp: 'WhatsApp',
  referral: 'Referral',
  calling: 'Calling Tracker',
};

export const CLIENT_CATEGORY_LABELS: Record<ClientCategory, string> = {
  local_service: 'Local Service',
  clinic: 'Clinic',
  real_estate: 'Real Estate',
  restaurant: 'Restaurant',
  coaching: 'Coaching',
  manufacturer: 'Manufacturer',
};

export const CALL_STATUS_LABELS: Record<CallStatus, string> = {
  new: 'New Prospect',
  not_connected: 'Not Connected',
  contacted: 'Contacted',
  interested: 'Interested',
  not_interested: 'Not Interested',
  qualified: 'Qualified',
  follow_up: 'Follow-up',
  proposal_sent: 'Proposal Sent',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
  customer_not_responding: 'Customer Not Responding',
  requirement_discussion: 'Requirement Discussion',
  proposal_required: 'Proposal Required',
  converted_to_deal: 'Converted to Deal',
};

/** Alias – use this name in new code */
export const LEAD_STATUS_LABELS = CALL_STATUS_LABELS;

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pending',
  partial: 'Partial Payment',
  paid: 'Paid',
};

export const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
  upi: 'UPI',
  bank: 'Bank Transfer',
  cash: 'Cash',
};

export const SLA_STATUS_LABELS: Record<SlaStatus, string> = {
  pending: 'Pending',
  on_time: 'On Time',
  delayed: 'Delayed',
};

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: 'Admin / Manager',
  sales_executive: 'Sales Executive',
  sales_manager: 'Sales Manager',
  delivery: 'Delivery Team',
  delivery_manager: 'Delivery Manager',
  branch_manager: 'Branch Manager',
  client: 'Client',
  super_admin: 'Super Admin',
  founder: 'Founder',
  accounts: 'Accounts',
  lead_partner: 'Lead Partner',
  tenant_admin: 'Tenant Admin',
  lead_generator: 'Lead Generator',
  project_manager: 'Project Manager',
  technical_engineer: 'Technical Engineer',
  finance: 'Finance',
  digital_marketing: 'Digital Marketing',
  support_itsm: 'Support / ITSM',
  hr_executive: 'HR Executive',
  purchase_manager: 'Purchase Manager',
  purchase_executive: 'Purchase Executive',
  finance_manager: 'Finance Manager',
  accounts_executive: 'Accounts Executive',
  operations_manager: 'Operations Manager',
  operations_executive: 'Operations Executive',
  marketing_manager: 'Marketing Manager',
  legal: 'Legal',
  it_manager: 'IT Manager',
  support_engineer: 'Support Engineer',
  field_engineer: 'Field Engineer',
  itsm_team_lead: 'ITSM Team Lead',
  itsm_system_admin: 'ITSM System Admin',
  data_uploader: 'Data Uploader (Contacts)',
  reviewer_360: 'Reviewer (360° Feedback)',
  auditor: 'Auditor / Compliance',
};

/** Roles visible to tenants — excludes platform-level super_admin */
export const TENANT_ROLE_LABELS: Partial<Record<AppRole, string>> = {
  admin: 'Admin / Manager',
  sales_executive: 'Sales Executive',
  sales_manager: 'Sales Manager',
  delivery: 'Delivery Team',
  delivery_manager: 'Delivery Manager',
  branch_manager: 'Branch Manager',
  client: 'Client',
  founder: 'Founder',
  accounts: 'Accounts',
  lead_partner: 'Lead Partner',
  tenant_admin: 'Tenant Admin',
  lead_generator: 'Lead Generator',
  project_manager: 'Project Manager',
  technical_engineer: 'Technical Engineer',
  finance: 'Finance',
  digital_marketing: 'Digital Marketing',
  support_itsm: 'Support / ITSM',
  hr_executive: 'HR Executive',
  purchase_manager: 'Purchase Manager',
  purchase_executive: 'Purchase Executive',
  finance_manager: 'Finance Manager',
  accounts_executive: 'Accounts Executive',
  operations_manager: 'Operations Manager',
  operations_executive: 'Operations Executive',
  marketing_manager: 'Marketing Manager',
  legal: 'Legal',
  it_manager: 'IT Manager',
  support_engineer: 'Support Engineer',
  field_engineer: 'Field Engineer',
  itsm_team_lead: 'ITSM Team Lead',
  itsm_system_admin: 'ITSM System Admin',
};

// Per-deal incentive removed — incentives are now target-based via the enterprise engine
export const DAILY_TARGET = 4;

export const LEAD_PRIORITY_LABELS: Record<string, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const CURRENCY_OPTIONS = [
  { value: 'INR', label: '₹ INR', symbol: '₹' },
  { value: 'USD', label: '$ USD', symbol: '$' },
  { value: 'AED', label: 'AED', symbol: 'AED' },
  { value: 'EUR', label: '€ EUR', symbol: '€' },
  { value: 'GBP', label: '£ GBP', symbol: '£' },
] as const;
