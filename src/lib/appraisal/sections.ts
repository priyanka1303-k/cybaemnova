// Self-Appraisal section & competency definitions
// Editable via templates later; this is the default catalogue.

export type CompetencyItem = { key: string; label: string };
export type SectionDef = {
  key: string;
  label: string;
  description?: string;
  type: 'rating_grid' | 'goal_list' | 'freeform_list' | 'freeform_text';
  items?: CompetencyItem[];
  /** weight contribution towards SELF score (0..1, sums to ~1 across rated sections) */
  selfWeight?: number;
};

export const SCORE_WEIGHTS = {
  self: 0.20,
  manager: 0.40,
  dept_head: 0.20,
  hr: 0.10,
  attendance: 0.05,
  learning: 0.05,
} as const;

const mk = (items: string[]): CompetencyItem[] =>
  items.map((label) => ({ key: label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''), label }));

export const RESPONSIBILITIES: CompetencyItem[] = mk([
  'Quality of Work', 'Productivity', 'Timely Delivery', 'Ownership', 'Accountability',
  'Problem Solving', 'Innovation', 'Team Collaboration', 'Customer Focus',
  'Attendance & Punctuality', 'Compliance', 'Professionalism',
]);

export const BEHAVIOURAL: CompetencyItem[] = mk([
  'Communication Skills', 'Leadership', 'Teamwork', 'Integrity', 'Adaptability',
  'Initiative', 'Decision Making', 'Time Management', 'Accountability',
  'Learning Ability', 'Customer Orientation', 'Professional Ethics',
]);

export const DEPARTMENT_COMPETENCIES: Record<string, { label: string; items: CompetencyItem[] }> = {
  software: { label: 'Software Development', items: mk(['Coding Standards','System Architecture','API Development','Database Design','Testing & Debugging','Version Control (Git)','Code Review','Documentation','Performance Optimization','Secure Development Practices']) },
  cloud: { label: 'Cloud & Infrastructure', items: mk(['Azure/AWS/GCP Administration','Virtual Machine Management','Active Directory & Microsoft 365','Network Administration','Firewall Management','VPN Configuration','Backup & Disaster Recovery','Server Performance Monitoring','Cloud Cost Optimization','Storage & File Services','Security & Compliance','Infrastructure Automation','System Documentation','Incident Resolution','SLA Compliance']) },
  it_support: { label: 'IT Support & ITSM', items: mk(['Incident Resolution','Service Request Handling','Asset Management','User Support','Remote Troubleshooting','Ticket SLA Compliance','Customer Satisfaction','Documentation','Root Cause Analysis','Preventive Maintenance']) },
  cyber: { label: 'Cyber Security', items: mk(['Vulnerability Assessment','Firewall Policies','Endpoint Security','Patch Management','Security Monitoring','Incident Response','Compliance','Risk Assessment','User Awareness','Security Documentation']) },
  sales: { label: 'Sales & Business Development', items: mk(['Lead Generation','Prospect Qualification','Client Meetings','Proposal Submission','Revenue Achievement','Pipeline Management','Negotiation Skills','CRM Updates','Customer Relationship','Business Expansion']) },
  marketing: { label: 'Digital Marketing', items: mk(['SEO Performance','Social Media Management','Content Marketing','Google Ads','Meta Ads','Campaign ROI','Lead Generation','Email Marketing','Website Traffic Growth','Keyword Ranking','Analytics & Reporting','Brand Awareness','Creative Campaign Execution','Marketing Automation','Marketing Funnel Optimization']) },
  hr: { label: 'Human Resources', items: mk(['Recruitment','Employee Engagement','Attendance Management','Payroll Coordination','Documentation','Policy Compliance','Training Coordination','Performance Management','Exit Management','HR Analytics']) },
  finance: { label: 'Finance & Accounts', items: mk(['Accounting Accuracy','GST Compliance','TDS Compliance','Bank Reconciliation','Financial Reporting','Budget Management','Vendor Payments','Cost Control','Audit Support','MIS Reporting']) },
  admin: { label: 'Administration', items: mk(['Office Management','Vendor Coordination','Facility Management','Inventory Management','Asset Tracking','Procurement Support','Documentation','Event Coordination','Compliance','Administrative Efficiency']) },
};

export const DEPARTMENT_OPTIONS = Object.entries(DEPARTMENT_COMPETENCIES).map(([key, v]) => ({ key, label: v.label }));

export const SECTIONS: SectionDef[] = [
  { key: 'goals', label: '1. Goal / KRA Achievement', type: 'goal_list', description: 'Record KRAs with target, achievement and business impact.' },
  { key: 'responsibilities', label: '2. Key Responsibilities', type: 'rating_grid', items: RESPONSIBILITIES, selfWeight: 0.35 },
  { key: 'tech', label: '3. Department-Specific Technical Competencies', type: 'rating_grid', selfWeight: 0.35 },
  { key: 'behavioural', label: '4. Behavioural Competencies', type: 'rating_grid', items: BEHAVIOURAL, selfWeight: 0.30 },
  { key: 'achievements', label: '5. Major Achievements', type: 'freeform_list', description: 'Achievement · Business Impact · Date · Supporting Documents' },
  { key: 'challenges', label: '6. Challenges & Solutions', type: 'freeform_list', description: 'Challenges Faced · Root Cause · Actions Taken · Support Required' },
  { key: 'training', label: '7. Training & Certifications', type: 'freeform_list', description: 'Trainings Attended · Certifications · Skills Acquired · Future Learning' },
  { key: 'innovation', label: '8. Innovation & Continuous Improvement', type: 'freeform_list', description: 'Process improvements · Cost saving · Automation · Product / CX enhancements' },
  { key: 'customer_feedback', label: '9. Customer Feedback', type: 'freeform_list', description: 'Internal & external feedback · Appreciations · Complaints · Resolutions' },
  { key: 'future_goals', label: '10. Future Goals', type: 'freeform_list', description: 'Goals · Priority · Timeline · Expected Outcome · Support Required' },
];

export const RATING_OPTIONS = [
  { value: 1, label: '1 – Unsatisfactory' },
  { value: 2, label: '2 – Needs Improvement' },
  { value: 3, label: '3 – Meets Expectations' },
  { value: 4, label: '4 – Exceeds Expectations' },
  { value: 5, label: '5 – Outstanding' },
];

export const ratingToScore = (r?: number | null) => (r ? (r / 5) * 100 : 0);

export const finalRatingLabel = (score: number | null | undefined): string => {
  if (score == null) return '—';
  if (score >= 90) return 'Outstanding';
  if (score >= 75) return 'Exceeds Expectations';
  if (score >= 60) return 'Meets Expectations';
  if (score >= 45) return 'Needs Improvement';
  return 'Unsatisfactory';
};
