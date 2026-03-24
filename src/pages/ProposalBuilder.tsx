import React, { useState, useEffect } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { useProposals } from '@/hooks/useInvoices';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';
import { useProposalManagement } from '@/hooks/useProposalManagement';
import { useAuth } from '@/contexts/AuthContext';
import { isManagerRole } from '@/types/crm';
import { supabase } from '@/integrations/supabase/client';
import { FileText, Plus, Loader2, Send, CheckCircle, TrendingUp, Link2, Pencil } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import ProposalTable from '@/components/proposals/ProposalTable';
import ProposalFiltersBar from '@/components/proposals/ProposalFilters';
import ProposalBulkActions from '@/components/proposals/ProposalBulkActions';

const TEMPLATE_DEFAULTS: Record<string, { name: string; sections: Record<string, string> }> = {
  standard: {
    name: 'Standard Proposal',
    sections: {
      'Executive Summary': 'We are pleased to present this proposal for your consideration. Our team brings extensive expertise and a proven track record of delivering high-quality solutions tailored to your business needs.',
      'Scope of Work': '• Requirement analysis and discovery\n• Solution design and architecture\n• Development and implementation\n• Testing and quality assurance\n• Deployment and go-live support\n• Post-launch support (30 days)',
      'Timeline': 'Phase 1: Discovery & Planning — 1 week\nPhase 2: Design & Development — 3 weeks\nPhase 3: Testing & QA — 1 week\nPhase 4: Deployment & Handover — 1 week\n\nTotal estimated duration: 6 weeks',
      'Pricing': 'The total investment for this project is outlined below. Payment terms are flexible and can be discussed further.',
      'Terms & Conditions': '• 50% advance payment upon acceptance\n• 50% upon project completion and sign-off\n• Proposal valid for 30 days from the date of issue\n• Any change requests beyond the agreed scope will be quoted separately',
    },
  },
  web_dev: {
    name: 'Web Development',
    sections: {
      'Project Overview': 'This proposal covers the design and development of a modern, responsive web application.',
      'Tech Stack': '• Frontend: React.js / Next.js with TypeScript\n• Styling: Tailwind CSS\n• Backend: Node.js / Supabase\n• Database: PostgreSQL',
      'Features': '• Responsive design\n• User authentication\n• Dashboard with analytics\n• Content management\n• API integrations\n• SEO optimization',
      'Milestones': 'Milestone 1: Design (Week 1-2)\nMilestone 2: Development (Week 3-5)\nMilestone 3: Testing (Week 6-7)\nMilestone 4: Launch (Week 8)',
      'Pricing': 'Development costs are structured per milestone.',
      'Support & Maintenance': '• 30-day warranty\n• Bug fixes included\n• Optional monthly retainer',
    },
  },
  saas: {
    name: 'SaaS Implementation',
    sections: {
      'Business Needs': 'Your organization requires a scalable cloud-based solution to streamline operations.',
      'Solution Overview': '• Cloud-hosted with 99.9% uptime\n• Multi-tenant architecture\n• Real-time dashboards\n• API-first architecture',
      'Implementation Plan': 'Week 1-2: Setup & migration\nWeek 3-4: Configuration\nWeek 5: UAT\nWeek 6: Go-live',
      'Pricing Tiers': 'Starter: Up to 10 users\nProfessional: Up to 50 users\nEnterprise: Unlimited',
      'Terms': '• Annual subscription\n• 30-day free trial\n• Data export anytime',
    },
  },
  marketing: {
    name: 'Marketing Campaign',
    sections: {
      'Objectives': '• Increase brand awareness by 40%\n• Generate 500+ qualified leads per quarter\n• Achieve 15% improvement in conversion rates',
      'Strategy': '• Content marketing\n• Digital advertising\n• Social media engagement\n• Email nurture campaigns',
      'Budget Breakdown': 'Ad Spend: 40%\nContent Creation: 25%\nTools: 10%\nManagement: 25%',
      'KPIs': '• Website traffic\n• Lead generation\n• Cost per lead\n• Social engagement',
      'Timeline': 'Month 1: Setup\nMonth 2-3: Launch\nMonth 4-6: Scale',
    },
  },
  it_services: {
    name: 'IT Infrastructure & AMC Proposal',
    sections: {
      'Executive Summary': 'We are pleased to present this comprehensive IT Infrastructure & Support Services proposal.\n\nThis proposal outlines our approach to delivering reliable, scalable, and secure IT infrastructure management, cloud services, and ongoing technical support tailored to your organization\'s needs.\n\nOur goal is to ensure maximum uptime, optimized performance, and proactive IT management so your team can focus on core business operations.',
      'About Us': 'We are a leading IT services company with extensive experience in managing enterprise IT infrastructure, cloud environments, and end-user support.\n\nKey Strengths:\n- Server & Network Infrastructure Management\n- Cloud Solutions (AWS / Azure / Google Cloud)\n- Cybersecurity & Data Protection\n- 24/7 Helpdesk & Technical Support\n- Annual Maintenance Contracts (AMC)\n\nWith a proven track record of serving businesses across industries, we bring deep technical expertise, certified professionals, and a commitment to service excellence.',
      'Scope of Services': 'A. Server Management\n- Server setup, configuration & hardening\n- 24/7 monitoring & alerting\n- Patch management & OS updates\n- Backup configuration & disaster recovery planning\n\nB. Desktop / End-User Support\n- OS installation, configuration & troubleshooting\n- Software installation & licensing support\n- Peripheral setup (printers, scanners, etc.)\n- Remote & onsite technical support\n\nC. Cloud Services\n- Cloud infrastructure setup (AWS / Azure / Google Cloud)\n- Email setup & migration (Microsoft 365 / Google Workspace)\n- Data migration & cloud backup solutions\n- Cloud cost optimization\n\nD. AMC (Annual Maintenance Contract)\n- Preventive maintenance schedules\n- Scheduled onsite visits (monthly/quarterly)\n- Emergency breakdown support\n- Hardware health checks & replacement coordination\n\nE. IT Support Services\n- Dedicated helpdesk support (phone, email, remote)\n- Ticketing system for issue tracking & resolution\n- SLA-based support with defined response & resolution times\n- Escalation matrix for critical issues',
      'SLA (Service Level Agreement)': '- Response Time: Within 2 hours for critical issues\n- Resolution Time: Within 4–8 hours based on severity\n- Support Hours: 9 AM – 7 PM (Mon–Sat), 24/7 for critical servers\n- Escalation Matrix: L1 → L2 → L3 → Management',
      'Deliverables': '- Monthly system health & performance reports\n- Backup status & recovery test reports\n- Security audit & vulnerability assessment reports\n- Asset inventory & lifecycle management reports',
      'Pricing Structure': 'Option 1: AMC Pricing\n- Per desktop cost\n- Per server cost\n- Monthly / yearly pricing\n\nOption 2: Project Cost\n- Server setup\n- Cloud migration\n- Network setup\n\nIncludes: Subtotal + Tax (GST) + Total Amount',
      'Terms & Conditions': 'Payment Terms:\n- 50% advance upon contract signing\n- 50% within 30 days of service commencement\n- AMC payments: Quarterly / Half-yearly / Annual options\n\nContract Duration:\n- Minimum contract period: 12 months\n- Auto-renewal with 30-day prior notice for termination\n\nSupport Coverage:\n- Standard: Monday to Saturday, 9 AM – 7 PM\n- Extended: 24/7 for critical infrastructure (at additional cost)\n\nExclusions:\n- Hardware procurement costs (quoted separately)\n- Third-party software licensing fees\n- Structured cabling & physical infrastructure modifications\n- Damage due to power surges, natural disasters, or misuse\n\nProposal Validity:\n- This proposal is valid for 30 days from the date of issue',
    },
  },
  hardware: {
    name: 'Hardware & IT Infrastructure Proposal',
    sections: {
      'Executive Summary': 'We are pleased to submit this proposal for the supply, installation, and configuration of IT hardware and infrastructure as per your requirements.\n\nThis proposal covers end-to-end hardware procurement, deployment, and post-installation support to ensure a seamless technology upgrade for your organization.',
      'Hardware Items': '(Use the Hardware Items tab to add itemized pricing with quantities and unit prices)',
      'Scope of Work': '• Hardware procurement & delivery\n• Installation & configuration\n• Network setup & cabling\n• Data migration from existing systems\n• Testing & commissioning\n• User training & handover',
      'Delivery Timeline': 'Week 1: Order placement & procurement\nWeek 2: Delivery & inventory verification\nWeek 3: Installation & configuration\nWeek 4: Testing, training & handover',
      'Warranty & Support': '• Standard manufacturer warranty on all hardware\n• 1-year onsite support included\n• Extended warranty options available\n• Replacement SLA: 24–48 hours for critical components',
      'Installation Scope': '• Physical installation of all hardware\n• OS installation & configuration\n• Network integration & IP configuration\n• Peripheral setup (printers, scanners, etc.)\n• Security hardening & antivirus deployment',
      'Terms & Conditions': 'Payment Terms:\n- 50% advance on order confirmation\n- 40% on delivery & installation\n- 10% after testing & handover\n\nValidity: 15 days from date of proposal\n\nExclusions:\n- Electrical wiring & power points\n- Furniture & physical workspace modifications\n- Third-party software licenses (unless specified)',
    },
  },
};

