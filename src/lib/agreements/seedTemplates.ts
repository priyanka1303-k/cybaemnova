// AI-drafted India-standard agreement templates (fully overridable in admin)
// Seeded on first use per tenant.

export type AgreementTypeKey =
  | 'amc_infrastructure' | 'amc_computer' | 'amc_network' | 'amc_server_cloud'
  | 'amc_software' | 'amc_cloud'
  | 'project_networking' | 'project_software' | 'project_cloud' | 'project_staffing'
  | 'nda_mutual' | 'nda_oneway'
  | 'vendor' | 'partnership' | 'investor';

export interface SeedSection {
  section_key: string;
  section_title: string;
  section_body: string;
  display_order: number;
  is_locked?: boolean;
  is_annexure?: boolean;
  is_required?: boolean;
}

export interface SeedTemplate {
  template_key: string;
  template_name: string;
  agreement_type: AgreementTypeKey;
  category: string;
  description: string;
  default_governing_law: string;
  default_jurisdiction: string;
  sections: SeedSection[];
}

// Common locked legal clauses used across most agreements
const LOCKED_LEGAL: SeedSection[] = [
  {
    section_key: 'confidentiality',
    section_title: 'Confidentiality',
    is_locked: true,
    is_required: true,
    display_order: 80,
    section_body: `Each Party shall maintain in strict confidence all non-public information disclosed by the other Party (the "Confidential Information") and shall not disclose it to any third party except (a) to its employees, contractors, or advisors on a need-to-know basis under written confidentiality obligations, or (b) as required by law. The receiving Party shall use the same degree of care to protect the disclosing Party's Confidential Information as it uses to protect its own confidential information of like nature, but in no event less than reasonable care. Confidentiality obligations shall survive for three (3) years following termination of this Agreement.`,
  },
  {
    section_key: 'ip_rights',
    section_title: 'Intellectual Property Rights',
    is_locked: true,
    is_required: true,
    display_order: 85,
    section_body: `All pre-existing intellectual property of each Party shall remain the sole property of that Party. Deliverables created specifically for the Client under this Agreement shall be assigned to the Client upon receipt of full payment, except for (i) Service Provider's pre-existing tools, libraries, frameworks, and methodologies, and (ii) any third-party components, which shall remain governed by their respective licenses. Service Provider retains a perpetual, worldwide, royalty-free license to use generic know-how acquired during performance.`,
  },
  {
    section_key: 'data_protection',
    section_title: 'Data Protection & Security',
    is_locked: true,
    is_required: true,
    display_order: 90,
    section_body: `Both Parties shall comply with the Digital Personal Data Protection Act, 2023 ("DPDP Act") and all applicable data protection laws of India. The Service Provider shall implement reasonable technical and organisational security measures, including encryption in transit, role-based access controls, and audit logging, to protect personal data from unauthorised access, loss, or disclosure. In the event of a personal data breach affecting the Client's data, the Service Provider shall notify the Client without undue delay and not later than seventy-two (72) hours of becoming aware.`,
  },
  {
    section_key: 'liability',
    section_title: 'Limitation of Liability',
    is_locked: true,
    is_required: true,
    display_order: 110,
    section_body: `To the maximum extent permitted by applicable law, neither Party shall be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, revenue, goodwill, or data, arising out of or in connection with this Agreement. The aggregate liability of either Party shall not exceed the total fees paid by the Client to the Service Provider under this Agreement during the twelve (12) months immediately preceding the event giving rise to the claim. The foregoing limitations shall not apply to (a) breach of confidentiality, (b) infringement of intellectual property rights, or (c) gross negligence or wilful misconduct.`,
  },
  {
    section_key: 'force_majeure',
    section_title: 'Force Majeure',
    is_locked: true,
    is_required: true,
    display_order: 115,
    section_body: `Neither Party shall be liable for any failure or delay in performance under this Agreement to the extent such failure or delay is caused by acts of God, war, terrorism, civil unrest, pandemics, epidemics, government action, fire, flood, earthquake, internet/utility failures beyond reasonable control, or any other event beyond the reasonable control of the affected Party. The affected Party shall promptly notify the other Party and use commercially reasonable efforts to resume performance.`,
  },
  {
    section_key: 'dispute_resolution',
    section_title: 'Dispute Resolution',
    is_locked: true,
    is_required: true,
    display_order: 120,
    section_body: `Any dispute, controversy, or claim arising out of or relating to this Agreement shall first be attempted to be resolved through good-faith negotiations between senior representatives of the Parties within thirty (30) days. If unresolved, the dispute shall be referred to arbitration under the Arbitration and Conciliation Act, 1996 by a sole arbitrator mutually appointed by the Parties. The seat and venue of arbitration shall be {{jurisdiction}}, and the language of arbitration shall be English. The arbitral award shall be final and binding.`,
  },
  {
    section_key: 'governing_law',
    section_title: 'Governing Law & Jurisdiction',
    is_locked: true,
    is_required: true,
    display_order: 125,
    section_body: `This Agreement shall be governed by and construed in accordance with the laws of {{governing_law}}, without regard to its conflict of laws principles. Subject to the arbitration clause above, the courts of {{jurisdiction}} shall have exclusive jurisdiction.`,
  },
];

