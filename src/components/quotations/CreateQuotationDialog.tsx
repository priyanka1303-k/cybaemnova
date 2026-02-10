import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, FileText, Plus, Trash2, Building2, User, MapPin, Receipt, AlertTriangle } from 'lucide-react';
import { useQuotations, QuotationLineItem } from '@/hooks/useQuotations';
import { useUsers } from '@/hooks/useUsers';
import { useServices } from '@/hooks/useServices';
import { useQuotationTemplates } from '@/hooks/useQuotationTemplates';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';
import { useClients } from '@/hooks/useClients';
import { CURRENCY_OPTIONS } from '@/types/crm';
import { GlobalClientSelector } from '@/components/clients/GlobalClientSelector';
import {
  calculateQuotationTotals,
  updateLineItemWithTotal,
  validateQuotationData,
} from '@/lib/quotationCalculations';


interface CreateQuotationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId?: string;
  closureId?: string;
  clientId?: string;
  defaultData?: {
    business_name: string;
    contact_person?: string;
    contact_email?: string;
    contact_phone?: string;
    expected_amount?: number;
    expected_currency?: string;
    interested_services?: string[];
  };
}

const CreateQuotationDialog: React.FC<CreateQuotationDialogProps> = ({
  open,
  onOpenChange,
  leadId,
  closureId,
  clientId: initialClientId,
  defaultData,
}) => {
  const { createQuotation } = useQuotations();
  const { users } = useUsers();
  const { services } = useServices();
  const { templates, defaultTemplate } = useQuotationTemplates();
  const { companyInfo } = useOrganizationSettings();
  const { clients } = useClients();

  const activeServices = services.filter(s => s.is_active);

  // Form state - Client Info
  const [clientId, setClientId] = useState(initialClientId || '');
  const [businessName, setBusinessName] = useState(defaultData?.business_name || '');
  const [contactPerson, setContactPerson] = useState(defaultData?.contact_person || '');
  const [contactEmail, setContactEmail] = useState(defaultData?.contact_email || '');
  const [contactPhone, setContactPhone] = useState(defaultData?.contact_phone || '');
  const [clientAddress, setClientAddress] = useState('');
  const [clientCountry, setClientCountry] = useState('IN');
  const [clientTaxType, setClientTaxType] = useState('GST');
  const [clientTaxId, setClientTaxId] = useState('');
  
  // Form state - Quotation Details
  const [subject, setSubject] = useState('');
  const [title, setTitle] = useState('');
  const [currency, setCurrency] = useState(defaultData?.expected_currency || 'INR');
  const [quotationOwnerId, setQuotationOwnerId] = useState('');
  const [shareWithClient, setShareWithClient] = useState(false);
  const [validTill, setValidTill] = useState('');
  
  // Line items
  const [lineItems, setLineItems] = useState<QuotationLineItem[]>([]);
  
  // Additional amounts
  const [discountPercent, setDiscountPercent] = useState(0);
  const [taxPercent, setTaxPercent] = useState(18);
  
  // Notes
  const [internalNotes, setInternalNotes] = useState('');
  const [clientNotes, setClientNotes] = useState('');
  const [termsConditions, setTermsConditions] = useState('');
  const [selectedTcTemplate, setSelectedTcTemplate] = useState('');
  
  // Validation
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Auto-populate from lead/deal services
  useEffect(() => {
    if (open && defaultData) {
      setBusinessName(defaultData.business_name || '');
      setContactPerson(defaultData.contact_person || '');
      setContactEmail(defaultData.contact_email || '');
      setContactPhone(defaultData.contact_phone || '');
      setCurrency(defaultData.expected_currency || 'INR');
      
      if (defaultData.business_name) {
        setSubject(`Quotation for ${defaultData.business_name}`);
      }
      
      if (defaultData.interested_services && defaultData.interested_services.length > 0) {
        const serviceItems: QuotationLineItem[] = defaultData.interested_services.map(serviceId => {
          const service = activeServices.find(s => s.id === serviceId);
          return {
            description: service?.name || 'Service',
            quantity: 1,
            unit_price: 0,
            total: 0,
          };
        });
        setLineItems(serviceItems);
      }
    }
  }, [open, defaultData, activeServices]);

  // Load default T&C template
  useEffect(() => {
    if (defaultTemplate && !termsConditions) {
      setTermsConditions(defaultTemplate.template_content);
      setSelectedTcTemplate(defaultTemplate.id);
    }
  }, [defaultTemplate]);

  const handleClientSelect = (selectedClientId: string | null, clientData?: any) => {
    setClientId(selectedClientId || '');
    if (clientData) {
      setBusinessName(clientData.business_name || '');
      setContactPerson(clientData.contact_person || '');
      setContactEmail(clientData.email || '');
      setContactPhone(clientData.mobile || '');
      setClientAddress(clientData.address || '');
      setClientCountry(clientData.country || 'IN');
      setClientTaxType(clientData.tax_type || 'GST');
      setClientTaxId(clientData.tax_id || '');
      if (clientData.preferred_currency) {
        setCurrency(clientData.preferred_currency);
      }
    }
  };

  const handleTcTemplateChange = (templateId: string) => {
    setSelectedTcTemplate(templateId);
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setTermsConditions(template.template_content);
    }
  };

  const addLineItem = () => {
    setLineItems([...lineItems, { description: '', quantity: 1, unit_price: 0, total: 0 }]);
  };

  const addServiceItem = (serviceId: string) => {
    const service = activeServices.find(s => s.id === serviceId);
    if (service) {
      setLineItems([...lineItems, {
        description: service.name,
        quantity: 1,
        unit_price: 0,
        total: 0,
      }]);
    }
  };

  // Use shared calculation engine for line item updates
  const handleUpdateLineItem = (index: number, field: keyof QuotationLineItem, value: string | number) => {
    const updated = [...lineItems];
    updated[index] = updateLineItemWithTotal(updated[index], field, value);
    setLineItems(updated);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  // Use shared calculation engine
  const calculations = useMemo(() => {
    return calculateQuotationTotals(lineItems, discountPercent, taxPercent);
  }, [lineItems, discountPercent, taxPercent]);

  const handleSubmit = async () => {
    if (!businessName) return;

    // Validate before save
    const errors = validateQuotationData(lineItems, discountPercent, taxPercent);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }
    setValidationErrors([]);

    // Save ALL calculated values explicitly - single source of truth
    await createQuotation.mutateAsync({
      lead_id: leadId,
      closure_id: closureId,
      client_id: clientId || undefined,
      business_name: businessName,
      contact_person: contactPerson || undefined,
      contact_email: contactEmail || undefined,
      contact_phone: contactPhone || undefined,
      title: subject || title || undefined,
      services: lineItems.map(li => li.description),
      line_items: lineItems,
      amount: calculations.subtotal,
      discount_amount: calculations.discountAmount,
      discount_percent: discountPercent,
      tax_amount: calculations.taxAmount,
      tax_percent: taxPercent,
      total_amount: calculations.grandTotal,
      currency,
      quotation_owner_id: quotationOwnerId || undefined,
      share_with_client: shareWithClient,
      valid_till: validTill || undefined,
      internal_notes: internalNotes || undefined,
      client_notes: clientNotes || undefined,
      terms_conditions: termsConditions || undefined,
    });

    onOpenChange(false);
    resetForm();
  };

  const resetForm = () => {
    setClientId('');
    setBusinessName('');
    setContactPerson('');
    setContactEmail('');
    setContactPhone('');
    setClientAddress('');
    setClientCountry('IN');
    setClientTaxType('GST');
    setClientTaxId('');
    setSubject('');
    setTitle('');
    setCurrency('INR');
    setQuotationOwnerId('');
    setShareWithClient(false);
    setValidTill('');
    setLineItems([]);
    setDiscountPercent(0);
    setTaxPercent(18);
    setInternalNotes('');
    setClientNotes('');
    setTermsConditions(defaultTemplate?.template_content || '');
    setValidationErrors([]);
  };

  const currencySymbol = CURRENCY_OPTIONS.find(c => c.value === currency)?.symbol || '₹';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[95vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Create Professional Quotation
          </DialogTitle>
        </DialogHeader>

        {/* Validation Errors */}
        {validationErrors.length > 0 && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <ul className="list-disc pl-4 space-y-1">
                {validationErrors.map((err, i) => (
                  <li key={i} className="text-sm">{err}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="client" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="client" className="flex items-center gap-1">
              <Building2 className="w-4 h-4" />
              Client
            </TabsTrigger>
            <TabsTrigger value="items" className="flex items-center gap-1">
              <Receipt className="w-4 h-4" />
              Items
            </TabsTrigger>
            <TabsTrigger value="terms" className="flex items-center gap-1">
              <FileText className="w-4 h-4" />
              Terms
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-1">
              <User className="w-4 h-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto">
            {/* Client Tab */}
            <TabsContent value="client" className="space-y-4 p-1">
              <Card>
                <CardContent className="pt-4 space-y-4">
                  <div className="space-y-2">
                    <Label>Select Existing Client</Label>
                    <GlobalClientSelector
                      value={clientId}
                      onSelect={handleClientSelect}
                      placeholder="Search client by name, mobile, or email..."
                    />
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Subject *</Label>
                      <Input
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="e.g., Quotation for Website Development"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Business Name *</Label>
                      <Input
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Client business name"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Contact Person</Label>
                      <Input
                        value={contactPerson}
                        onChange={(e) => setContactPerson(e.target.value)}
                        placeholder="Contact name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Email</Label>
                      <Input
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="Email address"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone</Label>
                      <Input
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="Phone number"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      Client Address
                    </Label>
                    <Textarea
                      value={clientAddress}
                      onChange={(e) => setClientAddress(e.target.value)}
                      placeholder="Full billing address"
                      rows={2}
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label>Country</Label>
                      <Select value={clientCountry} onValueChange={setClientCountry}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="IN">India</SelectItem>
                          <SelectItem value="US">United States</SelectItem>
                          <SelectItem value="AE">UAE</SelectItem>
                          <SelectItem value="GB">United Kingdom</SelectItem>
                          <SelectItem value="SG">Singapore</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Tax Type</Label>
                      <Select value={clientTaxType} onValueChange={setClientTaxType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="GST">GST</SelectItem>
                          <SelectItem value="VAT">VAT</SelectItem>
                          <SelectItem value="NONE">None</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Tax ID / GST</Label>
                      <Input
                        value={clientTaxId}
                        onChange={(e) => setClientTaxId(e.target.value)}
                        placeholder="GST / VAT number"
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
                </CardContent>
              </Card>
            </TabsContent>

            {/* Items Tab */}
            <TabsContent value="items" className="space-y-4 p-1">
              <Card>
                <CardContent className="pt-4 space-y-4">
                  {/* Quick add from services */}
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-medium">Line Items</Label>
                    <div className="flex items-center gap-2">
                      <Select onValueChange={addServiceItem}>
                        <SelectTrigger className="w-48">
                          <SelectValue placeholder="Add from catalog" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeServices.map((service) => (
                            <SelectItem key={service.id} value={service.id}>
                              {service.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button type="button" variant="outline" size="sm" onClick={addLineItem}>
                        <Plus className="w-4 h-4 mr-1" />
                        Custom Item
                      </Button>
                    </div>
                  </div>

                  {/* Line items table */}
                  <div className="border rounded-lg overflow-hidden">
                    <div className="bg-muted px-4 py-2 grid grid-cols-12 gap-2 text-sm font-medium">
                      <div className="col-span-5">Description</div>
                      <div className="col-span-2 text-center">Qty</div>
                      <div className="col-span-2 text-right">Unit Price</div>
                      <div className="col-span-2 text-right">Total</div>
                      <div className="col-span-1"></div>
                    </div>
                    
                    {lineItems.length === 0 ? (
                      <div className="p-8 text-center text-muted-foreground">
                        No items added. Select from catalog or add custom items.
                      </div>
                    ) : (
                      lineItems.map((item, index) => (
                        <div key={index} className="px-4 py-3 grid grid-cols-12 gap-2 items-center border-t">
                          <div className="col-span-5">
                            <Input
                              value={item.description}
                              onChange={(e) => handleUpdateLineItem(index, 'description', e.target.value)}
                              placeholder="Item description"
                            />
                          </div>
                          <div className="col-span-2">
                            <Input
                              type="number"
                              value={item.quantity}
                              onChange={(e) => handleUpdateLineItem(index, 'quantity', Math.max(1, parseInt(e.target.value) || 1))}
                              className="text-center"
                              min={1}
                            />
                          </div>
                          <div className="col-span-2">
                            <Input
                              type="number"
                              value={item.unit_price}
                              onChange={(e) => handleUpdateLineItem(index, 'unit_price', Math.max(0, parseFloat(e.target.value) || 0))}
                              className="text-right"
                              placeholder="0"
                              min={0}
                            />
                          </div>
                          <div className="col-span-2 text-right font-medium">
                            {currencySymbol}{item.total.toLocaleString()}
                          </div>
                          <div className="col-span-1 text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeLineItem(index)}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Totals section - Sticky summary */}
                  <div className="border rounded-lg p-4 bg-muted/50 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium">{currencySymbol}{calculations.subtotal.toLocaleString()}</span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Discount</span>
                        <Input
                          type="number"
                          value={discountPercent}
                          onChange={(e) => setDiscountPercent(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))}
                          className="w-20 h-8 text-center"
                          max={100}
                          min={0}
                        />
                        <span className="text-muted-foreground">%</span>
                      </div>
                      <span className="font-medium text-green-600">
                        -{currencySymbol}{calculations.discountAmount.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">{clientTaxType || 'Tax'}</span>
                        <Input
                          type="number"
                          value={taxPercent}
                          onChange={(e) => setTaxPercent(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))}
                          className="w-20 h-8 text-center"
                          max={100}
                          min={0}
                        />
                        <span className="text-muted-foreground">%</span>
                      </div>
                      <span className="font-medium">
                        +{currencySymbol}{calculations.taxAmount.toLocaleString()}
                      </span>
                    </div>

                    <Separator />

                    <div className="flex justify-between items-center text-lg">
                      <span className="font-semibold">Grand Total</span>
                      <span className="font-bold text-primary">
                        {currencySymbol}{calculations.grandTotal.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Terms Tab */}
            <TabsContent value="terms" className="space-y-4 p-1">
              <Card>
                <CardContent className="pt-4 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Terms & Conditions Template</Label>
                      {templates.length > 0 && (
                        <Select value={selectedTcTemplate} onValueChange={handleTcTemplateChange}>
                          <SelectTrigger className="w-64">
                            <SelectValue placeholder="Select template..." />
                          </SelectTrigger>
                          <SelectContent>
                            {templates.map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                {t.template_name}
                                {t.is_default && ' (Default)'}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                    <Textarea
                      value={termsConditions}
                      onChange={(e) => setTermsConditions(e.target.value)}
                      placeholder="Enter terms and conditions..."
                      rows={10}
                    />
                    <p className="text-xs text-muted-foreground">
                      You can edit the terms for this quotation. Original template remains unchanged.
                    </p>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label>Client Notes (Visible to client)</Label>
                    <Textarea
                      value={clientNotes}
                      onChange={(e) => setClientNotes(e.target.value)}
                      placeholder="Any notes for the client..."
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Internal Notes (Not visible to client)</Label>
                    <Textarea
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      placeholder="Internal notes for team..."
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Settings Tab */}
            <TabsContent value="settings" className="space-y-4 p-1">
              <Card>
                <CardContent className="pt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Quotation Owner</Label>
                      <Select value={quotationOwnerId} onValueChange={setQuotationOwnerId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Assign to..." />
                        </SelectTrigger>
                        <SelectContent>
                          {users.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.full_name || user.email}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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

                  {/* Share Control */}
                  <div className="flex items-center justify-between p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <div>
                      <Label className="text-base font-medium">Share with Client?</Label>
                      <p className="text-sm text-muted-foreground">
                        If disabled, quotation remains internal only until approved
                      </p>
                    </div>
                    <Switch
                      checked={shareWithClient}
                      onCheckedChange={setShareWithClient}
                    />
                  </div>

                  {/* Company branding info */}
                  <div className="p-4 bg-muted rounded-lg">
                    <Label className="text-base font-medium mb-2 block">Company Branding</Label>
                    <p className="text-sm text-muted-foreground">
                      Quotation will include: <strong>{companyInfo.name}</strong>
                      {companyInfo.logo_url && ' with company logo'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Configure company details in Settings → Organization
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </div>
        </Tabs>

        {/* Footer Actions */}
        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            {lineItems.length} item(s) | Total: <strong>{currencySymbol}{calculations.grandTotal.toLocaleString()}</strong>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createQuotation.isPending || !businessName || lineItems.length === 0}
            >
              {createQuotation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Create Quotation
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CreateQuotationDialog;
