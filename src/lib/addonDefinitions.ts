// Add-on definitions - single source of truth for all plan/addon config

export interface AddonFeature {
  label: string;
  included: boolean;
}

export interface AddonDefinition {
  key: string;
  name: string;
  description: string;
  pricePerUser: number;
  features: AddonFeature[];
  /** Module keys that this addon unlocks */
  moduleKeys: string[];
  /** Sidebar nav group labels this addon gates */
  sidebarGroups: string[];
  trialIncluded: boolean;
  icon?: string;
  category: 'department' | 'intelligence' | 'integration' | 'security';
}

export const YEARLY_DISCOUNT_PERCENT = 5;

export const CORE_PLAN = {
  key: 'core',
  name: 'Core CRM',
  pricePerUser: 1999,
  description: 'Essential CRM with multi-tenant isolation, calling tracker, leads, deals, and quotations.',
  /** Sidebar groups always visible with the core plan */
  sidebarGroups: ['My Tasks', 'Administration'],
  features: [
    { label: 'Multi-tenant SaaS (company-wise isolation)', included: true },
    { label: 'User & role management', included: true },
    { label: 'Calling tracker → Lead → Deal pipeline', included: true },
    { label: 'Assigned lead & deal access only', included: true },
    { label: 'Delivery assignment before payment', included: true },
    { label: 'Client data continuity', included: true },
    { label: 'Search, filter, sort (module level)', included: true },
    { label: 'Internal real-time chat (basic)', included: true },
    { label: 'Task & basic SLA tracking', included: true },
    { label: 'Organization profile & logo', included: true },
    { label: 'Quotation creation', included: true },
    { label: 'Quotation PDF download', included: true },
    { label: 'Invoice status tracking (external)', included: true },
  ],
  trialIncluded: true,
};