const PARTIES_SECTION: SeedSection = {
  section_key: 'parties',
  section_title: 'Parties',
  is_locked: false,
  is_required: true,
  display_order: 10,
  section_body: `This Agreement is entered into on {{effective_date}} between:\n\n(1) **{{company_legal_name}}**, a company incorporated under the Companies Act, having its registered office at {{company_address}} ("Service Provider" / "Company"); and\n\n(2) **{{counterparty_legal_name}}**, having its place of business at {{counterparty_address}} ("Client" / "Counterparty").\n\nThe Company and the Counterparty are individually referred to as a "Party" and collectively as the "Parties".`,
};

const DEFINITIONS_SECTION: SeedSection = {
  section_key: 'definitions',
  section_title: 'Definitions',
  is_locked: false,
  is_required: true,
  display_order: 20,
  section_body: `In this Agreement, unless the context otherwise requires:\n\n- "Agreement" means this contract together with all annexures and schedules.\n- "Effective Date" means {{effective_date}}.\n- "Services" means the services described in the Scope of Work.\n- "Deliverables" means the work products to be delivered by the Service Provider.\n- "Fees" means the amounts payable under the Payment Terms.`,
};

const TERMINATION_SECTION: SeedSection = {
  section_key: 'termination',
  section_title: 'Termination',
  is_locked: false,
  is_required: true,
  display_order: 100,
  section_body: `Either Party may terminate this Agreement (a) for convenience upon thirty (30) days' prior written notice, or (b) for material breach if the breaching Party fails to cure within fifteen (15) days of written notice. Upon termination, the Client shall pay for all Services rendered up to the effective date of termination. Sections relating to Confidentiality, IP Rights, Limitation of Liability, and Dispute Resolution shall survive termination.`,
};

const SIGNATURES_SECTION: SeedSection = {
  section_key: 'signatures',
  section_title: 'Signatures',
  is_locked: true,
  is_required: true,
  display_order: 200,
  section_body: `IN WITNESS WHEREOF, the Parties have executed this Agreement as of the Effective Date.\n\nFor and on behalf of {{company_legal_name}}:\n\nName: ______________________\nDesignation: ______________________\nDate: ______________________\nSignature: ______________________\n\nFor and on behalf of {{counterparty_legal_name}}:\n\nName: ______________________\nDesignation: ______________________\nDate: ______________________\nSignature: ______________________`,
};

