import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { useProposals } from '@/hooks/useInvoices';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';
import { useProposalManagement } from '@/hooks/useProposalManagement';
import { useAuth } from '@/contexts/AuthContext';
import { isManagerRole } from '@/types/crm';
import { supabase } from '@/integrations/supabase/client';
import {
  FileText, Plus, Loader2, Send, CheckCircle, TrendingUp, Link2, Pencil, Eye, X, ArrowLeft, PanelRightOpen, PanelRightClose
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import ProposalTable from '@/components/proposals/ProposalTable';
import ProposalFiltersBar from '@/components/proposals/ProposalFilters';
import ProposalBulkActions from '@/components/proposals/ProposalBulkActions';
import RichTextEditor from '@/components/proposals/RichTextEditor';
import ProposalLineItemsEditor, {
  type ProposalLineItem as EnhancedLineItem,
  calculateProposalLineItemTotals,
} from '@/components/proposals/ProposalLineItemsEditor';
import TMResourceEditor, { type TMResource, calculateTMTotals } from '@/components/proposals/TMResourceEditor';
import ProposalLivePreview from '@/components/proposals/ProposalLivePreview';
import ProposalApprovalWorkflow from '@/components/proposals/ProposalApprovalWorkflow';
import ProposalESignature from '@/components/proposals/ProposalESignature';
import ProposalMultiCurrency from '@/components/proposals/ProposalMultiCurrency';
import ProposalDiscountMargin from '@/components/proposals/ProposalDiscountMargin';
import InsertCostSheetDialog from '@/components/pricing-engine/InsertCostSheetDialog';
import { Sparkles } from 'lucide-react';
import ProposalAuditLog from '@/components/proposals/ProposalAuditLog';
import ProposalDetailView from '@/components/proposals/ProposalDetailView';

const TEMPLATE_DEFAULTS: Record<string, { name: string; sections: Record<string, string> }> = {
  standard: {
    name: 'Standard Proposal',
    sections: {
      'Executive Summary': '<p>We are pleased to present this proposal for your consideration. Our team brings extensive expertise and a proven track record of delivering high-quality solutions tailored to your business needs.</p>',
      'Scope of Work': '<ul><li>Requirement analysis and discovery</li><li>Solution design and architecture</li><li>Development and implementation</li><li>Testing and quality assurance</li><li>Deployment and go-live support</li><li>Post-launch support (30 days)</li></ul>',
      'Timeline': '<p><strong>Phase 1:</strong> Discovery &amp; Planning — 1 week</p><p><strong>Phase 2:</strong> Design &amp; Development — 3 weeks</p><p><strong>Phase 3:</strong> Testing &amp; QA — 1 week</p><p><strong>Phase 4:</strong> Deployment &amp; Handover — 1 week</p>',
      'Terms & Conditions': '<ul><li>50% advance payment upon acceptance</li><li>50% upon project completion and sign-off</li><li>Proposal valid for 30 days from the date of issue</li><li>Any change requests beyond the agreed scope will be quoted separately</li></ul>',
    },
  },
  it_services: {
    name: 'IT Services & AMC',
    sections: {
      'Executive Summary': '<p>We are pleased to present this comprehensive IT Infrastructure &amp; Support Services proposal.</p><p>This proposal outlines our approach to delivering reliable, scalable, and secure IT infrastructure management, cloud services, and ongoing technical support tailored to your organization\'s needs.</p>',
      'Scope of Services': '<h3>A. Server Management</h3><ul><li>Server setup, configuration &amp; hardening</li><li>24/7 monitoring &amp; alerting</li><li>Patch management &amp; OS updates</li><li>Backup configuration &amp; disaster recovery planning</li></ul><h3>B. Desktop / End-User Support</h3><ul><li>OS installation, configuration &amp; troubleshooting</li><li>Software installation &amp; licensing support</li><li>Remote &amp; onsite technical support</li></ul><h3>C. Cloud Services</h3><ul><li>Cloud infrastructure setup (AWS / Azure / Google Cloud)</li><li>Email setup &amp; migration</li><li>Data migration &amp; cloud backup solutions</li></ul>',
      'SLA Terms': '<ul><li><strong>Response Time:</strong> Within 2 hours for critical issues</li><li><strong>Resolution Time:</strong> Within 4–8 hours based on severity</li><li><strong>Support Hours:</strong> 9 AM – 7 PM (Mon–Sat), 24/7 for critical servers</li></ul>',
      'Terms & Conditions': '<ul><li>50% advance upon contract signing</li><li>50% within 30 days of service commencement</li><li>Minimum contract period: 12 months</li><li>Auto-renewal with 30-day prior notice for termination</li></ul>',
    },
  },
  hardware: {
    name: 'Hardware & IT Infrastructure',
    sections: {
      'Executive Summary': '<p>We are pleased to submit this proposal for the supply, installation, and configuration of IT hardware and infrastructure as per your requirements.</p>',
      'Scope of Work': '<ul><li>Hardware procurement &amp; delivery</li><li>Installation &amp; configuration</li><li>Network setup &amp; cabling</li><li>Data migration from existing systems</li><li>Testing &amp; commissioning</li><li>User training &amp; handover</li></ul>',
      'Warranty & Support': '<ul><li>Standard manufacturer warranty on all hardware</li><li>1-year onsite support included</li><li>Extended warranty options available</li><li>Replacement SLA: 24–48 hours for critical components</li></ul>',
      'Terms & Conditions': '<ul><li>50% advance on order confirmation</li><li>40% on delivery &amp; installation</li><li>10% after testing &amp; handover</li><li>Validity: 15 days from date of proposal</li></ul>',
    },
  },
  web_dev: {
    name: 'Web Development',
    sections: {
      'Project Overview': '<p>This proposal covers the design and development of a modern, responsive web application.</p>',
      'Tech Stack': '<ul><li><strong>Frontend:</strong> React.js / Next.js with TypeScript</li><li><strong>Styling:</strong> Tailwind CSS</li><li><strong>Backend:</strong> Node.js / Supabase</li><li><strong>Database:</strong> PostgreSQL</li></ul>',
      'Features': '<ul><li>Responsive design</li><li>User authentication</li><li>Dashboard with analytics</li><li>Content management</li><li>API integrations</li><li>SEO optimization</li></ul>',
      'Terms & Conditions': '<ul><li>Payment in 3 milestones</li><li>30-day warranty post launch</li><li>Bug fixes included in warranty period</li></ul>',
    },
  },
  marketing: {
    name: 'Marketing Campaign',
    sections: {
      'Objectives': '<ul><li>Increase brand awareness by 40%</li><li>Generate 500+ qualified leads per quarter</li><li>Achieve 15% improvement in conversion rates</li></ul>',
      'Strategy': '<ul><li>Content marketing</li><li>Digital advertising</li><li>Social media engagement</li><li>Email nurture campaigns</li></ul>',
      'KPIs': '<ul><li>Website traffic</li><li>Lead generation</li><li>Cost per lead</li><li>Social engagement</li></ul>',
      'Terms & Conditions': '<ul><li>Monthly retainer model</li><li>Performance review every 30 days</li><li>30-day notice period for termination</li></ul>',
    },
  },
  saas: {
    name: 'SaaS Implementation',
    sections: {
      'Business Needs': '<p>Your organization requires a scalable cloud-based solution to streamline operations.</p>',
      'Solution Overview': '<ul><li>Cloud-hosted with 99.9% uptime</li><li>Multi-tenant architecture</li><li>Real-time dashboards</li><li>API-first architecture</li></ul>',
      'Implementation Plan': '<p><strong>Week 1-2:</strong> Setup &amp; migration</p><p><strong>Week 3-4:</strong> Configuration</p><p><strong>Week 5:</strong> UAT</p><p><strong>Week 6:</strong> Go-live</p>',
      'Terms': '<ul><li>Annual subscription</li><li>30-day free trial</li><li>Data export anytime</li></ul>',
    },
  },
  time_material: {
    name: 'Time & Material (T&M)',
    sections: {
      'Project Overview': '<p>This Time &amp; Material proposal outlines our engagement model for delivering flexible, resource-based services. Billing is based on actual effort and resource allocation.</p>',
      'Engagement Model': '<ul><li><strong>Billing:</strong> Based on actual hours/days worked</li><li><strong>Invoicing:</strong> Monthly cycle with detailed timesheets</li><li><strong>Resource Allocation:</strong> Dedicated resources as per the rate card below</li><li><strong>Reporting:</strong> Weekly progress reports &amp; timesheet summaries</li></ul>',
      'Assumptions': '<ul><li>Scope may evolve based on project needs</li><li>Billing is based on actual effort logged</li><li>Client approval required for scope changes</li><li>Resources can be scaled up/down with 2-week notice</li><li>Working hours: 9 AM – 6 PM (Mon–Fri)</li></ul>',
      'Terms & Conditions': '<ul><li>Payment due within 15 days of invoice</li><li>Monthly invoicing based on timesheets</li><li>30-day notice period for contract termination</li><li>All work products are client IP upon payment</li><li>Confidentiality &amp; NDA applicable</li></ul>',
    },
  },
  blank: {
    name: 'Blank / Freeform',
    sections: {
      'Section 1': '',
    },
  },
};

// ─── BUILDER VIEW ──────────────────────────
interface BuilderProps {
  mode: 'create' | 'edit';
  initialData?: any;
  onSave: (data: any) => Promise<void>;
  onCancel: () => void;
  isSaving: boolean;
  deals: any[];
  leads: any[];
  companyInfo: any;
}

const ProposalBuilderView: React.FC<BuilderProps> = ({
  mode, initialData, onSave, onCancel, isSaving, deals, leads, companyInfo,
}) => {
  const content = initialData?.content || {};
  const client = content.client || {};
  const tmplKey = content.template || 'standard';

  const [selectedTemplate, setSelectedTemplate] = useState(mode === 'edit' ? tmplKey : 'standard');
  const [linkType, setLinkType] = useState<'none' | 'lead' | 'deal'>(
    content.linked_type || (initialData?.lead_id ? 'lead' : initialData?.closure_id ? 'deal' : 'none')
  );
  const [form, setForm] = useState({
    closure_id: initialData?.closure_id || '',
    lead_id: initialData?.lead_id || '',
    title: initialData?.title || '',
    amount: String(content.tax_mode === 'inclusive' ? (content.total || initialData?.amount || '') : (content.subtotal || initialData?.amount || '')),
    currency: initialData?.currency || 'INR',
    baseCurrency: initialData?.base_currency || 'INR',
    clientName: client.name || '',
    clientCompany: client.company || '',
    clientEmail: client.email || '',
    clientPhone: client.phone || '',
    clientAddress: client.address || '',
    taxMode: (content.tax_mode || 'exclusive') as 'exclusive' | 'inclusive',
    taxRate: String(content.tax_rate ?? 18),
    sections: content.sections || { ...TEMPLATE_DEFAULTS.standard.sections },
    discountType: (initialData?.discount_type || 'fixed') as 'fixed' | 'percent',
    discountValue: initialData?.discount_value || 0,
    marginPercent: initialData?.margin_percent || null,
    exchangeRate: initialData?.exchange_rate || null,
    approvalStatus: initialData?.approval_status || 'draft',
    esignStatus: initialData?.esign_status || 'none',
  });
  const [lineItems, setLineItems] = useState<EnhancedLineItem[]>(content.line_items || []);
  const [discountAmount, setDiscountAmount] = useState(content.discount_amount || 0);
  const [activeTab, setActiveTab] = useState('details');
  const [insertCostSheetOpen, setInsertCostSheetOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [proposalType, setProposalType] = useState<'fixed_price' | 'time_material'>(content.proposal_type || 'fixed_price');
  const [tmResources, setTmResources] = useState<TMResource[]>(content.tm_resources || []);
  const [billingType, setBillingType] = useState(content.billing_type || 'hourly');
  const [paymentFrequency, setPaymentFrequency] = useState(content.payment_frequency || 'monthly');
  const [engagementNotes, setEngagementNotes] = useState(content.engagement_notes || '');
  const [assumptions, setAssumptions] = useState(content.assumptions || '');
  const [tmDiscountAmount, setTmDiscountAmount] = useState(content.tm_discount_amount || 0);
  const [tmTaxRate, setTmTaxRate] = useState(content.tm_tax_rate ?? 18);
  const isTM = proposalType === 'time_material';
  const isBlank = selectedTemplate === 'blank';

  useEffect(() => {
    if (mode === 'create') {
      const tmpl = TEMPLATE_DEFAULTS[selectedTemplate];
      if (tmpl) setForm(prev => ({ ...prev, sections: { ...tmpl.sections } }));
    }
  }, [selectedTemplate, mode]);

  const handleProposalTypeChange = (type: 'fixed_price' | 'time_material') => {
    setProposalType(type);
    if (type === 'time_material' && selectedTemplate !== 'time_material') {
      setSelectedTemplate('time_material');
    } else if (type === 'fixed_price' && selectedTemplate === 'time_material') {
      setSelectedTemplate('standard');
    }
  };

  const handleLinkChange = (type: string) => {
    setLinkType(type as any);
    setForm(prev => ({ ...prev, closure_id: '', lead_id: '' }));
  };

  const handleDealSelect = (dealId: string) => {
    if (dealId === 'none') { setForm(p => ({ ...p, closure_id: '' })); return; }
    const deal = deals.find((d: any) => d.id === dealId);
    if (deal) {
      setForm(p => ({
        ...p, closure_id: dealId,
        clientCompany: deal.business_name || p.clientCompany,
        clientEmail: deal.client_email || p.clientEmail,
        clientPhone: deal.mobile || p.clientPhone,
        amount: String(deal.amount || p.amount),
      }));
    }
  };

  const handleLeadSelect = (leadId: string) => {
    if (leadId === 'none') { setForm(p => ({ ...p, lead_id: '' })); return; }
    const lead = leads.find((l: any) => l.id === leadId);
    if (lead) {
      setForm(p => ({
        ...p, lead_id: leadId,
        clientCompany: lead.business_name || p.clientCompany,
        clientName: lead.contact_person || p.clientName,
        clientEmail: lead.email || p.clientEmail,
        clientPhone: lead.mobile || p.clientPhone,
        clientAddress: lead.city || p.clientAddress,
      }));
    }
  };

  const rawAmount = Number(form.amount) || 0;
  const taxRate = Math.max(0, Math.min(100, Number(form.taxRate) || 0));
  const hasLineItems = lineItems.length > 0;
  const lineCalc = useMemo(() => calculateProposalLineItemTotals(lineItems, discountAmount), [lineItems, discountAmount]);

  const taxCalc = useMemo(() => {
    if (hasLineItems) {
      return { subtotal: lineCalc.subtotal, taxAmount: lineCalc.totalTax, total: lineCalc.grandTotal };
    }
    if (form.taxMode === 'inclusive') {
      const subtotal = Math.round((rawAmount / (1 + taxRate / 100)) * 100) / 100;
      const taxAmount = Math.round((rawAmount - subtotal) * 100) / 100;
      return { subtotal, taxAmount, total: rawAmount };
    }
    const taxAmount = Math.round((rawAmount * (taxRate / 100)) * 100) / 100;
    return { subtotal: rawAmount, taxAmount, total: Math.round((rawAmount + taxAmount) * 100) / 100 };
  }, [rawAmount, taxRate, form.taxMode, hasLineItems, lineCalc]);

  const handleSave = async () => {
    const data: any = {
      id: initialData?.id,
      title: form.title,
      amount: taxCalc.total,
      subtotal: taxCalc.subtotal,
      tax_rate: taxRate,
      tax_mode: form.taxMode,
      tax_amount: taxCalc.taxAmount,
      currency: form.currency,
      base_currency: form.baseCurrency,
      discount_type: form.discountType,
      discount_value: form.discountValue,
      margin_percent: form.marginPercent,
      exchange_rate: form.exchangeRate,
      approval_status: form.approvalStatus,
      esign_status: form.esignStatus,
      content: {
        template: selectedTemplate,
        proposal_type: proposalType,
        sections: form.sections,
        client: { name: form.clientName, company: form.clientCompany, email: form.clientEmail, phone: form.clientPhone, address: form.clientAddress },
        linked_type: linkType !== 'none' ? linkType : undefined,
        tax_mode: form.taxMode,
        tax_rate: taxRate,
        subtotal: taxCalc.subtotal,
        tax_amount: taxCalc.taxAmount,
        total: taxCalc.total,
        line_items: hasLineItems ? lineItems : undefined,
        discount_amount: discountAmount || undefined,
        tm_resources: isTM ? tmResources : undefined,
        billing_type: isTM ? billingType : undefined,
        payment_frequency: isTM ? paymentFrequency : undefined,
      },
    };
    if (form.closure_id) data.closure_id = form.closure_id;
    else data.closure_id = null;
    if (form.lead_id) data.lead_id = form.lead_id;
    else data.lead_id = null;
    await onSave(data);

    // Log audit on save
    if (initialData?.id) {
      await supabase.from('proposal_audit_log').insert({
        proposal_id: initialData.id,
        action: mode === 'edit' ? 'updated' : 'created',
        performed_by: undefined,
        details: { title: form.title, amount: taxCalc.total },
      } as any);
    }
  };

  const sectionKeys = Object.keys(form.sections);

  const updateSection = (key: string, html: string) => {
    setForm(p => ({ ...p, sections: { ...p.sections, [key]: html } }));
  };

  const csym = form.currency === 'INR' ? '₹' : form.currency === 'USD' ? '$' : form.currency === 'EUR' ? '€' : '£';

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b bg-background shrink-0">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <span className="text-sm font-semibold text-muted-foreground">
            {mode === 'edit' ? 'Edit Proposal' : 'New Proposal'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowPreview(p => !p)}>
            {showPreview ? <PanelRightClose className="h-4 w-4 mr-1" /> : <PanelRightOpen className="h-4 w-4 mr-1" />}
            {showPreview ? 'Hide Preview' : 'Show Preview'}
          </Button>
          <Input
            value={form.title}
            onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
            placeholder="Proposal Title *"
            className="w-64 h-8 text-sm"
          />
          <Button onClick={handleSave} disabled={!form.title || isSaving} size="sm">
            {isSaving && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
            {mode === 'edit' ? 'Save Changes' : 'Create Proposal'}
          </Button>
        </div>
      </div>

      {showPreview ? (
        <ResizablePanelGroup direction="horizontal" className="flex-1">
          <ResizablePanel defaultSize={55} minSize={40}>
            <ScrollArea className="h-full">
              <div className="p-4 space-y-4">
                {/* Template & Link */}
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <Label className="text-xs">Template</Label>
                    <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(TEMPLATE_DEFAULTS).map(([id, t]) => (
                          <SelectItem key={id} value={id}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex-1">
                    <Label className="text-xs">Link To</Label>
                    <Select value={linkType} onValueChange={handleLinkChange}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Link</SelectItem>
                        <SelectItem value="lead">Lead</SelectItem>
                        <SelectItem value="deal">Deal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {linkType === 'deal' && (
                    <div className="flex-1">
                      <Label className="text-xs">Deal</Label>
                      <Select value={form.closure_id || 'none'} onValueChange={handleDealSelect}>
                        <SelectTrigger className="h-8"><SelectValue placeholder="Select..." /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">— Select —</SelectItem>
                          {deals.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.business_name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  {linkType === 'lead' && (
                    <div className="flex-1">
                      <Label className="text-xs">Lead</Label>
                      <Select value={form.lead_id || 'none'} onValueChange={handleLeadSelect}>
                        <SelectTrigger className="h-8"><SelectValue placeholder="Select..." /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">— Select —</SelectItem>
                          {leads.map((l: any) => <SelectItem key={l.id} value={l.id}>{l.business_name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                {/* Proposal Type Toggle */}
                {!isBlank && (
                  <div className="flex gap-2">
                    <Button type="button" variant={proposalType === 'fixed_price' ? 'default' : 'outline'} size="sm" onClick={() => handleProposalTypeChange('fixed_price')} className="flex-1">
                      Fixed Price
                    </Button>
                    <Button type="button" variant={proposalType === 'time_material' ? 'default' : 'outline'} size="sm" onClick={() => handleProposalTypeChange('time_material')} className="flex-1">
                      Time &amp; Material (T&amp;M)
                    </Button>
                  </div>
                )}

                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className={`grid w-full ${isBlank ? 'grid-cols-5' : 'grid-cols-6'}`}>
                    <TabsTrigger value="details">Details</TabsTrigger>
                    <TabsTrigger value="content">Content</TabsTrigger>
                    {!isBlank && <TabsTrigger value="pricing">Pricing</TabsTrigger>}
                    <TabsTrigger value="approval">Approval</TabsTrigger>
                    <TabsTrigger value="esign">E-Sign</TabsTrigger>
                    <TabsTrigger value="audit">Audit</TabsTrigger>
                  </TabsList>

                  <TabsContent value="details" className="space-y-3 mt-3">
                    <div className="border rounded-lg p-3 space-y-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Client Details</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div><Label className="text-xs">Contact Person</Label><Input className="h-8" value={form.clientName} onChange={e => setForm(p => ({ ...p, clientName: e.target.value }))} placeholder="John Doe" /></div>
                        <div><Label className="text-xs">Company</Label><Input className="h-8" value={form.clientCompany} onChange={e => setForm(p => ({ ...p, clientCompany: e.target.value }))} placeholder="Acme Corp" /></div>
                        <div><Label className="text-xs">Email</Label><Input className="h-8" value={form.clientEmail} onChange={e => setForm(p => ({ ...p, clientEmail: e.target.value }))} placeholder="john@acme.com" /></div>
                        <div><Label className="text-xs">Phone</Label><Input className="h-8" value={form.clientPhone} onChange={e => setForm(p => ({ ...p, clientPhone: e.target.value }))} placeholder="+91 98765 43210" /></div>
                      </div>
                      <div><Label className="text-xs">Address</Label><Input className="h-8" value={form.clientAddress} onChange={e => setForm(p => ({ ...p, clientAddress: e.target.value }))} placeholder="123 Business Park, City" /></div>
                    </div>
                  </TabsContent>

                  <TabsContent value="content" className="space-y-4 mt-3">
                    {sectionKeys.map(section => (
                      <div key={section} className="space-y-1">
                        <Label className="text-xs font-semibold">{section}</Label>
                        <RichTextEditor content={form.sections[section] || ''} onChange={(html) => updateSection(section, html)} placeholder={`Enter ${section.toLowerCase()}...`} minHeight="100px" />
                      </div>
                    ))}
                  </TabsContent>

                  <TabsContent value="pricing" className="space-y-3 mt-3">
                    {/* Currency Selection */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs">Currency</Label>
                        <Select value={form.currency} onValueChange={v => setForm(p => ({ ...p, currency: v }))}>
                          <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="INR">INR (₹)</SelectItem>
                            <SelectItem value="USD">USD ($)</SelectItem>
                            <SelectItem value="EUR">EUR (€)</SelectItem>
                            <SelectItem value="GBP">GBP (£)</SelectItem>
                            <SelectItem value="AED">AED</SelectItem>
                            <SelectItem value="SGD">SGD (S$)</SelectItem>
                            <SelectItem value="AUD">AUD (A$)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs">{form.taxMode === 'inclusive' ? 'Total (Tax Inclusive)' : 'Subtotal (Before Tax)'}</Label>
                        <Input type="number" className="h-8" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="100000" disabled={hasLineItems} />
                        {hasLineItems && <p className="text-[10px] text-muted-foreground mt-1">Auto-calculated from line items</p>}
                      </div>
                    </div>
                    {!hasLineItems && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs">Tax Mode</Label>
                          <Select value={form.taxMode} onValueChange={(v: any) => setForm(p => ({ ...p, taxMode: v }))}>
                            <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="exclusive">Exclusive</SelectItem>
                              <SelectItem value="inclusive">Inclusive</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-xs">Tax Rate (%)</Label>
                          <Input type="number" className="h-8" min="0" max="100" value={form.taxRate} onChange={e => setForm(p => ({ ...p, taxRate: e.target.value }))} />
                        </div>
                      </div>
                    )}

                    {/* Line Items / T&M Resources */}
                    {!isTM && (
                      <div className="flex justify-end">
                        <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => setInsertCostSheetOpen(true)}>
                          <Sparkles className="h-3.5 w-3.5" /> Insert from Cost Sheet
                        </Button>
                      </div>
                    )}
                    {isTM ? (
                      <TMResourceEditor resources={tmResources} onResourcesChange={setTmResources} currency={form.currency} billingType={billingType} onBillingTypeChange={setBillingType} paymentFrequency={paymentFrequency} onPaymentFrequencyChange={setPaymentFrequency} engagementNotes={engagementNotes} onEngagementNotesChange={setEngagementNotes} assumptions={assumptions} onAssumptionsChange={setAssumptions} discountAmount={tmDiscountAmount} onDiscountAmountChange={setTmDiscountAmount} taxRate={tmTaxRate} onTaxRateChange={setTmTaxRate} />
                    ) : (
                      <ProposalLineItemsEditor lineItems={lineItems} onLineItemsChange={setLineItems} currency={form.currency} discountAmount={discountAmount} onDiscountAmountChange={setDiscountAmount} />
                    )}

                    {/* Multi-Currency & Discount/Margin */}
                    <ProposalMultiCurrency currency={form.currency} baseCurrency={form.baseCurrency} amount={taxCalc.total} exchangeRate={form.exchangeRate} onCurrencyChange={v => setForm(p => ({ ...p, currency: v }))} onBaseCurrencyChange={v => setForm(p => ({ ...p, baseCurrency: v }))} onExchangeRateChange={v => setForm(p => ({ ...p, exchangeRate: v }))} />
                    <ProposalDiscountMargin subtotal={taxCalc.subtotal} discountType={form.discountType} discountValue={form.discountValue} marginPercent={form.marginPercent} currency={form.currency} onDiscountTypeChange={v => setForm(p => ({ ...p, discountType: v }))} onDiscountValueChange={v => setForm(p => ({ ...p, discountValue: v }))} onMarginPercentChange={v => setForm(p => ({ ...p, marginPercent: v }))} />

                    {/* Totals Summary */}
                    {taxCalc.total > 0 && (
                      <Card className="border-2 border-primary/20">
                        <CardContent className="p-3 space-y-1.5 text-sm">
                          <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-medium tabular-nums">{csym}{taxCalc.subtotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span></div>
                          <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span className="font-medium tabular-nums">{csym}{taxCalc.taxAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span></div>
                          <div className="flex justify-between border-t pt-1.5 text-base font-bold"><span>Grand Total</span><span className="text-primary tabular-nums">{csym}{taxCalc.total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span></div>
                        </CardContent>
                      </Card>
                    )}
                  </TabsContent>

                  <TabsContent value="approval" className="mt-3">
                    <ProposalApprovalWorkflow proposalId={initialData?.id || null} approvalStatus={form.approvalStatus} onStatusChange={s => setForm(p => ({ ...p, approvalStatus: s }))} />
                  </TabsContent>
                  <TabsContent value="esign" className="mt-3">
                    <ProposalESignature proposalId={initialData?.id || null} clientEmail={form.clientEmail} clientName={form.clientName} onESignStatusChange={s => setForm(p => ({ ...p, esignStatus: s }))} />
                  </TabsContent>
                  <TabsContent value="audit" className="mt-3">
                    <ProposalAuditLog proposalId={initialData?.id || null} />
                  </TabsContent>
                </Tabs>
              </div>
            </ScrollArea>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={45} minSize={30}>
            <div className="h-full flex flex-col bg-muted/30">
              <div className="px-4 py-2 border-b flex items-center gap-2 shrink-0">
                <Eye className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Live Preview</span>
              </div>
              <ScrollArea className="flex-1">
                <div className="p-4">
                  <ProposalLivePreview title={form.title} clientName={form.clientName} clientCompany={form.clientCompany} clientEmail={form.clientEmail} clientPhone={form.clientPhone} clientAddress={form.clientAddress} sections={form.sections} currency={form.currency} amount={taxCalc.total} lineItems={lineItems} discountAmount={discountAmount} companyName={companyInfo?.company_name || ''} companyLogo={companyInfo?.logo_url} />
                </div>
              </ScrollArea>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : (
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4 max-w-4xl mx-auto">
            {/* Template & Link */}
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <Label className="text-xs">Template</Label>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(TEMPLATE_DEFAULTS).map(([id, t]) => (
                      <SelectItem key={id} value={id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <Label className="text-xs">Link To</Label>
                <Select value={linkType} onValueChange={handleLinkChange}>
                  <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Link</SelectItem>
                    <SelectItem value="lead">Lead</SelectItem>
                    <SelectItem value="deal">Deal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {linkType === 'deal' && (
                <div className="flex-1">
                  <Label className="text-xs">Deal</Label>
                  <Select value={form.closure_id || 'none'} onValueChange={handleDealSelect}>
                    <SelectTrigger className="h-8"><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">— Select —</SelectItem>
                      {deals.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.business_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {linkType === 'lead' && (
                <div className="flex-1">
                  <Label className="text-xs">Lead</Label>
                  <Select value={form.lead_id || 'none'} onValueChange={handleLeadSelect}>
                    <SelectTrigger className="h-8"><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">— Select —</SelectItem>
                      {leads.map((l: any) => <SelectItem key={l.id} value={l.id}>{l.business_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {/* Proposal Type Toggle */}
            {!isBlank && (
              <div className="flex gap-2">
                <Button type="button" variant={proposalType === 'fixed_price' ? 'default' : 'outline'} size="sm" onClick={() => handleProposalTypeChange('fixed_price')} className="flex-1">
                  Fixed Price
                </Button>
                <Button type="button" variant={proposalType === 'time_material' ? 'default' : 'outline'} size="sm" onClick={() => handleProposalTypeChange('time_material')} className="flex-1">
                  Time &amp; Material (T&amp;M)
                </Button>
              </div>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className={`grid w-full ${isBlank ? 'grid-cols-5' : 'grid-cols-6'}`}>
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="content">Content</TabsTrigger>
                {!isBlank && <TabsTrigger value="pricing">Pricing</TabsTrigger>}
                <TabsTrigger value="approval">Approval</TabsTrigger>
                <TabsTrigger value="esign">E-Sign</TabsTrigger>
                <TabsTrigger value="audit">Audit</TabsTrigger>
              </TabsList>

              <TabsContent value="details" className="space-y-3 mt-3">
                <div className="border rounded-lg p-3 space-y-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Client Details</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div><Label className="text-xs">Contact Person</Label><Input className="h-8" value={form.clientName} onChange={e => setForm(p => ({ ...p, clientName: e.target.value }))} placeholder="John Doe" /></div>
                    <div><Label className="text-xs">Company</Label><Input className="h-8" value={form.clientCompany} onChange={e => setForm(p => ({ ...p, clientCompany: e.target.value }))} placeholder="Acme Corp" /></div>
                    <div><Label className="text-xs">Email</Label><Input className="h-8" value={form.clientEmail} onChange={e => setForm(p => ({ ...p, clientEmail: e.target.value }))} placeholder="john@acme.com" /></div>
                    <div><Label className="text-xs">Phone</Label><Input className="h-8" value={form.clientPhone} onChange={e => setForm(p => ({ ...p, clientPhone: e.target.value }))} placeholder="+91 98765 43210" /></div>
                  </div>
                  <div><Label className="text-xs">Address</Label><Input className="h-8" value={form.clientAddress} onChange={e => setForm(p => ({ ...p, clientAddress: e.target.value }))} placeholder="123 Business Park, City" /></div>
                </div>
              </TabsContent>

              <TabsContent value="content" className="space-y-4 mt-3">
                {sectionKeys.map(section => (
                  <div key={section} className="space-y-1">
                    <Label className="text-xs font-semibold">{section}</Label>
                    <RichTextEditor content={form.sections[section] || ''} onChange={(html) => updateSection(section, html)} placeholder={`Enter ${section.toLowerCase()}...`} minHeight="100px" />
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="pricing" className="space-y-3 mt-3">
                {/* Currency Selection */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Currency</Label>
                    <Select value={form.currency} onValueChange={v => setForm(p => ({ ...p, currency: v }))}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="INR">INR (₹)</SelectItem>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="EUR">EUR (€)</SelectItem>
                        <SelectItem value="GBP">GBP (£)</SelectItem>
                        <SelectItem value="AED">AED</SelectItem>
                        <SelectItem value="SGD">SGD (S$)</SelectItem>
                        <SelectItem value="AUD">AUD (A$)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">{form.taxMode === 'inclusive' ? 'Total (Tax Inclusive)' : 'Subtotal (Before Tax)'}</Label>
                    <Input type="number" className="h-8" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="100000" disabled={hasLineItems} />
                    {hasLineItems && <p className="text-[10px] text-muted-foreground mt-1">Auto-calculated from line items</p>}
                  </div>
                </div>
                {!hasLineItems && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Tax Mode</Label>
                      <Select value={form.taxMode} onValueChange={(v: any) => setForm(p => ({ ...p, taxMode: v }))}>
                        <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="exclusive">Exclusive</SelectItem>
                          <SelectItem value="inclusive">Inclusive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">Tax Rate (%)</Label>
                      <Input type="number" className="h-8" min="0" max="100" value={form.taxRate} onChange={e => setForm(p => ({ ...p, taxRate: e.target.value }))} />
                    </div>
                  </div>
                )}

                {/* Line Items / T&M Resources */}
                {!isTM && (
                  <div className="flex justify-end">
                    <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => setInsertCostSheetOpen(true)}>
                      <Sparkles className="h-3.5 w-3.5" /> Insert from Cost Sheet
                    </Button>
                  </div>
                )}
                {isTM ? (
                  <TMResourceEditor resources={tmResources} onResourcesChange={setTmResources} currency={form.currency} billingType={billingType} onBillingTypeChange={setBillingType} paymentFrequency={paymentFrequency} onPaymentFrequencyChange={setPaymentFrequency} engagementNotes={engagementNotes} onEngagementNotesChange={setEngagementNotes} assumptions={assumptions} onAssumptionsChange={setAssumptions} discountAmount={tmDiscountAmount} onDiscountAmountChange={setTmDiscountAmount} taxRate={tmTaxRate} onTaxRateChange={setTmTaxRate} />
                ) : (
                  <ProposalLineItemsEditor lineItems={lineItems} onLineItemsChange={setLineItems} currency={form.currency} discountAmount={discountAmount} onDiscountAmountChange={setDiscountAmount} />
                )}

                {/* Multi-Currency & Discount/Margin */}
                <ProposalMultiCurrency currency={form.currency} baseCurrency={form.baseCurrency} amount={taxCalc.total} exchangeRate={form.exchangeRate} onCurrencyChange={v => setForm(p => ({ ...p, currency: v }))} onBaseCurrencyChange={v => setForm(p => ({ ...p, baseCurrency: v }))} onExchangeRateChange={v => setForm(p => ({ ...p, exchangeRate: v }))} />
                <ProposalDiscountMargin subtotal={taxCalc.subtotal} discountType={form.discountType} discountValue={form.discountValue} marginPercent={form.marginPercent} currency={form.currency} onDiscountTypeChange={v => setForm(p => ({ ...p, discountType: v }))} onDiscountValueChange={v => setForm(p => ({ ...p, discountValue: v }))} onMarginPercentChange={v => setForm(p => ({ ...p, marginPercent: v }))} />

                {/* Totals Summary */}
                {taxCalc.total > 0 && (
                  <Card className="border-2 border-primary/20">
                    <CardContent className="p-3 space-y-1.5 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-medium tabular-nums">{csym}{taxCalc.subtotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span className="font-medium tabular-nums">{csym}{taxCalc.taxAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span></div>
                      <div className="flex justify-between border-t pt-1.5 text-base font-bold"><span>Grand Total</span><span className="text-primary tabular-nums">{csym}{taxCalc.total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span></div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="approval" className="mt-3">
                <ProposalApprovalWorkflow proposalId={initialData?.id || null} approvalStatus={form.approvalStatus} onStatusChange={s => setForm(p => ({ ...p, approvalStatus: s }))} />
              </TabsContent>
              <TabsContent value="esign" className="mt-3">
                <ProposalESignature proposalId={initialData?.id || null} clientEmail={form.clientEmail} clientName={form.clientName} onESignStatusChange={s => setForm(p => ({ ...p, esignStatus: s }))} />
              </TabsContent>
              <TabsContent value="audit" className="mt-3">
                <ProposalAuditLog proposalId={initialData?.id || null} />
              </TabsContent>
            </Tabs>
          </div>
        </ScrollArea>
      )}
      <InsertCostSheetDialog
        open={insertCostSheetOpen}
        onOpenChange={setInsertCostSheetOpen}
        onInsert={({ lineItems: items, discountAmount: disc, taxPercent, currency: cur, title: sheetTitle }) => {
          setLineItems(items);
          setDiscountAmount(disc);
          setForm(p => ({
            ...p,
            currency: cur,
            taxRate: String(taxPercent),
            title: p.title || sheetTitle,
          }));
        }}
      />
    </div>
  );
};

// ─── MAIN PAGE ──────────────────────────
const ProposalBuilder: React.FC = () => {
  const { proposals, isLoading, createProposal, updateProposalStatus, updateProposal } = useProposals();
  const { companyInfo } = useOrganizationSettings();
  const { user, role } = useAuth();
  const isManager = isManagerRole(role);
  const mgmt = useProposalManagement(proposals);

  const [view, setView] = useState<'list' | 'create' | 'edit' | 'detail'>('list');
  const [editingProposal, setEditingProposal] = useState<any>(null);
  const [viewingProposal, setViewingProposal] = useState<any>(null);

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

  const handleCreate = async (data: any) => {
    await createProposal.mutateAsync(data);
    setView('list');
  };

  const handleEditSave = async (data: any) => {
    await updateProposal.mutateAsync(data);
    setView('list');
    setEditingProposal(null);
  };

  const handleEditOpen = (proposal: any) => {
    setEditingProposal(proposal);
    setView('edit');
  };

  const handleViewOpen = (proposal: any) => {
    setViewingProposal(proposal);
    setView('detail');
  };

  const { stats } = mgmt;

  if (view === 'create') {
    return (
      <MainLayout>
        <ProposalBuilderView
          mode="create"
          onSave={handleCreate}
          onCancel={() => setView('list')}
          isSaving={createProposal.isPending}
          deals={deals}
          leads={leads}
          companyInfo={companyInfo}
        />
      </MainLayout>
    );
  }

  if (view === 'detail' && viewingProposal) {
    return (
      <MainLayout>
        <ProposalDetailView
          proposal={viewingProposal}
          onBack={() => { setView('list'); setViewingProposal(null); }}
          onEdit={(p) => { setViewingProposal(null); handleEditOpen(p); }}
          onStatusChange={(id, status) => updateProposalStatus.mutate({ id, status })}
          companyInfo={companyInfo}
        />
      </MainLayout>
    );
  }

  if (view === 'edit' && editingProposal) {
    return (
      <MainLayout>
        <ProposalBuilderView
          mode="edit"
          initialData={editingProposal}
          onSave={handleEditSave}
          onCancel={() => { setView('list'); setEditingProposal(null); }}
          isSaving={updateProposal.isPending}
          deals={deals}
          leads={leads}
          companyInfo={companyInfo}
        />
      </MainLayout>
    );
  }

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
          <Button onClick={() => setView('create')}><Plus className="h-4 w-4 mr-1" /> New Proposal</Button>
        </div>

        {/* Stats */}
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
        <ProposalFiltersBar filters={mgmt.filters} onFiltersChange={mgmt.setFilters} resultCount={mgmt.sorted.length} totalCount={proposals.length} />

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
              onView={handleViewOpen}
              companyInfo={companyInfo}
            />
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

export default ProposalBuilder;
