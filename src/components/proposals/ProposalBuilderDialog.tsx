import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, FileText, Sparkles, Eye, Plus, LayoutList, PanelRightClose, PanelRight, Palette } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import RichTextEditor from '@/components/proposals/RichTextEditor';
import ProposalSectionManager, { type ProposalSection } from '@/components/proposals/ProposalSectionManager';
import ProposalColorTheme, { type ProposalThemeColors, PRESET_THEMES } from '@/components/proposals/ProposalColorTheme';
import ProposalLivePreview from '@/components/proposals/ProposalLivePreview';
import FreeformProposalEditor from '@/components/proposals/FreeformProposalEditor';
import FreeformProposalPreview from '@/components/proposals/FreeformProposalPreview';
import ProposalBlockEditor, { type ProposalBlock, blocksToHtml } from '@/components/proposals/ProposalBlockEditor';
import A4PreviewRenderer from '@/components/proposals/A4PreviewRenderer';
import { resolveMergeFields } from '@/components/proposals/FreeformProposalEditor';
import { useProposals, useProposalTemplates } from '@/hooks/useProposals';
import { HardwareLineItemsEditor, calculateLineItemTotals } from '@/components/proposals/HardwareLineItemsEditor';

import { type ProposalLineItem } from '@/hooks/useProposals';
import TMResourceEditor, { type TMResource, calculateTMTotals } from '@/components/proposals/TMResourceEditor';
import { useAIRouter } from '@/hooks/useAIRouter';
import { CURRENCY_OPTIONS } from '@/types/crm';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface ProposalBuilderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId?: string;
  closureId?: string;
  quotationId?: string;
  clientId?: string;
  defaultData?: {
    client_name: string;
    client_industry?: string;
    client_country?: string;
    contact_person?: string;
    contact_email?: string;
    services?: string[];
    amount?: number;
    currency?: string;
  };
}

const DEFAULT_SECTIONS: ProposalSection[] = [
  { id: 'basics', title: 'Client & Basics', key: 'basics', visible: true, removable: false },
  { id: 'executive_summary', title: 'Executive Summary', key: 'executive_summary', visible: true, removable: false },
  { id: 'about_company', title: 'About Company', key: 'about_company', visible: true, removable: true },
  { id: 'scope', title: 'Scope of Services', key: 'scope', visible: true, removable: false },
  { id: 'deliverables', title: 'Deliverables', key: 'deliverables', visible: true, removable: true },
  { id: 'timeline', title: 'Timeline', key: 'timeline', visible: true, removable: true },
  { id: 'pricing', title: 'Pricing / Line Items', key: 'pricing', visible: true, removable: false },
  { id: 'commercials', title: 'Commercials Summary', key: 'commercials', visible: true, removable: true },
  { id: 'why_us', title: 'Why Choose Us', key: 'why_us', visible: true, removable: true },
  { id: 'terms', title: 'Terms & Next Steps', key: 'terms', visible: true, removable: false },
];