function buildAMC(key: AgreementTypeKey, name: string, scopeBody: string): SeedTemplate {
  return {
    template_key: key,
    template_name: name,
    agreement_type: key,
    category: 'AMC',
    description: `Annual Maintenance Contract template for ${name}.`,
    default_governing_law: 'India',
    default_jurisdiction: 'Hyderabad, Telangana',
    sections: [
      PARTIES_SECTION,
      DEFINITIONS_SECTION,
      { section_key: 'scope', section_title: 'Scope of Maintenance', is_required: true, display_order: 30, section_body: scopeBody },
      { section_key: 'sla', section_title: 'Service Level Agreement (SLA)', is_required: true, display_order: 40, section_body: `The Service Provider shall meet the following response and resolution targets during the Support Hours:\n\n| Severity | Response Time | Resolution Target |\n|----------|---------------|-------------------|\n| P1 — Critical (system down) | 30 minutes | 4 business hours |\n| P2 — High (major feature broken) | 2 business hours | 1 business day |\n| P3 — Medium | 1 business day | 3 business days |\n| P4 — Low / Cosmetic | 2 business days | 10 business days |\n\n**Support Hours:** Monday to Saturday, 09:30 to 18:30 IST, excluding declared public holidays.` },
      { section_key: 'preventive', section_title: 'Preventive Maintenance', is_required: false, display_order: 50, section_body: `Preventive maintenance shall be performed on a {{preventive_schedule}} basis and shall include health checks, log review, patch application, and capacity assessment. A preventive maintenance report shall be shared with the Client within five (5) business days of each visit.` },
      { section_key: 'exclusions', section_title: 'Exclusions', is_required: true, display_order: 55, section_body: `The following are expressly excluded from this AMC and shall be chargeable separately at prevailing rates: (a) hardware replacement and consumables; (b) damage caused by misuse, accident, power surges, or unauthorised modifications; (c) third-party software licensing fees; (d) major version upgrades; (e) on-site work outside Support Hours; and (f) work outside the agreed scope.` },
      { section_key: 'escalation', section_title: 'Escalation Matrix', is_required: false, display_order: 60, section_body: `**Level 1:** Support Engineer — {{l1_contact}}\n**Level 2:** Support Manager — {{l2_contact}}\n**Level 3:** Account Manager / Director — {{l3_contact}}\n\nEscalation shall be invoked if SLA targets are breached or if the Client is dissatisfied with the resolution at the preceding level.` },
      { section_key: 'payment', section_title: 'Payment Terms', is_required: true, display_order: 70, section_body: `The Client shall pay an annual AMC fee of {{contract_value}} (plus applicable GST) payable {{payment_schedule}}. Invoices are due within fifteen (15) days of issue. Late payments shall attract interest at 1.5% per month.` },
      ...LOCKED_LEGAL,
      TERMINATION_SECTION,
      SIGNATURES_SECTION,
    ],
  };
}

function buildProject(key: AgreementTypeKey, name: string, scopeBody: string): SeedTemplate {
  return {
    template_key: key,
    template_name: name,
    agreement_type: key,
    category: 'Project',
    description: `Project agreement template for ${name}.`,
    default_governing_law: 'India',
    default_jurisdiction: 'Hyderabad, Telangana',
    sections: [
      PARTIES_SECTION,
      DEFINITIONS_SECTION,
      { section_key: 'scope', section_title: 'Scope of Work', is_required: true, display_order: 30, section_body: scopeBody },
      { section_key: 'deliverables', section_title: 'Deliverables & Milestones', is_required: true, display_order: 40, section_body: `The Service Provider shall deliver the following milestones:\n\n| # | Milestone | Deliverables | Target Date | Payment % |\n|---|-----------|--------------|-------------|-----------|\n| 1 | Kickoff & Requirements | Signed-off SRS / BRD | {{milestone_1_date}} | 30% |\n| 2 | Design & Architecture | Approved design documents | {{milestone_2_date}} | 20% |\n| 3 | Development / Implementation | Working build | {{milestone_3_date}} | 30% |\n| 4 | UAT & Go-Live | Production deployment | {{milestone_4_date}} | 20% |` },
      { section_key: 'acceptance', section_title: 'Acceptance Criteria', is_required: true, display_order: 50, section_body: `Each Deliverable shall be deemed accepted upon (a) Client's written acceptance, or (b) seven (7) business days from delivery if no written objection is raised. Objections must be specific and reference the agreed acceptance criteria.` },
      { section_key: 'change_request', section_title: 'Change Request Process', is_required: true, display_order: 60, section_body: `Any change to the Scope of Work, Deliverables, or timeline shall be documented in a written Change Request signed by authorised representatives of both Parties. Change Requests may impact the Fees and timelines, which shall be agreed in writing before implementation.` },
      { section_key: 'payment', section_title: 'Payment Terms', is_required: true, display_order: 70, section_body: `The total project Fee is {{contract_value}} (exclusive of applicable GST), payable as per the milestone schedule above. An advance of 30% shall be paid upon signing. All invoices are due within fifteen (15) days. Late payment attracts interest at 1.5% per month.` },
      ...LOCKED_LEGAL,
      TERMINATION_SECTION,
      SIGNATURES_SECTION,
    ],
  };
}

