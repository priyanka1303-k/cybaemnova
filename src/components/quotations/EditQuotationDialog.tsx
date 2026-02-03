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
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, FileText, Plus, Trash2, Edit, Building2, User, MapPin, Receipt, AlertTriangle, GitBranch } from 'lucide-react';
import { useQuotations, Quotation, QuotationLineItem, QuotationStatus } from '@/hooks/useQuotations';
import { useUsers } from '@/hooks/useUsers';
import { useServices } from '@/hooks/useServices';
import { useQuotationTemplates } from '@/hooks/useQuotationTemplates';
import { CURRENCY_OPTIONS } from '@/types/crm';
import { formatCurrency } from '@/lib/formatters';

interface EditQuotationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: Quotation;
}

// Statuses that allow editing
const EDITABLE_STATUSES: QuotationStatus[] = ['draft', 'rejected', 'revised'];

const EditQuotationDialog: React.FC<EditQuotationDialogProps> = ({
  open,
  onOpenChange,
  quotation,
}) => {
  const { updateQuotation } = useQuotations();
  const { users } = useUsers();
  const { services } = useServices();
  const { templates } = useQuotationTemplates();

  const activeServices = services.filter(s => s.is_active);

  // Check if quotation can be edited
  const canEdit = EDITABLE_STATUSES.includes(quotation.status);
  const isApprovedOrAccepted = quotation.status === 'approved' || quotation.approval_status === 'approved';

  // Form state - Client Info
  const [businessName, setBusinessName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  
  // Form state - Quotation Details
  const [subject, setSubject] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [quotationOwnerId, setQuotationOwnerId] = useState('');
  const [shareWithClient, setShareWithClient] = useState(false);
  const [validTill, setValidTill] = useState('');
  
  // Line items (main pricing)
  const [lineItems, setLineItems] = useState<QuotationLineItem[]>([]);
  
  // Additional amounts
  const [discountPercent, setDiscountPercent] = useState(0);
  const [taxPercent, setTaxPercent] = useState(18);
  
  // Notes
  const [internalNotes, setInternalNotes] = useState('');
  const [clientNotes, setClientNotes] = useState('');
  const [termsConditions, setTermsConditions] = useState('');
  const [selectedTcTemplate, setSelectedTcTemplate] = useState('');

  // Load quotation data
  useEffect(() => {
    if (open && quotation) {
      setBusinessName(quotation.business_name || '');
      setContactPerson(quotation.contact_person || '');
      setContactEmail(quotation.contact_email || '');
      setContactPhone(quotation.contact_phone || '');
      setSubject(quotation.title || '');
      setCurrency(quotation.currency || 'INR');
      setQuotationOwnerId(quotation.quotation_owner_id || '');
      setShareWithClient(quotation.share_with_client || false);
      setValidTill(quotation.valid_till ? quotation.valid_till.split('T')[0] : '');
      setDiscountPercent(quotation.discount_percent || 0);
      setInternalNotes(quotation.internal_notes || '');
      setClientNotes(quotation.client_notes || '');
      setTermsConditions(quotation.terms_conditions || '');
      
      // Parse line items
      const items = quotation.line_items as unknown as QuotationLineItem[];
      setLineItems(Array.isArray(items) ? items : []);
      
      // Calculate tax percent from existing data
      if (quotation.amount > 0 && quotation.tax_amount > 0) {
        const afterDiscount = quotation.amount - quotation.discount_amount;
        setTaxPercent(Math.round((quotation.tax_amount / afterDiscount) * 100));
      }
    }
  }, [open, quotation]);

  // Handle TC template selection
  const handleTcTemplateChange = (templateId: string) => {
    setSelectedTcTemplate(templateId);
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setTermsConditions(template.template_content);
    }
  };

  // Add line item
  const addLineItem = () => {
    setLineItems([...lineItems, { description: '', quantity: 1, unit_price: 0, total: 0 }]);
  };

  // Add from service catalog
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

  // Update line item
  const updateLineItem = (index: number, field: keyof QuotationLineItem, value: string | number) => {
    const updated = [...lineItems];
    updated[index] = { ...updated[index], [field]: value };
    updated[index].total = updated[index].quantity * updated[index].unit_price;
    setLineItems(updated);
  };

  // Remove line item
  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  // Calculate totals
  const calculations = useMemo(() => {
    const subtotal = lineItems.reduce((sum, item) => sum + item.total, 0);
    const discountAmount = subtotal * (discountPercent / 100);
    const afterDiscount = subtotal - discountAmount;
    const taxAmount = afterDiscount * (taxPercent / 100);
    const grandTotal = afterDiscount + taxAmount;
    
    return {
      subtotal,
      discountAmount,
      afterDiscount,
      taxAmount,
      grandTotal,
    };
  }, [lineItems, discountPercent, taxPercent]);

  const handleSubmit = async () => {
    if (!canEdit) return;
    if (!businessName || lineItems.length === 0) return;

    // Update creates a new version (handled by DB trigger if exists)
    await updateQuotation.mutateAsync({
      id: quotation.id,
      business_name: businessName,
      contact_person: contactPerson || undefined,
      contact_email: contactEmail || undefined,
      contact_phone: contactPhone || undefined,
      title: subject || undefined,
      services: lineItems.map(li => li.description),
      line_items: lineItems,
      amount: calculations.subtotal,
      discount_amount: calculations.discountAmount,
      discount_percent: discountPercent,
      tax_amount: calculations.taxAmount,
      currency,
      quotation_owner_id: quotationOwnerId || undefined,
      share_with_client: shareWithClient,
      valid_till: validTill || undefined,
      internal_notes: internalNotes || undefined,
      client_notes: clientNotes || undefined,
      terms_conditions: termsConditions || undefined,
    });

    onOpenChange(false);
  };

  const currencySymbol = CURRENCY_OPTIONS.find(c => c.value === currency)?.symbol || '₹';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[95vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="w-5 h-5" />
            Edit Quotation #{quotation.quotation_number}
            {quotation.current_version > 1 && (
              <Badge variant="outline" className="ml-2">
                <GitBranch className="w-3 h-3 mr-1" />
                v{quotation.current_version}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* Warning if not editable */}
        {!canEdit && (
          <Alert variant="destructive" className="mb-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              This quotation cannot be edited because it is {quotation.status}.
              {isApprovedOrAccepted && ' Approved or accepted quotations are locked.'}
            </AlertDescription>
          </Alert>
        )}

        {/* Versioning notice */}
        {canEdit && quotation.current_version >= 1 && (
          <Alert className="mb-4">
            <GitBranch className="h-4 w-4" />
            <AlertDescription>
              Editing will save changes. Previous versions are preserved in history.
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
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Subject *</Label>
                      <Input
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="e.g., Quotation for Website Development"
                        disabled={!canEdit}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Business Name *</Label>
                      <Input
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Client business name"
                        disabled={!canEdit}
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
                        disabled={!canEdit}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Email</Label>
                      <Input
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="Email address"
                        disabled={!canEdit}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone</Label>
                      <Input
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="Phone number"
                        disabled={!canEdit}
                      />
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
                    {canEdit && (
                      <div className="flex items-center gap-2">
                        <Select onValueChange={addServiceItem} disabled={!canEdit}>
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
                        <Button type="button" variant="outline" size="sm" onClick={addLineItem} disabled={!canEdit}>
                          <Plus className="w-4 h-4 mr-1" />
                          Custom Item
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Line items table */}
                  <div className="space-y-2">
                    {lineItems.map((item, index) => (
                      <div key={index} className="grid grid-cols-12 gap-2 items-center p-2 border rounded-lg">
                        <div className="col-span-5">
                          <Input
                            value={item.description}
                            onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                            placeholder="Description"
                            disabled={!canEdit}
                          />
                        </div>
                        <div className="col-span-2">
                          <Input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) => updateLineItem(index, 'quantity', parseInt(e.target.value) || 1)}
                            placeholder="Qty"
                            disabled={!canEdit}
                          />
                        </div>
                        <div className="col-span-2">
                          <Input
                            type="number"
                            min={0}
                            value={item.unit_price}
                            onChange={(e) => updateLineItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                            placeholder="Unit Price"
                            disabled={!canEdit}
                          />
                        </div>
                        <div className="col-span-2 text-right font-medium">
                          {formatCurrency(item.total, currency)}
                        </div>
                        <div className="col-span-1 text-right">
                          {canEdit && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive"
                              onClick={() => removeLineItem(index)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                    
                    {lineItems.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground border rounded-lg">
                        No items added yet. Add from catalog or create custom items.
                      </div>
                    )}
                  </div>

                  <Separator />

                  {/* Totals section */}
                  <div className="space-y-2 max-w-sm ml-auto">
                    <div className="flex justify-between text-sm">
                      <span>Subtotal</span>
                      <span className="font-medium">{formatCurrency(calculations.subtotal, currency)}</span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className="text-sm">Discount (%)</span>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={discountPercent}
                        onChange={(e) => setDiscountPercent(parseFloat(e.target.value) || 0)}
                        className="w-20 h-8"
                        disabled={!canEdit}
                      />
                      <span className="text-sm text-muted-foreground ml-auto">
                        -{formatCurrency(calculations.discountAmount, currency)}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className="text-sm">Tax (%)</span>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={taxPercent}
                        onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)}
                        className="w-20 h-8"
                        disabled={!canEdit}
                      />
                      <span className="text-sm text-muted-foreground ml-auto">
                        +{formatCurrency(calculations.taxAmount, currency)}
                      </span>
                    </div>
                    
                    <Separator />
                    
                    <div className="flex justify-between text-lg font-bold">
                      <span>Grand Total</span>
                      <span className="text-primary">{formatCurrency(calculations.grandTotal, currency)}</span>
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
                    <Label>Load T&C Template</Label>
                    <Select value={selectedTcTemplate} onValueChange={handleTcTemplateChange} disabled={!canEdit}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a template" />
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

                  <div className="space-y-2">
                    <Label>Terms & Conditions</Label>
                    <Textarea
                      value={termsConditions}
                      onChange={(e) => setTermsConditions(e.target.value)}
                      placeholder="Terms and conditions..."
                      rows={8}
                      disabled={!canEdit}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Client Notes (Visible to client)</Label>
                    <Textarea
                      value={clientNotes}
                      onChange={(e) => setClientNotes(e.target.value)}
                      placeholder="Notes for the client..."
                      rows={3}
                      disabled={!canEdit}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Internal Notes (Not visible to client)</Label>
                    <Textarea
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      placeholder="Internal notes..."
                      rows={3}
                      disabled={!canEdit}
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
                      <Label>Currency</Label>
                      <Select value={currency} onValueChange={setCurrency} disabled={!canEdit}>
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
                    <div className="space-y-2">
                      <Label>Valid Till</Label>
                      <Input
                        type="date"
                        value={validTill}
                        onChange={(e) => setValidTill(e.target.value)}
                        disabled={!canEdit}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Assign To</Label>
                    <Select value={quotationOwnerId} onValueChange={setQuotationOwnerId} disabled={!canEdit}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select owner" />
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

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <Label>Share with Client</Label>
                      <p className="text-xs text-muted-foreground">
                        Make this quotation visible in client portal
                      </p>
                    </div>
                    <Switch
                      checked={shareWithClient}
                      onCheckedChange={setShareWithClient}
                      disabled={!canEdit}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </div>
        </Tabs>

        {/* Footer */}
        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            Status: <Badge variant="outline">{quotation.status}</Badge>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit} 
              disabled={!canEdit || updateQuotation.isPending || lineItems.length === 0}
            >
              {updateQuotation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {canEdit ? 'Save Changes' : 'Cannot Edit'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditQuotationDialog;
