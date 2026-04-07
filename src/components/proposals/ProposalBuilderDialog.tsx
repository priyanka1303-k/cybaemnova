import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Loader2, FileText, Sparkles, Download, Send, Eye } from 'lucide-react';
import RichTextEditor from '@/components/proposals/RichTextEditor';
import { useProposals, useProposalTemplates, CreateProposalData, type ProposalLineItem } from '@/hooks/useProposals';
import { HardwareLineItemsEditor, calculateLineItemTotals } from '@/components/proposals/HardwareLineItemsEditor';
import TMResourceEditor, { type TMResource, calculateTMTotals } from '@/components/proposals/TMResourceEditor';
import { useAIRouter } from '@/hooks/useAIRouter';
import { CURRENCY_OPTIONS } from '@/types/crm';
import { formatCurrency } from '@/lib/formatters';
import { toast } from 'sonner';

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

const ProposalBuilderDialog: React.FC<ProposalBuilderDialogProps> = ({
  open,
  onOpenChange,
  leadId,
  closureId,
  quotationId,
  clientId,
  defaultData,
}) => {
  const { createProposal } = useProposals();
  const { templates } = useProposalTemplates();
  const { askGeneral, isLoading: aiLoading } = useAIRouter();

  const [activeTab, setActiveTab] = useState('basics');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');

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
  const [proposalType, setProposalType] = useState<'fixed_price' | 'time_material'>('fixed_price');
  const [tmResources, setTmResources] = useState<TMResource[]>([]);
  const [billingType, setBillingType] = useState('hourly');
  const [paymentFrequency, setPaymentFrequency] = useState('monthly');
  const [engagementNotes, setEngagementNotes] = useState('');
  const [assumptions, setAssumptions] = useState('');

  // Apply template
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

  // Update cover title when client name changes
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
          prompt = `Write a professional executive summary for a business proposal to ${clientName} (${clientIndustry} industry). 
Services offered: ${defaultData?.services?.join(', ') || 'IT Services'}.
Keep it concise (3-4 paragraphs), professional, and focused on business value.`;
          break;
        case 'scope':
          prompt = `Create a detailed scope of services section for: ${defaultData?.services?.join(', ') || 'IT Services'}.
Include typical deliverables and timeline milestones. Format with bullet points.`;
          break;
        case 'why_us':
          prompt = `Write a compelling "Why Choose Us" section for Cybaem Nova, an IT services company.
Highlight expertise, reliability, customer success, and value proposition. Keep it professional and persuasive.`;
          break;
      }

      const result = await askGeneral(prompt, context);
      if (result.success && typeof result.response === 'string') {
        switch (section) {
          case 'executive_summary':
            setExecutiveSummary(result.response);
            break;
          case 'scope':
            setScopeOfServices(result.response);
            break;
          case 'why_us':
            setWhyUs(result.response);
            break;
        }
        toast.success('AI content generated');
      }
    } catch (error) {
      toast.error('Failed to generate AI content');
    }
  };

  const handleSubmit = async () => {
    if (!clientName) {
      toast.error('Client name is required');
      return;
    }

    // Calculate totals based on proposal type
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

    await createProposal.mutateAsync({
      lead_id: leadId,
      closure_id: closureId,
      quotation_id: quotationId,
      client_id: clientId,
      client_name: clientName,
      client_industry: clientIndustry,
      client_country: clientCountry,
      contact_person: contactPerson,
      contact_email: contactEmail,
      cover_title: coverTitle,
      executive_summary: executiveSummary,
      about_company: aboutCompany,
      scope_of_services: scopeOfServices,
      deliverables,
      timeline,
      commercials_summary: commercialsSummary,
      why_us: whyUs,
      terms_and_next_steps: termsAndNextSteps,
      total_amount: finalAmount,
      currency,
      valid_till: validTill || undefined,
      use_company_branding: useCompanyBranding,
      line_items: hasLineItems && !isTM ? lineItems : undefined,
      subtotal: calcSubtotal,
      tax_mode: taxMode,
      tax_rate: taxRate,
      tax_amount: calcTaxAmount,
      discount_amount: discountAmount || undefined,
      delivery_timeline: deliveryTimeline || undefined,
      warranty_details: warrantyDetails || undefined,
      installation_scope: installationScope || undefined,
      proposal_type: proposalType,
      billing_type: isTM ? billingType : undefined,
      payment_frequency: isTM ? paymentFrequency : undefined,
      engagement_notes: isTM ? engagementNotes : undefined,
      assumptions: isTM ? assumptions : undefined,
      tm_resources: isTM && hasTMResources ? tmResources : undefined,
    });

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Create Sales Proposal
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Proposal Type & Template Selection */}
          <div className="space-y-3">
            <div className="flex gap-2">
              <Button
                type="button"
                variant={proposalType === 'fixed_price' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setProposalType('fixed_price')}
                className="flex-1"
              >
                Fixed Price Proposal
              </Button>
              <Button
                type="button"
                variant={proposalType === 'time_material' ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setProposalType('time_material');
                  if (!coverTitle.includes('Time & Material')) {
                    setCoverTitle(`Time & Material Proposal for ${clientName || ''}`);
                  }
                }}
                className="flex-1"
              >
                Time & Material (T&M)
              </Button>
            </div>
            <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
              <div className="flex-1 space-y-1">
                <Label>Start from Template</Label>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a template..." />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.template_name} {t.is_default && '(Default)'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={useCompanyBranding}
                  onCheckedChange={setUseCompanyBranding}
                />
                <Label className="text-sm">Use Company Branding</Label>
              </div>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="basics">Basics</TabsTrigger>
              <TabsTrigger value="content">Content</TabsTrigger>
              <TabsTrigger value="scope">Scope</TabsTrigger>
              {proposalType === 'time_material' ? (
                <TabsTrigger value="resources">Resources & Rates</TabsTrigger>
              ) : (
                <TabsTrigger value="hardware">Hardware Items</TabsTrigger>
              )}
              <TabsTrigger value="commercials">Commercials</TabsTrigger>
              <TabsTrigger value="terms">Terms</TabsTrigger>
            </TabsList>

            {/* Basics Tab */}
            <TabsContent value="basics" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cover Title</Label>
                  <Input
                    value={coverTitle}
                    onChange={(e) => setCoverTitle(e.target.value)}
                    placeholder="Proposal title"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Client Name *</Label>
                  <Input
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Client or company name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Industry</Label>
                  <Input
                    value={clientIndustry}
                    onChange={(e) => setClientIndustry(e.target.value)}
                    placeholder="e.g., Healthcare, Finance"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Country</Label>
                  <Input
                    value={clientCountry}
                    onChange={(e) => setClientCountry(e.target.value)}
                    placeholder="Country"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Valid Till</Label>
                  <Input
                    type="date"
                    value={validTill}
                    onChange={(e) => setValidTill(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Contact Person</Label>
                  <Input
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    placeholder="Contact name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Contact Email</Label>
                  <Input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="Email address"
                  />
                </div>
              </div>
            </TabsContent>

            {/* Content Tab */}
            <TabsContent value="content" className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Executive Summary</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => generateAIContent('executive_summary')}
                    disabled={aiLoading}
                  >
                    {aiLoading ? (
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4 mr-1" />
                    )}
                    AI Generate
                  </Button>
                </div>
                <Textarea
                  value={executiveSummary}
                  onChange={(e) => setExecutiveSummary(e.target.value)}
                  placeholder="Brief overview of the proposal and value proposition..."
                  rows={5}
                />
              </div>

              <div className="space-y-2">
                <Label>About Cybaem Nova</Label>
                <Textarea
                  value={aboutCompany}
                  onChange={(e) => setAboutCompany(e.target.value)}
                  placeholder="Company overview, expertise, and credentials..."
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Why Choose Us</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => generateAIContent('why_us')}
                    disabled={aiLoading}
                  >
                    {aiLoading ? (
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4 mr-1" />
                    )}
                    AI Generate
                  </Button>
                </div>
                <Textarea
                  value={whyUs}
                  onChange={(e) => setWhyUs(e.target.value)}
                  placeholder="Differentiators, case highlights, value proposition..."
                  rows={4}
                />
              </div>
            </TabsContent>

            {/* Scope Tab */}
            <TabsContent value="scope" className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Scope of Services</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => generateAIContent('scope')}
                    disabled={aiLoading}
                  >
                    {aiLoading ? (
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4 mr-1" />
                    )}
                    AI Generate
                  </Button>
                </div>
                <Textarea
                  value={scopeOfServices}
                  onChange={(e) => setScopeOfServices(e.target.value)}
                  placeholder="Detailed services included in this proposal..."
                  rows={6}
                />
              </div>

              <div className="space-y-2">
                <Label>Deliverables</Label>
                <Textarea
                  value={deliverables}
                  onChange={(e) => setDeliverables(e.target.value)}
                  placeholder="List of deliverables and milestones..."
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label>Timeline</Label>
                <Textarea
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  placeholder="Project timeline and phases..."
                  rows={3}
                />
              </div>
            </TabsContent>

            {/* Hardware Items Tab */}
            <TabsContent value="hardware" className="space-y-4">
              <HardwareLineItemsEditor
                lineItems={lineItems}
                onLineItemsChange={setLineItems}
                taxMode={taxMode}
                onTaxModeChange={setTaxMode}
                taxRate={taxRate}
                onTaxRateChange={setTaxRate}
                discountAmount={discountAmount}
                onDiscountAmountChange={setDiscountAmount}
                currency={currency}
                deliveryTimeline={deliveryTimeline}
                onDeliveryTimelineChange={setDeliveryTimeline}
                warrantyDetails={warrantyDetails}
                onWarrantyDetailsChange={setWarrantyDetails}
                installationScope={installationScope}
                onInstallationScopeChange={setInstallationScope}
              />
            </TabsContent>

            {/* T&M Resources Tab */}
            <TabsContent value="resources" className="space-y-4">
              <TMResourceEditor
                resources={tmResources}
                onResourcesChange={setTmResources}
                billingType={billingType}
                onBillingTypeChange={setBillingType}
                paymentFrequency={paymentFrequency}
                onPaymentFrequencyChange={setPaymentFrequency}
                engagementNotes={engagementNotes}
                onEngagementNotesChange={setEngagementNotes}
                assumptions={assumptions}
                onAssumptionsChange={setAssumptions}
                currency={currency}
                discountAmount={discountAmount}
                onDiscountAmountChange={setDiscountAmount}
                taxRate={taxRate}
                onTaxRateChange={setTaxRate}
              />
            </TabsContent>

            <TabsContent value="commercials" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Total Amount</Label>
                  <Input
                    type="number"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCY_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="p-4 bg-primary/10 rounded-lg">
                <p className="text-lg font-semibold">
                  Total: {formatCurrency(parseFloat(totalAmount) || 0)}
                </p>
              </div>

              <div className="space-y-2">
                <Label>Commercials Summary</Label>
                <RichTextEditor
                  content={commercialsSummary}
                  onChange={setCommercialsSummary}
                  placeholder="Payment terms, milestones, additional notes..."
                  minHeight="100px"
                />
              </div>
            </TabsContent>

            {/* Terms Tab */}
            <TabsContent value="terms" className="space-y-4">
              <div className="space-y-2">
                <Label>Terms & Next Steps</Label>
                <RichTextEditor
                  content={termsAndNextSteps}
                  onChange={setTermsAndNextSteps}
                  placeholder="Acceptance terms, next steps, contact details..."
                  minHeight="150px"
                />
              </div>
            </TabsContent>
          </Tabs>

          {/* Actions */}
          <div className="flex justify-between items-center pt-4 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleSubmit}
                disabled={createProposal.isPending || !clientName}
              >
                <Eye className="w-4 h-4 mr-2" />
                Save as Draft
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={createProposal.isPending || !clientName}
              >
                {createProposal.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Create Proposal
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProposalBuilderDialog;