const ProposalBuilder: React.FC = () => {
  const { proposals, isLoading, createProposal, updateProposalStatus, updateProposal } = useProposals();
  const { companyInfo } = useOrganizationSettings();
  const { user, role } = useAuth();
  const isManager = isManagerRole(role);
  const mgmt = useProposalManagement(proposals);

  const [showCreate, setShowCreate] = useState(false);
  const [editingProposal, setEditingProposal] = useState<any>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState('standard');
  const [linkType, setLinkType] = useState<'none' | 'lead' | 'deal'>('none');
  const [form, setForm] = useState({
    closure_id: '', lead_id: '', title: '', amount: '', currency: 'INR',
    clientName: '', clientCompany: '', clientEmail: '', clientPhone: '', clientAddress: '',
    taxMode: 'exclusive' as 'exclusive' | 'inclusive',
    taxRate: '18',
    sections: { ...TEMPLATE_DEFAULTS.standard.sections },
  });

  // Fetch deals (RLS already filters by tenant; for non-managers we further filter)
  const { data: deals = [] } = useQuery({
    queryKey: ['deals-for-proposals'],
    queryFn: async () => {
      const { data } = await supabase
        .from('closures')
        .select('id, deal_number, business_name, amount, client_email, mobile')
        .eq('is_archived', false)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(100);
      return data || [];
    },
  });

  // Fetch leads for linking
  const { data: leads = [] } = useQuery({
    queryKey: ['leads-for-proposals'],
    queryFn: async () => {
      const { data } = await supabase
        .from('leads')
        .select('id, lead_number, business_name, contact_person, email, mobile, city')
        .is('deleted_at', null)
        .eq('is_archived', false)
        .order('created_at', { ascending: false })
        .limit(200);
      return data || [];
    },
  });

  useEffect(() => {
    const tmpl = TEMPLATE_DEFAULTS[selectedTemplate];
    if (tmpl) setForm(prev => ({ ...prev, sections: { ...tmpl.sections } }));
  }, [selectedTemplate]);

  const handleLinkTypeChange = (type: string) => {
    setLinkType(type as 'none' | 'lead' | 'deal');
    setForm(prev => ({ ...prev, closure_id: '', lead_id: '' }));
  };

  const handleDealChange = (dealId: string) => {
    setForm(prev => ({ ...prev, closure_id: dealId === 'none' ? '' : dealId, lead_id: '' }));
    if (dealId !== 'none') {
      const deal = deals.find((d: any) => d.id === dealId);
      if (deal) {
        setForm(prev => ({
          ...prev, closure_id: dealId,
          clientCompany: (deal as any).business_name || prev.clientCompany,
          clientEmail: (deal as any).client_email || prev.clientEmail,
          clientPhone: (deal as any).mobile || prev.clientPhone,
          amount: String((deal as any).amount || prev.amount),
        }));
      }
    }
  };

  const handleLeadChange = (leadId: string) => {
    setForm(prev => ({ ...prev, lead_id: leadId === 'none' ? '' : leadId, closure_id: '' }));
    if (leadId !== 'none') {
      const lead = leads.find((l: any) => l.id === leadId);
      if (lead) {
        setForm(prev => ({
          ...prev, lead_id: leadId,
          clientCompany: (lead as any).business_name || prev.clientCompany,
          clientName: (lead as any).contact_person || prev.clientName,
          clientEmail: (lead as any).email || prev.clientEmail,
          clientPhone: (lead as any).mobile || prev.clientPhone,
          clientAddress: (lead as any).city || prev.clientAddress,
        }));
      }
    }
  };

  // Tax calculations
  const rawAmount = Number(form.amount) || 0;
  const taxRate = Math.max(0, Math.min(100, Number(form.taxRate) || 0));
  const taxCalc = (() => {
    if (form.taxMode === 'inclusive') {
      const subtotal = Math.round((rawAmount / (1 + taxRate / 100)) * 100) / 100;
      const taxAmount = Math.round((rawAmount - subtotal) * 100) / 100;
      return { subtotal, taxAmount, total: rawAmount };
    }
    const taxAmount = Math.round((rawAmount * (taxRate / 100)) * 100) / 100;
    const total = Math.round((rawAmount + taxAmount) * 100) / 100;
    return { subtotal: rawAmount, taxAmount, total };
  })();

  const handleCreate = async () => {
    const insertData: any = {
      title: form.title,
      amount: taxCalc.total,
      subtotal: taxCalc.subtotal,
      tax_rate: taxRate,
      tax_mode: form.taxMode,
      tax_amount: taxCalc.taxAmount,
      currency: form.currency,
      content: {
        template: selectedTemplate,
        sections: form.sections,
        client: { name: form.clientName, company: form.clientCompany, email: form.clientEmail, phone: form.clientPhone, address: form.clientAddress },
        linked_type: linkType !== 'none' ? linkType : undefined,
        tax_mode: form.taxMode,
        tax_rate: taxRate,
        subtotal: taxCalc.subtotal,
        tax_amount: taxCalc.taxAmount,
        total: taxCalc.total,
      },
    };
    if (form.closure_id) insertData.closure_id = form.closure_id;
    if (form.lead_id) insertData.lead_id = form.lead_id;

    await createProposal.mutateAsync(insertData);
    setShowCreate(false);
    setForm({ closure_id: '', lead_id: '', title: '', amount: '', currency: 'INR', clientName: '', clientCompany: '', clientEmail: '', clientPhone: '', clientAddress: '', taxMode: 'exclusive', taxRate: '18', sections: { ...TEMPLATE_DEFAULTS.standard.sections } });
    setSelectedTemplate('standard');
    setLinkType('none');
  };

  // Edit proposal handler
  const handleEditOpen = (proposal: any) => {
    const content = proposal.content || {};
    const client = content.client || {};
    const tmplKey = content.template || 'standard';
    setEditingProposal(proposal);
    setSelectedTemplate(tmplKey);
    setLinkType(content.linked_type || (proposal.lead_id ? 'lead' : proposal.closure_id ? 'deal' : 'none'));
    setForm({
      closure_id: proposal.closure_id || '',
      lead_id: proposal.lead_id || '',
      title: proposal.title || '',
      amount: String(content.tax_mode === 'inclusive' ? (content.total || proposal.amount) : (content.subtotal || proposal.amount)),
      currency: proposal.currency || 'INR',
      clientName: client.name || '',
      clientCompany: client.company || '',
      clientEmail: client.email || '',
      clientPhone: client.phone || '',
      clientAddress: client.address || '',
      taxMode: (content.tax_mode || 'exclusive') as 'exclusive' | 'inclusive',
      taxRate: String(content.tax_rate ?? 18),
      sections: content.sections || { ...TEMPLATE_DEFAULTS[tmplKey]?.sections || {} },
    });
    setShowEdit(true);
  };

  const handleEditSave = async () => {
    if (!editingProposal) return;
    const updateData: any = {
      id: editingProposal.id,
      title: form.title,
      amount: taxCalc.total,
      subtotal: taxCalc.subtotal,
      tax_rate: taxRate,
      tax_mode: form.taxMode,
      tax_amount: taxCalc.taxAmount,
      currency: form.currency,
      content: {
        template: selectedTemplate,
        sections: form.sections,
        client: { name: form.clientName, company: form.clientCompany, email: form.clientEmail, phone: form.clientPhone, address: form.clientAddress },
        linked_type: linkType !== 'none' ? linkType : undefined,
        tax_mode: form.taxMode,
        tax_rate: taxRate,
        subtotal: taxCalc.subtotal,
        tax_amount: taxCalc.taxAmount,
        total: taxCalc.total,
      },
    };
    if (form.closure_id) updateData.closure_id = form.closure_id;
    else updateData.closure_id = null;
    if (form.lead_id) updateData.lead_id = form.lead_id;
    else updateData.lead_id = null;

    await updateProposal.mutateAsync(updateData);
    setShowEdit(false);
    setEditingProposal(null);
  };

  const sectionKeys = Object.keys(TEMPLATE_DEFAULTS[selectedTemplate]?.sections || {});
  const editSectionKeys = showEdit && editingProposal ? Object.keys(form.sections) : sectionKeys;
  const { stats } = mgmt;

  return (
    <MainLayout>
      <div className="p-4 md:p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <FileText className="h-6 w-6 text-primary" /> Proposal Builder
            </h1>
            <p className="text-muted-foreground text-sm">
              Create, manage and send professional proposals
              {!isManager && <span className="ml-1 text-xs">(Showing your proposals only)</span>}
            </p>
          </div>
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-1" /> New Proposal</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Proposal</DialogTitle>
                <DialogDescription>Fill in proposal details and select a template to get started.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Proposal Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="CRM Implementation Proposal" /></div>
                  <div><Label>Template</Label>
                    <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{Object.entries(TEMPLATE_DEFAULTS).map(([id, t]) => (<SelectItem key={id} value={id}>{t.name}</SelectItem>))}</SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Link To Section */}
                <div className="border border-border rounded-lg p-3 space-y-3">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                    <Link2 className="h-4 w-4" /> Link Proposal To
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label className="text-xs">Link Type</Label>
                      <Select value={linkType} onValueChange={handleLinkTypeChange}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No Link</SelectItem>
                          <SelectItem value="lead">Lead</SelectItem>
                          <SelectItem value="deal">Deal</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {linkType === 'deal' && (
                      <div className="col-span-2">
                        <Label className="text-xs">Select Deal</Label>
                        <Select value={form.closure_id || 'none'} onValueChange={handleDealChange}>
                          <SelectTrigger><SelectValue placeholder="Choose a deal..." /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">— Select —</SelectItem>
                            {deals.map((d: any) => (
                              <SelectItem key={d.id} value={d.id}>{d.business_name} {d.deal_number ? `(#${d.deal_number})` : ''}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    {linkType === 'lead' && (
                      <div className="col-span-2">
                        <Label className="text-xs">Select Lead</Label>
                        <Select value={form.lead_id || 'none'} onValueChange={handleLeadChange}>
                          <SelectTrigger><SelectValue placeholder="Choose a lead..." /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">— Select —</SelectItem>
                            {leads.map((l: any) => (
                              <SelectItem key={l.id} value={l.id}>{l.business_name} {l.lead_number ? `(#${l.lead_number})` : ''}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div><Label>{form.taxMode === 'inclusive' ? 'Total Amount (Tax Inclusive) *' : 'Subtotal (Before Tax) *'}</Label><Input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="100000" /></div>
                  <div><Label>Currency</Label>
                    <Select value={form.currency} onValueChange={v => setForm(p => ({ ...p, currency: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INR">INR (₹)</SelectItem><SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="EUR">EUR (€)</SelectItem><SelectItem value="GBP">GBP (£)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Tax Mode & Rate */}
                <div className="border border-border rounded-lg p-3 space-y-3">
                  <p className="text-sm font-medium text-muted-foreground">Tax Configuration</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Tax Mode</Label>
                      <Select value={form.taxMode} onValueChange={(v: 'exclusive' | 'inclusive') => setForm(p => ({ ...p, taxMode: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="exclusive">Exclusive (Add tax on top)</SelectItem>
                          <SelectItem value="inclusive">Inclusive (Tax included in amount)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">Tax Rate (%)</Label>
                      <Input type="number" min="0" max="100" value={form.taxRate} onChange={e => setForm(p => ({ ...p, taxRate: e.target.value }))} placeholder="18" />
                    </div>
                  </div>
                  {/* Real-time calculation preview */}
                  {rawAmount > 0 && (
                    <div className="bg-muted/50 rounded-md p-3 space-y-1.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span className="font-medium tabular-nums">{form.currency === 'INR' ? '₹' : form.currency === 'USD' ? '$' : form.currency === 'EUR' ? '€' : '£'}{taxCalc.subtotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Tax ({taxRate}%{form.taxMode === 'inclusive' ? ' incl.' : ''})</span>
                        <span className="font-medium tabular-nums">{form.currency === 'INR' ? '₹' : form.currency === 'USD' ? '$' : form.currency === 'EUR' ? '€' : '£'}{taxCalc.taxAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between border-t border-border pt-1.5">
                        <span className="font-semibold">Grand Total</span>
                        <span className="font-bold tabular-nums">{form.currency === 'INR' ? '₹' : form.currency === 'USD' ? '$' : form.currency === 'EUR' ? '€' : '£'}{taxCalc.total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border border-border rounded-lg p-3 space-y-3">
                  <p className="text-sm font-medium text-muted-foreground">Client Details</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label className="text-xs">Contact Person</Label><Input value={form.clientName} onChange={e => setForm(p => ({ ...p, clientName: e.target.value }))} placeholder="John Doe" /></div>
                    <div><Label className="text-xs">Company Name</Label><Input value={form.clientCompany} onChange={e => setForm(p => ({ ...p, clientCompany: e.target.value }))} placeholder="Acme Corp" /></div>
                    <div><Label className="text-xs">Email</Label><Input value={form.clientEmail} onChange={e => setForm(p => ({ ...p, clientEmail: e.target.value }))} placeholder="john@acme.com" /></div>
                    <div><Label className="text-xs">Phone</Label><Input value={form.clientPhone} onChange={e => setForm(p => ({ ...p, clientPhone: e.target.value }))} placeholder="+91 98765 43210" /></div>
                  </div>
                  <div><Label className="text-xs">Address</Label><Input value={form.clientAddress} onChange={e => setForm(p => ({ ...p, clientAddress: e.target.value }))} placeholder="123 Business Park, City" /></div>
                </div>
                <div className="border border-border rounded-lg p-3 space-y-4">
                  <p className="text-sm font-medium text-muted-foreground">Proposal Sections</p>
                  {sectionKeys.map(section => (
                    <div key={section}><Label className="text-sm">{section}</Label>
                      <Textarea rows={4} value={form.sections[section] || ''} onChange={e => setForm(p => ({ ...p, sections: { ...p.sections, [section]: e.target.value } }))} placeholder={`Enter ${section.toLowerCase()} details...`} />
                    </div>
                  ))}
                </div>
                <Button onClick={handleCreate} disabled={!form.title || !form.amount || createProposal.isPending} className="w-full">
                  {createProposal.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Create Proposal
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Dashboard */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card><CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><FileText className="h-5 w-5 text-primary" /></div>
            <div><p className="text-xs text-muted-foreground">Total</p><p className="text-2xl font-bold">{stats.total}</p></div>
          </CardContent></Card>
          <Card><CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center"><FileText className="h-5 w-5 text-muted-foreground" /></div>
            <div><p className="text-xs text-muted-foreground">Draft</p><p className="text-2xl font-bold">{stats.draft}</p></div>
          </CardContent></Card>
          <Card><CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><Send className="h-5 w-5 text-primary" /></div>
            <div><p className="text-xs text-muted-foreground">Sent</p><p className="text-2xl font-bold">{stats.sent}</p></div>
          </CardContent></Card>
          <Card><CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><CheckCircle className="h-5 w-5 text-primary" /></div>
            <div><p className="text-xs text-muted-foreground">Accepted</p><p className="text-2xl font-bold">{stats.accepted}</p></div>
          </CardContent></Card>
          <Card className="md:col-span-1 col-span-2"><CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><TrendingUp className="h-5 w-5 text-primary" /></div>
            <div><p className="text-xs text-muted-foreground">Accepted Revenue</p><p className="text-xl font-bold">₹{stats.acceptedRevenue.toLocaleString()}</p></div>
          </CardContent></Card>
        </div>

        {/* Filters */}
        <ProposalFiltersBar
          filters={mgmt.filters}
          onFiltersChange={mgmt.setFilters}
          resultCount={mgmt.sorted.length}
          totalCount={proposals.length}
        />

        {/* Bulk Actions */}
        <ProposalBulkActions
          count={mgmt.selectedIds.size}
          onClear={mgmt.clearSelection}
          onDelete={() => mgmt.bulkDelete.mutate(Array.from(mgmt.selectedIds))}
          onUpdateStatus={(status) => mgmt.bulkUpdateStatus.mutate({ ids: Array.from(mgmt.selectedIds), status })}
          isDeleting={mgmt.bulkDelete.isPending}
          isUpdating={mgmt.bulkUpdateStatus.isPending}
        />

        {/* Table */}
        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
        ) : (
          <Card>
            <ProposalTable
              proposals={mgmt.sorted}
              selectedIds={mgmt.selectedIds}
              onToggleSelect={mgmt.toggleSelect}
              onToggleSelectAll={mgmt.toggleSelectAll}
              sortField={mgmt.sortField}
              sortDir={mgmt.sortDir}
              onToggleSort={mgmt.toggleSort}
              onStatusChange={(id, status) => updateProposalStatus.mutate({ id, status })}
              onDuplicate={(p) => mgmt.duplicateProposal.mutate(p)}
              onDelete={(id) => mgmt.deleteProposal.mutate(id)}
              onEdit={handleEditOpen}
              companyInfo={companyInfo}
            />
          </Card>
        )}

        {/* Edit Proposal Dialog */}
        <Dialog open={showEdit} onOpenChange={(open) => { setShowEdit(open); if (!open) setEditingProposal(null); }}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><Pencil className="h-4 w-4" /> Edit Proposal</DialogTitle>
              <DialogDescription>Update proposal details and content.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Proposal Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} /></div>
                <div><Label>Template</Label>
                  <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(TEMPLATE_DEFAULTS).map(([id, t]) => (<SelectItem key={id} value={id}>{t.name}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
              </div>

              {/* Link To */}
              <div className="border border-border rounded-lg p-3 space-y-3">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5"><Link2 className="h-4 w-4" /> Link Proposal To</p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs">Link Type</Label>
                    <Select value={linkType} onValueChange={handleLinkTypeChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Link</SelectItem>
                        <SelectItem value="lead">Lead</SelectItem>
                        <SelectItem value="deal">Deal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {linkType === 'deal' && (
                    <div className="col-span-2">
                      <Label className="text-xs">Select Deal</Label>
                      <Select value={form.closure_id || 'none'} onValueChange={handleDealChange}>
                        <SelectTrigger><SelectValue placeholder="Choose a deal..." /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">— Select —</SelectItem>
                          {deals.map((d: any) => (<SelectItem key={d.id} value={d.id}>{d.business_name} {d.deal_number ? `(#${d.deal_number})` : ''}</SelectItem>))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  {linkType === 'lead' && (
                    <div className="col-span-2">
                      <Label className="text-xs">Select Lead</Label>
                      <Select value={form.lead_id || 'none'} onValueChange={handleLeadChange}>
                        <SelectTrigger><SelectValue placeholder="Choose a lead..." /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">— Select —</SelectItem>
                          {leads.map((l: any) => (<SelectItem key={l.id} value={l.id}>{l.business_name} {l.lead_number ? `(#${l.lead_number})` : ''}</SelectItem>))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div><Label>{form.taxMode === 'inclusive' ? 'Total Amount (Tax Inclusive) *' : 'Subtotal (Before Tax) *'}</Label><Input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} /></div>
                <div><Label>Currency</Label>
                  <Select value={form.currency} onValueChange={v => setForm(p => ({ ...p, currency: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INR">INR (₹)</SelectItem><SelectItem value="USD">USD ($)</SelectItem>
                      <SelectItem value="EUR">EUR (€)</SelectItem><SelectItem value="GBP">GBP (£)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Tax Config */}
              <div className="border border-border rounded-lg p-3 space-y-3">
                <p className="text-sm font-medium text-muted-foreground">Tax Configuration</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Tax Mode</Label>
                    <Select value={form.taxMode} onValueChange={(v: 'exclusive' | 'inclusive') => setForm(p => ({ ...p, taxMode: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="exclusive">Exclusive (Add tax on top)</SelectItem>
                        <SelectItem value="inclusive">Inclusive (Tax included)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Tax Rate (%)</Label>
                    <Input type="number" min="0" max="100" value={form.taxRate} onChange={e => setForm(p => ({ ...p, taxRate: e.target.value }))} />
                  </div>
                </div>
                {rawAmount > 0 && (
                  <div className="bg-muted/50 rounded-md p-3 space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium tabular-nums">{form.currency === 'INR' ? '₹' : form.currency === 'USD' ? '$' : form.currency === 'EUR' ? '€' : '£'}{taxCalc.subtotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Tax ({taxRate}%{form.taxMode === 'inclusive' ? ' incl.' : ''})</span>
                      <span className="font-medium tabular-nums">{form.currency === 'INR' ? '₹' : form.currency === 'USD' ? '$' : form.currency === 'EUR' ? '€' : '£'}{taxCalc.taxAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between border-t border-border pt-1.5">
                      <span className="font-semibold">Grand Total</span>
                      <span className="font-bold tabular-nums">{form.currency === 'INR' ? '₹' : form.currency === 'USD' ? '$' : form.currency === 'EUR' ? '€' : '£'}{taxCalc.total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Client Details */}
              <div className="border border-border rounded-lg p-3 space-y-3">
                <p className="text-sm font-medium text-muted-foreground">Client Details</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Contact Person</Label><Input value={form.clientName} onChange={e => setForm(p => ({ ...p, clientName: e.target.value }))} /></div>
                  <div><Label className="text-xs">Company Name</Label><Input value={form.clientCompany} onChange={e => setForm(p => ({ ...p, clientCompany: e.target.value }))} /></div>
                  <div><Label className="text-xs">Email</Label><Input value={form.clientEmail} onChange={e => setForm(p => ({ ...p, clientEmail: e.target.value }))} /></div>
                  <div><Label className="text-xs">Phone</Label><Input value={form.clientPhone} onChange={e => setForm(p => ({ ...p, clientPhone: e.target.value }))} /></div>
                </div>
                <div><Label className="text-xs">Address</Label><Input value={form.clientAddress} onChange={e => setForm(p => ({ ...p, clientAddress: e.target.value }))} /></div>
              </div>

              {/* Sections */}
              <div className="border border-border rounded-lg p-3 space-y-4">
                <p className="text-sm font-medium text-muted-foreground">Proposal Sections</p>
                {editSectionKeys.map(section => (
                  <div key={section}><Label className="text-sm">{section}</Label>
                    <Textarea rows={4} value={form.sections[section] || ''} onChange={e => setForm(p => ({ ...p, sections: { ...p.sections, [section]: e.target.value } }))} />
                  </div>
                ))}
              </div>

              <Button onClick={handleEditSave} disabled={!form.title || !form.amount || updateProposal.isPending} className="w-full">
                {updateProposal.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />} Save Changes
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default ProposalBuilder;