export const ADDON_DEFINITIONS: AddonDefinition[] = [
  {
    key: 'sales',
    name: 'Sales',
    description: 'Full sales pipeline with leads, deals, quotations, proposals, forecasting, and performance tracking.',
    pricePerUser: 699,
    trialIncluded: true,
    category: 'department',
    sidebarGroups: ['Sales'],
    moduleKeys: ['calling_tracker', 'leads', 'deals', 'clients', 'targets', 'quotations', 'incentives'],
    features: [
      { label: 'Calling tracker & lead capture', included: true },
      { label: 'Deal pipeline & closures', included: true },
      { label: 'Quotation & proposal builder', included: true },
      { label: 'Sales forecasting', included: true },
      { label: 'Leaderboard & incentives', included: true },
      { label: 'Drip sequences', included: true },
    ],
  },
  {
    key: 'marketing',
    name: 'Marketing',
    description: 'Campaign management, lead scoring, nurturing, and marketing analytics.',
    pricePerUser: 599,
    trialIncluded: true,
    category: 'department',
    sidebarGroups: ['Marketing'],
    moduleKeys: ['marketing'],
    features: [
      { label: 'Campaign management', included: true },
      { label: 'Marketing leads', included: true },
      { label: 'Lead scoring engine', included: true },
      { label: 'Lead nurturing workflows', included: true },
      { label: 'Campaign analytics', included: true },
    ],
  },
  {
    key: 'delivery',
    name: 'Delivery',
    description: 'Project management, task tracking, delivery SLA, and resource utilization.',
    pricePerUser: 599,
    trialIncluded: true,
    category: 'department',
    sidebarGroups: ['Delivery'],
    moduleKeys: ['delivery'],
    features: [
      { label: 'Project management', included: true },
      { label: 'Task & sprint tracking', included: true },
      { label: 'Delivery SLA enforcement', included: true },
      { label: 'Resource utilization reports', included: true },
      { label: 'Document management', included: true },
    ],
  },
  {
    key: 'purchase',
    name: 'Purchase',
    description: 'Purchase requests, orders, vendor management, and procurement workflows.',
    pricePerUser: 399,
    trialIncluded: false,
    category: 'department',
    sidebarGroups: ['Purchase'],
    moduleKeys: ['purchase'],
    features: [
      { label: 'Purchase requests', included: true },
      { label: 'Purchase orders', included: true },
      { label: 'Vendor management', included: true },
      { label: 'Procurement workflows', included: true },
    ],
  },
  {
    key: 'it_assets',
    name: 'IT & Assets',
    description: 'Asset inventory, AMC contracts, device monitoring, and IT operations.',
    pricePerUser: 499,
    trialIncluded: false,
    category: 'department',
    sidebarGroups: ['IT & Assets'],
    moduleKeys: ['it_dashboard', 'assets', 'amc', 'it_operations'],
    features: [
      { label: 'Asset inventory & QR tracking', included: true },
      { label: 'AMC contract management', included: true },
      { label: 'Device monitoring & alerts', included: true },
      { label: 'IT operations dashboard', included: true },
    ],
  },
  {
    key: 'hr_people',
    name: 'HR & People',
    description: 'Recruitment, onboarding, employee management, and HR workflows.',
    pricePerUser: 499,
    trialIncluded: false,
    category: 'department',
    sidebarGroups: ['HR & People'],
    moduleKeys: ['hr'],
    features: [
      { label: 'Job openings & candidates', included: true },
      { label: 'Interview scheduling', included: true },
      { label: 'Offer management', included: true },
      { label: 'Employee onboarding', included: true },
      { label: 'HR pipeline & activities', included: true },
    ],
  },
  {
    key: 'time_tracker',
    name: 'Time Tracker',
    description: 'Personal and master time tracking across all departments.',
    pricePerUser: 199,
    trialIncluded: true,
    category: 'department',
    sidebarGroups: ['Time Tracker'],
    moduleKeys: ['time_tracking'],
    features: [
      { label: 'Personal time tracker', included: true },
      { label: 'Master time tracker', included: true },
      { label: 'Department-wise tracking', included: true },
    ],
  },
  {
    key: 'intelligence',
    name: 'Intelligence (AI)',
    description: 'AI prospecting, research, sales intelligence, and advanced analytics.',
    pricePerUser: 999,
    trialIncluded: true,
    category: 'intelligence',
    sidebarGroups: ['Intelligence'],
    moduleKeys: ['ai_insights', 'ai_prospecting', 'ai_pricing', 'ai_proposals', 'board_dashboard'],
    features: [
      { label: 'AI prospect discovery', included: true },
      { label: 'Buying intent signals', included: true },
      { label: 'AI research summaries', included: true },
      { label: 'AI pricing recommendations', included: true },
      { label: 'Investor view & analytics', included: true },
    ],
  },
  {
    key: 'automation_workflows',
    name: 'Automation & Workflows',
    description: 'SLA breach alerts, quotation approval SLA, revenue leakage detection, and escalation workflows.',
    pricePerUser: 699,
    trialIncluded: true,
    category: 'integration',
    sidebarGroups: [],
    moduleKeys: ['automations', 'sla_engine'],
    features: [
      { label: 'Automation engine', included: true },
      { label: 'SLA breach alerts', included: true },
      { label: 'Quotation approval SLA', included: true },
      { label: 'Revenue leakage alerts', included: true },
      { label: 'Escalation workflows', included: true },
    ],
  },
  {
    key: 'communication_suite',
    name: 'Communication Suite',
    description: 'Advanced entity-based chat, WhatsApp integration, auto follow-ups, click-to-call.',
    pricePerUser: 399,
    trialIncluded: false,
    category: 'integration',
    sidebarGroups: [],
    moduleKeys: ['whatsapp', 'advanced_chat', 'telephony'],
    features: [
      { label: 'Advanced chat (entity-based)', included: true },
      { label: 'WhatsApp integration', included: true },
      { label: 'Auto WhatsApp follow-ups', included: true },
      { label: 'Click-to-call', included: true },
    ],
  },
  {
    key: 'support_itil',
    name: 'Support & ITIL',
    description: 'Unified support with ITIL severity, escalation, RCA, CSAT/NPS, and renewal blocks.',
    pricePerUser: 799,
    trialIncluded: false,
    category: 'integration',
    sidebarGroups: [],
    moduleKeys: ['support', 'itil'],
    features: [
      { label: 'Unified support + task + SLA', included: true },
      { label: 'ITIL severity & escalation', included: true },
      { label: 'Root cause analysis (RCA)', included: true },
      { label: 'CSAT / NPS triggers', included: true },
    ],
  },
  {
    key: 'security_enterprise',
    name: 'Security & Enterprise',
    description: 'Backup & restore, cloud backup, data anonymization, and audit logs.',
    pricePerUser: 499,
    trialIncluded: false,
    category: 'security',
    sidebarGroups: [],
    moduleKeys: ['backup', 'audit_logs', 'data_management'],
    features: [
      { label: 'Backup & restore', included: true },
      { label: 'Cloud backup (S3 / Azure Blob)', included: true },
      { label: 'Data anonymization', included: true },
      { label: 'Audit logs', included: true },
    ],
  },
  {
    key: 'integrations_pack',
    name: 'Integrations Pack',
    description: 'Email, accounting sync, payment gateways, Google Ads, Meta lead forms, LinkedIn.',
    pricePerUser: 399,
    trialIncluded: false,
    category: 'integration',
    sidebarGroups: [],
    moduleKeys: ['integrations', 'email_integration', 'payment_gateway'],
    features: [
      { label: 'Email (SMTP, Gmail, Outlook)', included: true },
      { label: 'Zoho Books / QuickBooks / Tally sync', included: true },
      { label: 'Payment gateways (Razorpay, Stripe, PayPal)', included: true },
      { label: 'Google Ads / Meta lead forms', included: true },
    ],
  },
];