const ProposalBuilderDialog: React.FC<ProposalBuilderDialogProps> = ({
  open, onOpenChange, leadId, closureId, quotationId, clientId, defaultData,
}) => {
  const { createProposal } = useProposals();
  const { templates } = useProposalTemplates();
  const { askGeneral, isLoading: aiLoading } = useAIRouter();

  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [showPreview, setShowPreview] = useState(true);
  const [sectionOrder, setSectionOrder] = useState<ProposalSection[]>(DEFAULT_SECTIONS);
  const [activeSection, setActiveSection] = useState('basics');
  const [customSections, setCustomSections] = useState<{ id: string; title: string; content: string }[]>([]);
  const [themeKey, setThemeKey] = useState('navy_gold');
  const [themeColors, setThemeColors] = useState<ProposalThemeColors>(PRESET_THEMES.navy_gold.colors);

  // Form state
  const [clientName, setClientName] = useState(defaultData?.client_name || '');
  const [clientIndustry, setClientIndustry] = useState(defaultData?.client_industry || '');
  const [clientCountry, setClientCountry] = useState(defaultData?.client_country || 'India');
  const [contactPerson, setContactPerson] = useState(defaultData?.contact_person || '');
  const [contactEmail, setContactEmail] = useState(defaultData?.contact_email || '');
  const [coverTitle, setCoverTitle] = useState(`Business Proposal for ${defaultData?.client_name || ''}`);
  const [executiveSummary, setExecutiveSummary] = useState('');
  const [aboutCompany, setAboutCompany] = useState('');
  const [scopeOfServices, setScopeOfServices] = useState('');
  const [deliverables, setDeliverables] = useState('');
  const [timeline, setTimeline] = useState('');
  const [commercialsSummary, setCommercialsSummary] = useState('');
  const [whyUs, setWhyUs] = useState('');
  const [termsAndNextSteps, setTermsAndNextSteps] = useState('');
  const [totalAmount, setTotalAmount] = useState(defaultData?.amount?.toString() || '0');
  const [currency, setCurrency] = useState(defaultData?.currency || 'INR');
  const [validTill, setValidTill] = useState('');
  const [useCompanyBranding, setUseCompanyBranding] = useState(true);
  const [lineItems, setLineItems] = useState<ProposalLineItem[]>([]);
  const [taxMode, setTaxMode] = useState('exclusive');
  const [taxRate, setTaxRate] = useState(18);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [deliveryTimeline, setDeliveryTimeline] = useState('');
  const [warrantyDetails, setWarrantyDetails] = useState('');
  const [installationScope, setInstallationScope] = useState('');
  const [proposalType, setProposalType] = useState<'fixed_price' | 'time_material' | 'freeform'>('fixed_price');
  const [tmResources, setTmResources] = useState<TMResource[]>([]);
  const [billingType, setBillingType] = useState('hourly');
  const [paymentFrequency, setPaymentFrequency] = useState('monthly');
  const [engagementNotes, setEngagementNotes] = useState('');
  const [assumptions, setAssumptions] = useState('');
  const [freeformContent, setFreeformContent] = useState('');
  const [freeformMode, setFreeformMode] = useState<'richtext' | 'blocks'>('blocks');
  const [proposalBlocks, setProposalBlocks] = useState<ProposalBlock[]>([]);
  // Template application
  React.useEffect(() => {
    if (selectedTemplate) {
      const template = templates.find(t => t.id === selectedTemplate);
      if (template) {
        setCoverTitle(template.cover_template?.replace('{{client_name}}', clientName) || coverTitle);
        setExecutiveSummary(template.executive_summary_template?.replace('{{services}}', defaultData?.services?.join(', ') || '') || '');
        setAboutCompany(template.about_company_template || aboutCompany);
        setScopeOfServices(template.scope_template || '');
        setWhyUs(template.why_us_template || '');
        setTermsAndNextSteps(template.terms_template || '');
      }
    }
  }, [selectedTemplate, templates, clientName, defaultData?.services, aboutCompany, coverTitle]);

  React.useEffect(() => {
    if (clientName && !coverTitle.includes(clientName)) {
      setCoverTitle(`Business Proposal for ${clientName}`);
    }
  }, [clientName]);

  const generateAIContent = async (section: 'executive_summary' | 'scope' | 'why_us') => {
    try {
      const context = {
        client_name: clientName,
        client_industry: clientIndustry,
        services: defaultData?.services || [],
        amount: totalAmount,
        currency,
      };
      let prompt = '';
      switch (section) {
        case 'executive_summary':
          prompt = `Write a professional executive summary for a business proposal to ${clientName} (${clientIndustry} industry). Services offered: ${defaultData?.services?.join(', ') || 'IT Services'}. Keep it concise (3-4 paragraphs), professional, and focused on business value.`;
          break;
        case 'scope':
          prompt = `Create a detailed scope of services section for: ${defaultData?.services?.join(', ') || 'IT Services'}. Include typical deliverables and timeline milestones. Format with bullet points.`;
          break;
        case 'why_us':
          prompt = `Write a compelling "Why Choose Us" section for Cybaem Nova, an IT services company. Highlight expertise, reliability, customer success, and value proposition.`;
          break;
      }
      const result = await askGeneral(prompt, context);
      if (result.success && typeof result.response === 'string') {
        switch (section) {
          case 'executive_summary': setExecutiveSummary(result.response); break;
          case 'scope': setScopeOfServices(result.response); break;
          case 'why_us': setWhyUs(result.response); break;
        }
        toast.success('AI content generated');
      }
    } catch {
      toast.error('Failed to generate AI content');
    }
  };

  // Build ordered sections for preview
  const previewSections = useMemo(() => {
    const sectionsMap: Record<string, string> = {};
    const visible = sectionOrder.filter(s => s.visible);

    for (const s of visible) {
      switch (s.key) {
        case 'executive_summary':
          if (executiveSummary) sectionsMap['Executive Summary'] = executiveSummary;
          break;
        case 'about_company':
          if (aboutCompany) sectionsMap['About Our Company'] = aboutCompany;
          break;
        case 'scope':
          if (scopeOfServices) sectionsMap['Scope of Services'] = scopeOfServices;
          break;
        case 'deliverables':
          if (deliverables) sectionsMap['Deliverables'] = deliverables;
          break;
        case 'timeline':
          if (timeline) sectionsMap['Timeline'] = timeline;
          break;
        case 'commercials':
          if (commercialsSummary) sectionsMap['Commercials Summary'] = commercialsSummary;
          break;
        case 'why_us':
          if (whyUs) sectionsMap['Why Choose Us'] = whyUs;
          break;
        case 'terms':
          if (termsAndNextSteps) sectionsMap['Terms & Next Steps'] = termsAndNextSteps;
          break;
        default: {
          const custom = customSections.find(c => c.id === s.id);
          if (custom?.content) sectionsMap[custom.title] = custom.content;
          break;
        }
      }
    }
    return sectionsMap;
  }, [sectionOrder, executiveSummary, aboutCompany, scopeOfServices, deliverables, timeline, commercialsSummary, whyUs, termsAndNextSteps, customSections]);

  const addCustomSection = () => {
    const id = `custom_${Date.now()}`;
    const newSection: ProposalSection = {
      id, title: 'New Section', key: id, visible: true, removable: true,
    };
    setSectionOrder(prev => [...prev, newSection]);
    setCustomSections(prev => [...prev, { id, title: 'New Section', content: '' }]);
    setActiveSection(id);
  };

  const handleRemoveSection = (id: string) => {
    setSectionOrder(prev => prev.filter(s => s.id !== id));
    setCustomSections(prev => prev.filter(s => s.id !== id));
    setActiveSection('basics');
  };

  const handleToggleVisibility = (id: string) => {
    setSectionOrder(prev => prev.map(s => s.id === id ? { ...s, visible: !s.visible } : s));
  };

  const handleSubmit = async () => {
    if (!clientName) { toast.error('Client name is required'); return; }

    const isTM = proposalType === 'time_material';
    const hasLineItems = lineItems.length > 0;
    const hasTMResources = tmResources.length > 0;
    let finalAmount = parseFloat(totalAmount) || 0;
    let calcSubtotal = 0;
    let calcTaxAmount = 0;

    if (isTM && hasTMResources) {
      const tmCalc = calculateTMTotals(tmResources, discountAmount, taxRate);
      finalAmount = tmCalc.grandTotal;
      calcSubtotal = tmCalc.subtotal;
      calcTaxAmount = tmCalc.taxAmount;
    } else if (!isTM && hasLineItems) {
      const calc = calculateLineItemTotals(lineItems, discountAmount, taxRate, taxMode);
      finalAmount = calc.grandTotal;
      calcSubtotal = calc.subtotal;
      calcTaxAmount = calc.taxAmount;
    }

    const submitData: any = {
      lead_id: leadId, closure_id: closureId, quotation_id: quotationId, client_id: clientId,
      client_name: clientName, client_industry: clientIndustry, client_country: clientCountry,
      contact_person: contactPerson, contact_email: contactEmail, cover_title: coverTitle,
      executive_summary: isFreeform ? undefined : executiveSummary,
      about_company: isFreeform ? undefined : aboutCompany,
      scope_of_services: isFreeform ? (freeformMode === 'blocks' ? blocksToHtml(proposalBlocks, mergeFields) : freeformContent) : scopeOfServices,
      deliverables: isFreeform ? undefined : deliverables, timeline: isFreeform ? undefined : timeline,
      commercials_summary: isFreeform ? undefined : commercialsSummary,
      why_us: isFreeform ? undefined : whyUs,
      terms_and_next_steps: isFreeform ? undefined : termsAndNextSteps,
      total_amount: finalAmount,
      currency, valid_till: validTill || undefined, use_company_branding: useCompanyBranding,
      line_items: hasLineItems && !isTM && !isFreeform ? lineItems : undefined,
      subtotal: calcSubtotal, tax_mode: taxMode, tax_rate: taxRate,
      tax_amount: calcTaxAmount, discount_amount: discountAmount || undefined,
      delivery_timeline: deliveryTimeline || undefined,
      warranty_details: warrantyDetails || undefined,
      installation_scope: installationScope || undefined,
      proposal_type: proposalType,
      billing_type: isTM ? billingType : undefined,
      payment_frequency: isTM ? paymentFrequency : undefined,
      engagement_notes: isTM ? engagementNotes : undefined,
      assumptions: isTM ? assumptions : undefined,
      tm_resources: isTM && hasTMResources ? tmResources : undefined,
    };
    await createProposal.mutateAsync(submitData);
    onOpenChange(false);
  };

  const renderSectionEditor = () => {
    const section = sectionOrder.find(s => s.id === activeSection);
    if (!section) return null;

    switch (section.key) {
      case 'basics':
        return (
          <div className="space-y-4">
            <div className="flex gap-2 mb-4">
              <Button type="button" variant={proposalType === 'fixed_price' ? 'default' : 'outline'} size="sm" onClick={() => setProposalType('fixed_price')} className="flex-1">Fixed Price</Button>
              <Button type="button" variant={proposalType === 'time_material' ? 'default' : 'outline'} size="sm" onClick={() => { setProposalType('time_material'); if (!coverTitle.includes('Time & Material')) setCoverTitle(`Time & Material Proposal for ${clientName || ''}`); }} className="flex-1">Time & Material</Button>
              <Button type="button" variant={proposalType === 'freeform' ? 'default' : 'outline'} size="sm" onClick={() => { setProposalType('freeform'); setActiveSection('basics'); }} className="flex-1">Freeform</Button>
            </div>
            <div className="flex items-center gap-4 p-3 bg-muted rounded-lg">
              <div className="flex-1 space-y-1">
                <Label className="text-xs">Template</Label>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger className="h-8"><SelectValue placeholder="Select template..." /></SelectTrigger>
                  <SelectContent>{templates.map(t => <SelectItem key={t.id} value={t.id}>{t.template_name} {t.is_default && '(Default)'}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={useCompanyBranding} onCheckedChange={setUseCompanyBranding} />
                <Label className="text-xs">Branding</Label>
              </div>
            </div>
            <div className="rounded-lg border bg-background p-3 space-y-3">
              <div>
                <Label className="text-xs font-medium">Theme Settings</Label>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Pick the proposal colors for both the live preview and generated PDF.
                </p>
              </div>
              <ProposalColorTheme
                themeKey={themeKey}
                colors={themeColors}
                onThemeChange={setThemeKey}
                onColorChange={setThemeColors}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Cover Title</Label><Input value={coverTitle} onChange={e => setCoverTitle(e.target.value)} className="h-8 text-sm" /></div>
              <div className="space-y-1"><Label className="text-xs">Client Name *</Label><Input value={clientName} onChange={e => setClientName(e.target.value)} className="h-8 text-sm" /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1"><Label className="text-xs">Industry</Label><Input value={clientIndustry} onChange={e => setClientIndustry(e.target.value)} className="h-8 text-sm" /></div>
              <div className="space-y-1"><Label className="text-xs">Country</Label><Input value={clientCountry} onChange={e => setClientCountry(e.target.value)} className="h-8 text-sm" /></div>
              <div className="space-y-1"><Label className="text-xs">Valid Till</Label><Input type="date" value={validTill} onChange={e => setValidTill(e.target.value)} className="h-8 text-sm" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Contact Person</Label><Input value={contactPerson} onChange={e => setContactPerson(e.target.value)} className="h-8 text-sm" /></div>
              <div className="space-y-1"><Label className="text-xs">Contact Email</Label><Input type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} className="h-8 text-sm" /></div>
            </div>
          </div>
        );
      case 'executive_summary':
        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Executive Summary</Label>
              <Button type="button" variant="outline" size="xs" onClick={() => generateAIContent('executive_summary')} disabled={aiLoading}>
                {aiLoading ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Sparkles className="w-3 h-3 mr-1" />} AI Generate
              </Button>
            </div>
            <RichTextEditor content={executiveSummary} onChange={setExecutiveSummary} placeholder="Brief overview of the proposal..." minHeight="180px" />
          </div>
        );
      case 'about_company':
        return (
          <div className="space-y-2">
            <Label className="text-xs font-medium">About Company</Label>
            <RichTextEditor content={aboutCompany} onChange={setAboutCompany} placeholder="Company overview, expertise..." minHeight="180px" />
          </div>
        );
      case 'scope':
        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Scope of Services</Label>
              <Button type="button" variant="outline" size="xs" onClick={() => generateAIContent('scope')} disabled={aiLoading}>
                {aiLoading ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Sparkles className="w-3 h-3 mr-1" />} AI Generate
              </Button>
            </div>
            <RichTextEditor content={scopeOfServices} onChange={setScopeOfServices} placeholder="Detailed services included..." minHeight="180px" />
          </div>
        );
      case 'deliverables':
        return (
          <div className="space-y-2">
            <Label className="text-xs font-medium">Deliverables</Label>
            <RichTextEditor content={deliverables} onChange={setDeliverables} placeholder="List of deliverables and milestones..." minHeight="180px" />
          </div>
        );
      case 'timeline':
        return (
          <div className="space-y-2">
            <Label className="text-xs font-medium">Timeline</Label>
            <RichTextEditor content={timeline} onChange={setTimeline} placeholder="Project timeline and phases..." minHeight="180px" />
          </div>
        );
      case 'pricing':
        return proposalType === 'time_material' ? (
          <TMResourceEditor
            resources={tmResources} onResourcesChange={setTmResources}
            billingType={billingType} onBillingTypeChange={setBillingType}
            paymentFrequency={paymentFrequency} onPaymentFrequencyChange={setPaymentFrequency}
            engagementNotes={engagementNotes} onEngagementNotesChange={setEngagementNotes}
            assumptions={assumptions} onAssumptionsChange={setAssumptions}
            currency={currency} discountAmount={discountAmount} onDiscountAmountChange={setDiscountAmount}
            taxRate={taxRate} onTaxRateChange={setTaxRate}
          />
        ) : (
          <div className="space-y-4">
            <HardwareLineItemsEditor
              lineItems={lineItems} onLineItemsChange={setLineItems}
              taxMode={taxMode} onTaxModeChange={setTaxMode}
              taxRate={taxRate} onTaxRateChange={setTaxRate}
              discountAmount={discountAmount} onDiscountAmountChange={setDiscountAmount}
              currency={currency}
              deliveryTimeline={deliveryTimeline} onDeliveryTimelineChange={setDeliveryTimeline}
              warrantyDetails={warrantyDetails} onWarrantyDetailsChange={setWarrantyDetails}
              installationScope={installationScope} onInstallationScopeChange={setInstallationScope}
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Total Amount</Label>
                <Input type="number" value={totalAmount} onChange={e => setTotalAmount(e.target.value)} className="h-8 text-sm" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Currency</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>{CURRENCY_OPTIONS.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </div>
        );
      case 'commercials':
        return (
          <div className="space-y-2">
            <Label className="text-xs font-medium">Commercials Summary</Label>
            <RichTextEditor content={commercialsSummary} onChange={setCommercialsSummary} placeholder="Payment terms, milestones..." minHeight="180px" />
          </div>
        );
      case 'why_us':
        return (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Why Choose Us</Label>
              <Button type="button" variant="outline" size="xs" onClick={() => generateAIContent('why_us')} disabled={aiLoading}>
                {aiLoading ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Sparkles className="w-3 h-3 mr-1" />} AI Generate
              </Button>
            </div>
            <RichTextEditor content={whyUs} onChange={setWhyUs} placeholder="Differentiators, value proposition..." minHeight="180px" />
          </div>
        );
      case 'terms':
        return (
          <div className="space-y-2">
            <Label className="text-xs font-medium">Terms & Next Steps</Label>
            <RichTextEditor content={termsAndNextSteps} onChange={setTermsAndNextSteps} placeholder="Acceptance terms, next steps..." minHeight="180px" />
          </div>
        );
      default: {
        const custom = customSections.find(c => c.id === section.id);
        if (!custom) return null;
        return (
          <div className="space-y-2">
            <div className="space-y-1">
              <Label className="text-xs">Section Title</Label>
              <Input
                value={custom.title}
                onChange={e => {
                  const newTitle = e.target.value;
                  setCustomSections(prev => prev.map(c => c.id === custom.id ? { ...c, title: newTitle } : c));
                  setSectionOrder(prev => prev.map(s => s.id === custom.id ? { ...s, title: newTitle } : s));
                }}
                className="h-8 text-sm"
              />
            </div>
            <RichTextEditor
              content={custom.content}
              onChange={val => setCustomSections(prev => prev.map(c => c.id === custom.id ? { ...c, content: val } : c))}
              placeholder="Section content..."
              minHeight="180px"
            />
          </div>
        );
      }
    }
  };

  const isFreeform = proposalType === 'freeform';

  const mergeFields = useMemo(() => ({
    '{{client_name}}': contactPerson || clientName || 'Client',
    '{{client_company}}': clientName || 'Company',
    '{{contact_email}}': contactEmail || '',
    '{{deal_amount}}': totalAmount || '0',
    '{{currency}}': currency,
    '{{services}}': defaultData?.services?.join(', ') || '',
    '{{date}}': format(new Date(), 'dd MMMM yyyy'),
    '{{proposal_number}}': '',
    '{{valid_till}}': validTill || '',
  }), [contactPerson, clientName, contactEmail, totalAmount, currency, defaultData?.services, validTill]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] w-[95vw] max-h-[92vh] h-[92vh] p-0 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b bg-muted/30 shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold">Proposal Builder</span>
            <span className="text-xs text-muted-foreground">— {coverTitle || 'Untitled'}</span>
            {isFreeform && <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-medium">Freeform</span>}
          </div>
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="xs" className="gap-1.5">
                  <Palette className="h-3.5 w-3.5" />
                  <div className="w-3 h-3 rounded-sm border border-border/50" style={{ backgroundColor: themeColors.primary }} />
                  Theme
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-72 p-3" align="end">
                <ProposalColorTheme
                  themeKey={themeKey}
                  colors={themeColors}
                  onThemeChange={setThemeKey}
                  onColorChange={setThemeColors}
                />
              </PopoverContent>
            </Popover>
            <Button variant="ghost" size="xs" onClick={() => setShowPreview(!showPreview)} className="gap-1.5">
              {showPreview ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRight className="h-3.5 w-3.5" />}
              {showPreview ? 'Hide' : 'Show'} Preview
            </Button>
            <Button variant="outline" size="sm" onClick={handleSubmit} disabled={createProposal.isPending || !clientName}>
              <Eye className="w-3.5 h-3.5 mr-1.5" /> Save Draft
            </Button>
            <Button size="sm" onClick={handleSubmit} disabled={createProposal.isPending || !clientName}>
              {createProposal.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
              Create Proposal
            </Button>
          </div>
        </div>

        {/* Main layout */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left: Section Navigator (hidden in freeform mode) */}
          {!isFreeform && (
            <div className="w-[200px] shrink-0 border-r bg-muted/20 flex flex-col overflow-hidden">
              <div className="px-3 py-2 border-b">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <LayoutList className="h-3 w-3" /> Sections
                  </span>
                  <Button variant="ghost" size="xs" onClick={addCustomSection} className="h-5 w-5 p-0">
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <ScrollArea className="flex-1 px-2 py-1">
                <ProposalSectionManager
                  sections={sectionOrder}
                  onReorder={setSectionOrder}
                  onToggleVisibility={handleToggleVisibility}
                  onRemove={handleRemoveSection}
                  activeSection={activeSection}
                  onSelectSection={setActiveSection}
                />
                <div className="mt-3 px-1 pt-3 border-t border-border">
                  <ProposalColorTheme
                    themeKey={themeKey}
                    colors={themeColors}
                    onThemeChange={setThemeKey}
                    onColorChange={setThemeColors}
                  />
                </div>
              </ScrollArea>
            </div>
          )}

          {/* Center: Editor */}
          <div className="flex-1 overflow-hidden flex flex-col min-w-0">
            {isFreeform ? (
              <div className="flex flex-col h-full overflow-hidden">
                {/* Freeform mode toggle */}
                <div className="flex items-center gap-1 px-3 py-1.5 border-b bg-muted/20 shrink-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mr-2">Editor:</span>
                  <Button type="button" variant={freeformMode === 'blocks' ? 'default' : 'outline'} size="sm" className="h-6 px-2 text-[10px]" onClick={() => setFreeformMode('blocks')}>
                    Block Editor
                  </Button>
                  <Button type="button" variant={freeformMode === 'richtext' ? 'default' : 'outline'} size="sm" className="h-6 px-2 text-[10px]" onClick={() => setFreeformMode('richtext')}>
                    Rich Text
                  </Button>
                </div>
                <div className="flex-1 overflow-hidden">
                  {freeformMode === 'blocks' ? (
                    <ProposalBlockEditor
                      blocks={proposalBlocks}
                      onChange={setProposalBlocks}
                      mergeFields={mergeFields}
                    />
                  ) : (
                    <FreeformProposalEditor
                      content={freeformContent}
                      onChange={setFreeformContent}
                      mergeFields={mergeFields}
                    />
                  )}
                </div>
              </div>
            ) : (
              <ScrollArea className="flex-1 p-4">
                {renderSectionEditor()}
              </ScrollArea>
            )}
          </div>

          {/* Right: Live Preview */}
          {showPreview && (
            <div className="w-[360px] shrink-0 border-l bg-muted/10 flex flex-col overflow-hidden">
              <div className="px-3 py-2 border-b">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Live Preview</span>
              </div>
              <ScrollArea className="flex-1">
                <div className="p-2 transform scale-[0.48] origin-top-left" style={{ width: '740px' }}>
                  {isFreeform ? (
                    <A4PreviewRenderer
                      htmlContent={freeformMode === 'blocks'
                        ? resolveMergeFields(blocksToHtml(proposalBlocks, mergeFields), mergeFields)
                        : resolveMergeFields(freeformContent, mergeFields)}
                      coverTitle={coverTitle}
                      clientName={contactPerson || clientName}
                      clientCompany={clientName}
                      companyName="Cybaem Tech"
                      primaryColor={themeColors.primary}
                      accentColor={themeColors.accent}
                    />
                  ) : (
                    <ProposalLivePreview
                      title={coverTitle}
                      clientName={contactPerson || clientName}
                      clientCompany={clientName}
                      clientEmail={contactEmail}
                      clientPhone=""
                      clientAddress=""
                      sections={previewSections}
                      currency={currency}
                      amount={parseFloat(totalAmount) || 0}
                      lineItems={lineItems as any}
                      discountAmount={discountAmount}
                      companyName="Cybaem Tech"
                      proposalType={proposalType as 'fixed_price' | 'time_material'}
                      tmResources={tmResources}
                      billingType={billingType}
                      taxRate={taxRate}
                      primaryColor={themeColors.primary}
                      accentColor={themeColors.accent}
                    />
                  )}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProposalBuilderDialog;