export const SEED_TEMPLATES: SeedTemplate[] = [
  // AMCs
  buildAMC('amc_infrastructure', 'IT Infrastructure AMC', `The Service Provider shall provide annual maintenance for the Client's IT infrastructure including: servers, networking equipment (switches, routers, firewalls, access points), end-user devices (desktops, laptops, printers), structured cabling, and UPS systems located at {{client_site}}. Services include break-fix support, patch management, firmware updates, configuration backups, and quarterly health reports. Covered assets, quantities, and per-asset coverage scope are listed at Annexure A (Asset Schedule).`),
  buildAMC('amc_computer', 'Computer / End-User Device AMC', `The Service Provider shall maintain the Client's end-user computing fleet (desktops, laptops, all-in-ones, thin clients, peripherals such as printers, scanners and UPS units) listed at Annexure A. Services include hardware break-fix, OS reimaging, driver/firmware updates, antivirus management, performance tuning, asset tagging, and an onsite/remote response per the SLA section. Consumables (toner, batteries) and out-of-warranty spare parts are billable separately.`),
  buildAMC('amc_network', 'Network AMC', `The Service Provider shall maintain the Client's active network infrastructure including switches, routers, firewalls, wireless controllers, access points, and structured cabling listed at Annexure A. Services include configuration management, firmware upgrades, VLAN/routing changes, security policy review, link & uptime monitoring, RMA coordination with OEMs, and a quarterly network health report. ISP and circuit charges are excluded.`),
  buildAMC('amc_server_cloud', 'Server / Cloud Maintenance AMC', `The Service Provider shall manage the Client's physical/virtual servers and cloud workloads ({{cloud_provider}}) listed at Annexure A. Services include OS patching, hypervisor and container platform maintenance, capacity & performance monitoring, backup verification, DR drills (per schedule), IAM hygiene, security hardening, and a monthly health & utilisation report. Cloud consumption (compute/storage/egress) is billed directly by the cloud provider and is excluded.`),
  buildAMC('amc_software', 'Software AMC', `The Service Provider shall maintain the software application(s) listed at Annexure A, including: bug fixes, minor enhancements (up to {{enhancement_hours}} hours/month), security patches, performance tuning, database maintenance, and version upgrades within the same major release. Major version upgrades and new feature development are out of scope.`),
  buildAMC('amc_cloud', 'Cloud AMC', `The Service Provider shall manage the Client's cloud environment ({{cloud_provider}}), including: account governance, cost optimisation, security configuration, IAM management, monitoring & alerting setup, backup & disaster recovery review, and monthly cost & utilisation reports. Cloud consumption charges are billed directly by the cloud provider and are excluded.`),

  // Projects
  buildProject('project_networking', 'Networking Project Agreement', `The Service Provider shall design, supply, install, configure, and commission the network infrastructure as detailed in Annexure A (Bill of Materials and Network Design). Scope includes site survey, cabling, active equipment installation, VLAN/routing configuration, security hardening, documentation, and knowledge transfer.`),
  buildProject('project_software', 'Software Development Agreement', `The Service Provider shall design, develop, test, and deploy the software application as detailed in the Functional Specification (Annexure A). Scope includes requirements analysis, UI/UX design, backend & frontend development, integration testing, UAT support, deployment, and a {{warranty_period}}-month post-go-live warranty for defect fixes.`),
  buildProject('project_cloud', 'Cloud Implementation Agreement', `The Service Provider shall architect, provision, and migrate the Client's workloads to {{cloud_provider}} as per the Migration Plan (Annexure A). Scope includes landing-zone setup, IAM, networking, workload migration, cutover, post-migration validation, and operational handover.`),
  buildProject('project_staffing', 'IT Staff Augmentation Agreement', `The Service Provider shall provide qualified IT professionals (the "Resources") to the Client on a time-and-materials basis. Resource profiles, skills, duration, and billing rates are detailed in Annexure A. Resources shall work under the Client's functional direction during engagement hours.`),

  // NDAs
  {
    template_key: 'nda_mutual',
    template_name: 'Mutual Non-Disclosure Agreement',
    agreement_type: 'nda_mutual',
    category: 'NDA',
    description: 'Bilateral NDA where both parties exchange confidential information.',
    default_governing_law: 'India',
    default_jurisdiction: 'Hyderabad, Telangana',
    sections: [
      PARTIES_SECTION,
      { section_key: 'purpose', section_title: 'Purpose', is_required: true, display_order: 20, section_body: `The Parties wish to explore a potential business relationship relating to {{purpose}} (the "Purpose") and may exchange Confidential Information for that limited purpose.` },
      { section_key: 'definition_ci', section_title: 'Definition of Confidential Information', is_required: true, display_order: 30, section_body: `"Confidential Information" means any non-public information disclosed by either Party, in any form, that is marked confidential or that a reasonable person would understand to be confidential, including but not limited to business plans, customer data, technical information, source code, financial information, pricing, and trade secrets. It excludes information that (a) is or becomes public through no fault of the receiving Party; (b) was rightfully known prior to disclosure; (c) is independently developed without use of the disclosing Party's information; or (d) is rightfully received from a third party without confidentiality obligations.` },
      { section_key: 'obligations', section_title: 'Obligations', is_required: true, display_order: 40, section_body: `The receiving Party shall: (a) use Confidential Information solely for the Purpose; (b) protect it with at least the same degree of care it uses for its own confidential information, but no less than reasonable care; (c) limit disclosure to employees, contractors, and advisors with a need to know who are bound by similar confidentiality obligations; and (d) not reverse engineer, decompile, or disassemble any disclosed materials.` },
      { section_key: 'duration', section_title: 'Duration', is_required: true, display_order: 50, section_body: `This Agreement shall remain in effect for {{nda_duration}} from the Effective Date. Confidentiality obligations shall survive for a further three (3) years thereafter, and indefinitely with respect to trade secrets.` },
      { section_key: 'remedies', section_title: 'Remedies for Breach', is_required: true, display_order: 60, section_body: `The Parties acknowledge that breach of this Agreement may cause irreparable harm for which monetary damages may be inadequate. Accordingly, the disclosing Party shall be entitled to seek injunctive relief in addition to any other remedies available at law or in equity, without the requirement of posting a bond.` },
      ...LOCKED_LEGAL.filter(s => ['dispute_resolution', 'governing_law'].includes(s.section_key)),
      SIGNATURES_SECTION,
    ],
  },
  {
    template_key: 'nda_oneway',
    template_name: 'One-Way Non-Disclosure Agreement',
    agreement_type: 'nda_oneway',
    category: 'NDA',
    description: 'Unilateral NDA where only one party discloses confidential information.',
    default_governing_law: 'India',
    default_jurisdiction: 'Hyderabad, Telangana',
    sections: [
      PARTIES_SECTION,
      { section_key: 'purpose', section_title: 'Purpose', is_required: true, display_order: 20, section_body: `The Disclosing Party will share Confidential Information with the Receiving Party for the limited purpose of {{purpose}} (the "Purpose").` },
      { section_key: 'definition_ci', section_title: 'Definition of Confidential Information', is_required: true, display_order: 30, section_body: `"Confidential Information" means any non-public information disclosed by the Disclosing Party, in any form, including business, technical, financial, and customer information. Standard exclusions apply (publicly known, prior knowledge, independent development, rightful third-party receipt).` },
      { section_key: 'obligations', section_title: 'Receiving Party Obligations', is_required: true, display_order: 40, section_body: `The Receiving Party shall use Confidential Information only for the Purpose, protect it with reasonable care, restrict disclosure to need-to-know personnel under confidentiality obligations, and not exploit it for competitive advantage. Upon written request, the Receiving Party shall return or destroy all Confidential Information.` },
      { section_key: 'duration', section_title: 'Duration', is_required: true, display_order: 50, section_body: `Confidentiality obligations shall continue for {{nda_duration}} from the Effective Date, and indefinitely with respect to trade secrets.` },
      ...LOCKED_LEGAL.filter(s => ['dispute_resolution', 'governing_law'].includes(s.section_key)),
      SIGNATURES_SECTION,
    ],
  },

  // Vendor
  {
    template_key: 'vendor',
    template_name: 'Vendor Services Agreement',
    agreement_type: 'vendor',
    category: 'Vendor',
    description: 'Master vendor agreement covering service delivery, payment, and SLA.',
    default_governing_law: 'India',
    default_jurisdiction: 'Hyderabad, Telangana',
    sections: [
      PARTIES_SECTION,
      DEFINITIONS_SECTION,
      { section_key: 'services', section_title: 'Services & Deliverables', is_required: true, display_order: 30, section_body: `The Vendor shall supply the goods and/or services described in each Purchase Order (PO) issued by the Company. Each PO shall reference this Agreement and shall set out the specifications, quantities, prices, delivery dates, and acceptance criteria.` },
      { section_key: 'sla', section_title: 'Service Levels', is_required: true, display_order: 40, section_body: `The Vendor shall meet the service levels set out in each PO. Repeated SLA breaches (more than two in any rolling three-month period) shall constitute a material breach entitling the Company to terminate without penalty.` },
      { section_key: 'payment', section_title: 'Payment Terms', is_required: true, display_order: 50, section_body: `The Company shall pay valid invoices within {{payment_days}} days of receipt, subject to satisfactory acceptance of the goods/services. Invoices must reference the relevant PO. The Company may withhold payment for disputed amounts pending resolution.` },
      { section_key: 'warranties', section_title: 'Vendor Warranties', is_required: true, display_order: 60, section_body: `The Vendor warrants that: (a) it has full right and authority to supply the goods/services; (b) the goods/services shall be free from defects in material and workmanship; (c) it shall comply with all applicable laws including labour, tax, and environmental regulations; and (d) it shall not infringe any third-party intellectual property.` },
      { section_key: 'noncompete', section_title: 'Non-Solicitation', is_required: false, display_order: 70, section_body: `During the term and for twelve (12) months thereafter, the Vendor shall not solicit for employment any employee of the Company with whom the Vendor had material contact during the engagement, without the Company's prior written consent.` },
      ...LOCKED_LEGAL,
      TERMINATION_SECTION,
      SIGNATURES_SECTION,
    ],
  },

  // Partnership
  {
    template_key: 'partnership',
    template_name: 'Partnership / Channel Agreement',
    agreement_type: 'partnership',
    category: 'Partnership',
    description: 'Channel / referral / reseller partnership with revenue share and roles.',
    default_governing_law: 'India',
    default_jurisdiction: 'Hyderabad, Telangana',
    sections: [
      PARTIES_SECTION,
      DEFINITIONS_SECTION,
      { section_key: 'scope', section_title: 'Scope of Partnership', is_required: true, display_order: 30, section_body: `The Partner is appointed as a non-exclusive {{partner_type}} (referral / reseller / channel) of the Company for the products and services listed in Annexure A, in the territory of {{territory}}.` },
      { section_key: 'roles', section_title: 'Roles & Responsibilities', is_required: true, display_order: 40, section_body: `**Partner Responsibilities:** Identify qualified leads, conduct initial discussions, register opportunities with the Company, and support sales activities.\n\n**Company Responsibilities:** Provide product training, marketing collateral, pricing, technical pre-sales support, contract execution, delivery, and post-sales support.` },
      { section_key: 'revenue_share', section_title: 'Revenue Sharing & Commission', is_required: true, display_order: 50, section_body: `For each closed deal originating from a Partner-registered opportunity, the Partner shall be entitled to a commission of {{commission_pct}}% of the net contract value (excluding taxes and pass-through costs), payable within forty-five (45) days of the Company's receipt of payment from the end customer. Detailed commission tiers, if applicable, are at Annexure B.` },
      { section_key: 'performance', section_title: 'Performance Expectations', is_required: false, display_order: 60, section_body: `The Partner shall use commercially reasonable efforts to achieve mutually agreed annual targets (Annexure C). Failure to register a minimum of {{min_opportunities}} qualified opportunities per quarter may result in review of partnership status.` },
      { section_key: 'noncompete', section_title: 'Non-Compete', is_required: false, display_order: 70, section_body: `During the term, the Partner shall not actively promote or resell directly competing products/services to opportunities registered with the Company without prior written consent.` },
      ...LOCKED_LEGAL,
      TERMINATION_SECTION,
      SIGNATURES_SECTION,
    ],
  },

  // Investor
  {
    template_key: 'investor',
    template_name: 'Investor Agreement (Basic)',
    agreement_type: 'investor',
    category: 'Investor',
    description: 'Basic investor agreement covering investment terms, equity/return, and exit. NOT a substitute for SHA — review with counsel.',
    default_governing_law: 'India',
    default_jurisdiction: 'Hyderabad, Telangana',
    sections: [
      PARTIES_SECTION,
      DEFINITIONS_SECTION,
      { section_key: 'investment', section_title: 'Investment Terms', is_required: true, display_order: 30, section_body: `The Investor agrees to invest INR {{investment_amount}} (the "Investment Amount") in the Company in exchange for {{equity_pct}}% equity (or convertible instrument as detailed in Annexure A). The Investment shall be transferred to the Company's designated bank account on or before {{closing_date}}.` },
      { section_key: 'use_of_funds', section_title: 'Use of Funds', is_required: true, display_order: 40, section_body: `The Investment Amount shall be used by the Company exclusively for: (a) product development, (b) sales & marketing, (c) hiring of key personnel, and (d) general working capital. The Company shall provide quarterly reports to the Investor detailing utilisation of funds.` },
      { section_key: 'return_model', section_title: 'Return Model', is_required: true, display_order: 50, section_body: `The Investor's return shall be derived from (a) appreciation of equity value upon a Liquidity Event, and/or (b) dividends as and when declared by the Board, and/or (c) revenue share of {{revenue_share_pct}}% as detailed in Annexure B (if applicable).` },
      { section_key: 'governance', section_title: 'Governance & Information Rights', is_required: true, display_order: 60, section_body: `The Investor shall be entitled to: (a) quarterly financial statements, (b) annual audited accounts, (c) observer rights at Board meetings, and (d) reasonable access to the Company's books and records on prior notice.` },
      { section_key: 'exit', section_title: 'Exit Terms', is_required: true, display_order: 70, section_body: `The Parties shall use good-faith efforts to provide the Investor a Liquidity Event (IPO, strategic sale, or buyback) within {{exit_horizon}} years of the Closing Date. Tag-along, drag-along, and right of first refusal terms are detailed in Annexure C.\n\n**Note:** This Agreement is a high-level framework. A comprehensive Shareholders' Agreement (SHA) and Share Subscription Agreement (SSA) shall be executed prior to closing. Both Parties are advised to engage independent legal counsel.` },
      ...LOCKED_LEGAL,
      SIGNATURES_SECTION,
    ],
  },
];

export const AGREEMENT_TYPE_LABELS: Record<AgreementTypeKey, string> = {
  amc_infrastructure: 'IT Infrastructure AMC',
  amc_computer: 'Computer / End-User AMC',
  amc_network: 'Network AMC',
  amc_server_cloud: 'Server / Cloud Maintenance',
  amc_software: 'Software AMC',
  amc_cloud: 'Cloud AMC',
  project_networking: 'Networking Project',
  project_software: 'Software Development',
  project_cloud: 'Cloud Implementation',
  project_staffing: 'IT Staff Augmentation',
  nda_mutual: 'Mutual NDA',
  nda_oneway: 'One-Way NDA',
  vendor: 'Vendor Agreement',
  partnership: 'Partnership Agreement',
  investor: 'Investor Agreement',
};

export const AGREEMENT_CATEGORIES = ['AMC', 'Project', 'NDA', 'Vendor', 'Partnership', 'Investor'] as const;
