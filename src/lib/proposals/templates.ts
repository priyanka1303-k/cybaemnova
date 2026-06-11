// Proposal v2 — 11 template registry. Drives accent color, banner copy, section presets, footer tagline.
export type ProposalV2TemplateKey =
  | 'software_development' | 'crm' | 'erp' | 'itsm' | 'cloud_services'
  | 'cyber_security' | 'managed_services' | 'consulting' | 'training'
  | 'amc' | 'recruitment' | 'generic';

export interface ProposalTemplateConfig {
  key: ProposalV2TemplateKey;
  label: string;
  accent: string;          // hex
  tagline: string;         // cover-page subtitle
  banner: string;          // executive banner
  defaultSections: { key: string; title: string }[];
  footerNote: string;
}

const baseSections = [
  { key: 'exec_summary', title: 'Executive Summary' },
  { key: 'project_overview', title: 'Project Overview' },
  { key: 'scope', title: 'Scope of Work' },
  { key: 'features', title: 'Key Features' },
  { key: 'benefits', title: 'Benefits' },
  { key: 'commercial_notes', title: 'Commercial Terms' },
];

export const PROPOSAL_TEMPLATES: Record<ProposalV2TemplateKey, ProposalTemplateConfig> = {
  software_development: {
    key: 'software_development', label: 'Software Development', accent: '#4F46E5',
    tagline: 'Engineering Excellence Proposal',
    banner: 'A custom-engineered solution architected for scale, reliability, and measurable business outcomes.',
    defaultSections: baseSections,
    footerNote: 'Custom Software · Agile Delivery · Lifetime Support',
  },
  crm: {
    key: 'crm', label: 'CRM Implementation', accent: '#0891B2',
    tagline: 'Customer Relationship Transformation',
    banner: 'Unify sales, marketing and service on a single 360° platform with measurable revenue lift.',
    defaultSections: baseSections,
    footerNote: 'CRM · Sales Automation · Customer 360',
  },
  erp: {
    key: 'erp', label: 'ERP Implementation', accent: '#7C3AED',
    tagline: 'Enterprise Resource Planning Proposal',
    banner: 'Connect finance, operations, supply chain and HR into a single source of truth.',
    defaultSections: baseSections,
    footerNote: 'ERP · Finance · Supply Chain · HR',
  },
  itsm: {
    key: 'itsm', label: 'ITSM / Service Desk', accent: '#0EA5E9',
    tagline: 'IT Service Management Proposal',
    banner: 'ITIL-aligned service desk delivering 24×7 incident, problem, change and SLA governance.',
    defaultSections: baseSections,
    footerNote: 'ITSM · ITIL v4 · 24×7 Service Desk',
  },
  cloud_services: {
    key: 'cloud_services', label: 'Cloud Services', accent: '#2563EB',
    tagline: 'Cloud Transformation Proposal',
    banner: 'Cloud migration, FinOps and managed cloud — engineered for resilience and cost efficiency.',
    defaultSections: baseSections,
    footerNote: 'AWS · Azure · GCP · FinOps',
  },
  cyber_security: {
    key: 'cyber_security', label: 'Cyber Security', accent: '#DC2626',
    tagline: 'Cyber Security & Risk Proposal',
    banner: 'Zero-trust security posture across identity, endpoint, network and cloud.',
    defaultSections: baseSections,
    footerNote: 'SOC · VAPT · Compliance · Zero Trust',
  },
  managed_services: {
    key: 'managed_services', label: 'Managed Services', accent: '#059669',
    tagline: 'Managed Services Proposal',
    banner: 'End-to-end managed infrastructure with proactive monitoring and outcome-based SLAs.',
    defaultSections: baseSections,
    footerNote: 'NOC · Managed IT · Outcome-based SLA',
  },
  consulting: {
    key: 'consulting', label: 'Consulting', accent: '#9333EA',
    tagline: 'Advisory & Consulting Proposal',
    banner: 'Strategy, transformation and execution advisory delivered by senior practitioners.',
    defaultSections: baseSections,
    footerNote: 'Advisory · Strategy · Transformation',
  },
  training: {
    key: 'training', label: 'Training & Enablement', accent: '#EA580C',
    tagline: 'Training Program Proposal',
    banner: 'Outcome-driven training programs with certifications, labs and post-course mentoring.',
    defaultSections: baseSections,
    footerNote: 'Training · Certifications · Hands-on Labs',
  },
  amc: {
    key: 'amc', label: 'AMC / Maintenance', accent: '#16A34A',
    tagline: 'Annual Maintenance Contract Proposal',
    banner: 'Preventive, corrective and on-call maintenance with guaranteed response and resolution SLAs.',
    defaultSections: baseSections,
    footerNote: 'AMC · Preventive · Corrective · On-call',
  },
  recruitment: {
    key: 'recruitment', label: 'Recruitment Services', accent: '#DB2777',
    tagline: 'Talent Acquisition Proposal',
    banner: 'Curated talent pipelines across permanent, contract and RPO engagements.',
    defaultSections: baseSections,
    footerNote: 'Permanent · Contract · RPO · Executive Search',
  },
  generic: {
    key: 'generic', label: 'General Proposal', accent: '#4F46E5',
    tagline: 'Business Proposal',
    banner: 'A tailored proposal designed to deliver clear value and measurable business outcomes.',
    defaultSections: baseSections,
    footerNote: 'Tailored Solutions · Trusted Delivery',
  },
};

export const PROPOSAL_TEMPLATE_LIST = Object.values(PROPOSAL_TEMPLATES);

export const getTemplateConfig = (key?: string | null): ProposalTemplateConfig =>
  PROPOSAL_TEMPLATES[(key || 'generic') as ProposalV2TemplateKey] || PROPOSAL_TEMPLATES.generic;
