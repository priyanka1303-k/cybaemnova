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
  trialIncluded: boolean;
}

export const YEARLY_DISCOUNT_PERCENT = 5;

export const CORE_PLAN = {
  key: 'core',
  name: 'Core CRM',
  pricePerUser: 1999,
  description: 'Essential CRM with multi-tenant isolation, calling tracker, leads, deals, and quotations.',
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
    key: 'ai_prospecting',
    name: 'AI Prospecting & Sales Intelligence',
    description: 'Auto-discover prospects, buying intent signals, lead scoring, and Chrome extension capture.',
    pricePerUser: 999,
    trialIncluded: true,
    moduleKeys: ['ai_insights', 'ai_prospecting'],
    features: [
      { label: 'Auto prospect discovery', included: true },
      { label: 'Buying intent signals', included: true },
      { label: 'Lead scoring (Hot/Warm/Cold)', included: true },
      { label: 'AI research summaries', included: true },
      { label: 'Lookalike companies', included: true },
      { label: 'Chrome extension prospect capture', included: true },
    ],
  },
  {
    key: 'ai_sales_assistant',
    name: 'AI Sales Assistant',
    description: 'AI pricing recommendations, deal win probability, and next-best-offer suggestions.',
    pricePerUser: 799,
    trialIncluded: true,
    moduleKeys: ['ai_pricing', 'ai_proposals'],
    features: [
      { label: 'AI pricing recommendations', included: true },
      { label: 'Client-specific pricing memory', included: true },
      { label: 'AI proposal content', included: true },
      { label: 'Deal win probability', included: true },
      { label: 'AI next-best-offer suggestions', included: true },
    ],
  },
  {
    key: 'automation_workflows',
    name: 'Automation & Workflows',
    description: 'SLA breach alerts, quotation approval SLA, revenue leakage detection, and escalation workflows.',
    pricePerUser: 699,
    trialIncluded: true,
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
    key: 'advanced_quotation',
    name: 'Advanced Quotation & Billing Control',
    description: 'Templates, discount approval, versioning, client acceptance, proforma invoices, and multi-currency.',
    pricePerUser: 499,
    trialIncluded: false,
    moduleKeys: ['quotation_advanced', 'proforma'],
    features: [
      { label: 'Quotation templates per service', included: true },
      { label: 'Discount approval matrix', included: true },
      { label: 'Quotation versioning & comparison', included: true },
      { label: 'Client acceptance (Approve/Reject)', included: true },
      { label: 'Proforma invoice', included: true },
      { label: 'Proposal + quotation combined PDF', included: true },
      { label: 'Payment link attachment', included: true },
      { label: 'Multi-currency & multi-country', included: true },
    ],
  },
  {
    key: 'communication_suite',
    name: 'Communication Suite',
    description: 'Advanced entity-based chat, WhatsApp integration, auto follow-ups, click-to-call.',
    pricePerUser: 399,
    trialIncluded: false,
    moduleKeys: ['whatsapp', 'advanced_chat', 'telephony'],
    features: [
      { label: 'Advanced chat (entity-based)', included: true },
      { label: 'WhatsApp integration', included: true },
      { label: 'Auto WhatsApp follow-ups', included: true },
      { label: 'Click-to-call', included: true },
      { label: 'Call logging with timer', included: true },
    ],
  },
  {
    key: 'incentives_performance',
    name: 'Incentives & Performance Engine',
    description: 'Individual & team incentives, commission automation, leaderboards, and gamification.',
    pricePerUser: 599,
    trialIncluded: false,
    moduleKeys: ['incentives', 'leaderboard', 'gamification'],
    features: [
      { label: 'Individual & team incentives', included: true },
      { label: 'Quarterly / yearly incentives', included: true },
      { label: 'Commission automation', included: true },
      { label: 'Leaderboards & gamification', included: true },
      { label: 'Performance dashboards', included: true },
    ],
  },
  {
    key: 'support_itil',
    name: 'Support & ITIL Service Management',
    description: 'Unified support with ITIL severity, escalation, RCA, CSAT/NPS, and renewal blocks.',
    pricePerUser: 799,
    trialIncluded: false,
    moduleKeys: ['support', 'itil'],
    features: [
      { label: 'Unified support + task + SLA', included: true },
      { label: 'ITIL severity & escalation', included: true },
      { label: 'Root cause analysis (RCA)', included: true },
      { label: 'CSAT / NPS triggers', included: true },
      { label: 'Auto-renewal blocks on SLA breach', included: true },
    ],
  },
  {
    key: 'security_enterprise',
    name: 'Security, Backup & Enterprise Control',
    description: 'Backup & restore, cloud backup, demo reset, data anonymization, and audit logs.',
    pricePerUser: 499,
    trialIncluded: false,
    moduleKeys: ['backup', 'audit_logs', 'data_management'],
    features: [
      { label: 'Backup & restore', included: true },
      { label: 'Cloud backup (S3 / Azure Blob)', included: true },
      { label: 'Demo reset mode', included: true },
      { label: 'Data anonymization', included: true },
      { label: 'Audit logs', included: true },
      { label: 'Permission validation', included: true },
    ],
  },
  {
    key: 'integrations_pack',
    name: 'Integrations Pack',
    description: 'Email, accounting sync, payment gateways, Google Ads, Meta lead forms, LinkedIn.',
    pricePerUser: 399,
    trialIncluded: false,
    moduleKeys: ['integrations', 'email_integration', 'payment_gateway'],
    features: [
      { label: 'Email (SMTP, Gmail, Outlook)', included: true },
      { label: 'Zoho Books / QuickBooks / Tally sync', included: true },
      { label: 'Payment gateways (Razorpay, Stripe, PayPal)', included: true },
      { label: 'Google Ads / Meta lead forms', included: true },
      { label: 'Website & LinkedIn manual sync', included: true },
    ],
  },
];

/** Get all addon keys */
export const ALL_ADDON_KEYS = ADDON_DEFINITIONS.map(a => a.key);

/** Get addon definition by key */
export const getAddonByKey = (key: string) => ADDON_DEFINITIONS.find(a => a.key === key);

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