/** Get all addon keys */
export const ALL_ADDON_KEYS = ADDON_DEFINITIONS.map(a => a.key);

/** Get addon definition by key */
export const getAddonByKey = (key: string) => ADDON_DEFINITIONS.find(a => a.key === key);

/** Get departmental addon definitions (main modules) */
export const getDepartmentAddons = () => ADDON_DEFINITIONS.filter(a => a.category === 'department');

/** Get addon that gates a specific sidebar group */
export const getAddonForSidebarGroup = (groupLabel: string): AddonDefinition | undefined =>
  ADDON_DEFINITIONS.find(a => a.sidebarGroups.includes(groupLabel));

/** Check if a sidebar group is always available (core) */
export const isCoreGroup = (groupLabel: string): boolean =>
  CORE_PLAN.sidebarGroups.includes(groupLabel);

/** Calculate total monthly price for given addons + core */
export const calculateMonthlyTotal = (enabledAddonKeys: string[], userCount: number) => {
  const coreCost = CORE_PLAN.pricePerUser * userCount;
  const addonCost = enabledAddonKeys.reduce((sum, key) => {
    const addon = getAddonByKey(key);
    return sum + (addon?.pricePerUser || 0) * userCount;
  }, 0);
  return { coreCost, addonCost, total: coreCost + addonCost };
};

/** Calculate yearly price with discount */
export const calculateYearlyTotal = (enabledAddonKeys: string[], userCount: number, discountPercent: number = YEARLY_DISCOUNT_PERCENT) => {
  const monthly = calculateMonthlyTotal(enabledAddonKeys, userCount);
  const yearlyBeforeDiscount = monthly.total * 12;
  const discount = Math.round(yearlyBeforeDiscount * discountPercent / 100);
  const yearlyAfterDiscount = yearlyBeforeDiscount - discount;
  return {
    ...monthly,
    yearlyBeforeDiscount,
    discount,
    yearlyAfterDiscount,
    discountPercent,
    monthlySavings: Math.round(discount / 12),
  };
};
