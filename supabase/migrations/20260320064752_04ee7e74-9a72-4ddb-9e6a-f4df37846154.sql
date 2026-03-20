
INSERT INTO public.proposal_templates (
  template_name,
  description,
  is_default,
  is_active,
  cover_template,
  executive_summary_template,
  about_company_template,
  scope_template,
  why_us_template,
  terms_template,
  primary_color,
  accent_color
) VALUES (
  'IT Infrastructure & AMC Proposal',
  'Professional proposal template for IT Infrastructure, Annual Maintenance Contracts, Cloud Services, and IT Support — tailored for enterprise clients.',
  false,
  true,
  'IT Infrastructure & Support Services Proposal',
  E'We are pleased to present this comprehensive IT Infrastructure & Support Services proposal for {client_name}.\n\nThis proposal outlines our approach to delivering reliable, scalable, and secure IT infrastructure management, cloud services, and ongoing technical support tailored to your organization''s needs.\n\nOur goal is to ensure maximum uptime, optimized performance, and proactive IT management so your team can focus on core business operations.',
  E'We are a leading IT services company with extensive experience in managing enterprise IT infrastructure, cloud environments, and end-user support.\n\nKey Strengths:\n- Server & Network Infrastructure Management\n- Cloud Solutions (AWS / Azure / Google Cloud)\n- Cybersecurity & Data Protection\n- 24/7 Helpdesk & Technical Support\n- Annual Maintenance Contracts (AMC)\n\nWith a proven track record of serving businesses across industries, we bring deep technical expertise, certified professionals, and a commitment to service excellence.',
  E'A. Server Management\n- Server setup, configuration & hardening\n- 24/7 monitoring & alerting\n- Patch management & OS updates\n- Backup configuration & disaster recovery planning\n\nB. Desktop / End-User Support\n- OS installation, configuration & troubleshooting\n- Software installation & licensing support\n- Peripheral setup (printers, scanners, etc.)\n- Remote & onsite technical support\n\nC. Cloud Services\n- Cloud infrastructure setup (AWS / Azure / Google Cloud)\n- Email setup & migration (Microsoft 365 / Google Workspace)\n- Data migration & cloud backup solutions\n- Cloud cost optimization\n\nD. AMC (Annual Maintenance Contract)\n- Preventive maintenance schedules\n- Scheduled onsite visits (monthly/quarterly)\n- Emergency breakdown support\n- Hardware health checks & replacement coordination\n\nE. IT Support Services\n- Dedicated helpdesk support (phone, email, remote)\n- Ticketing system for issue tracking & resolution\n- SLA-based support with defined response & resolution times\n- Escalation matrix for critical issues\n\nF. SLA (Service Level Agreement)\n- Response Time: Within 2 hours for critical issues\n- Resolution Time: Within 4–8 hours based on severity\n- Support Hours: 9 AM – 7 PM (Mon–Sat), 24/7 for critical servers\n- Escalation Matrix: L1 → L2 → L3 → Management\n\nG. Deliverables\n- Monthly system health & performance reports\n- Backup status & recovery test reports\n- Security audit & vulnerability assessment reports\n- Asset inventory & lifecycle management reports',
  E'Why Choose Us:\n- Certified IT professionals (Microsoft, AWS, Cisco certified)\n- Dedicated account manager for your organization\n- Proactive monitoring with AI-driven alerting\n- Transparent SLA with guaranteed uptime commitments\n- Flexible engagement models (AMC / Project / Retainer)\n- Quick response times with onsite & remote support\n- End-to-end IT management under one roof',
  E'Payment Terms:\n- 50% advance upon contract signing\n- 50% within 30 days of service commencement\n- AMC payments: Quarterly / Half-yearly / Annual options\n\nContract Duration:\n- Minimum contract period: 12 months\n- Auto-renewal with 30-day prior notice for termination\n\nSupport Coverage:\n- Standard: Monday to Saturday, 9 AM – 7 PM\n- Extended: 24/7 for critical infrastructure (at additional cost)\n\nExclusions:\n- Hardware procurement costs (quoted separately)\n- Third-party software licensing fees\n- Structured cabling & physical infrastructure modifications\n- Damage due to power surges, natural disasters, or misuse\n\nProposal Validity:\n- This proposal is valid for 30 days from the date of issue\n\nConfidentiality:\n- This document is confidential and intended solely for the named recipient.',
  '#0f4c81',
  '#2196f3'
);
