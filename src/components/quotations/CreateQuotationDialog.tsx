import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Loader2, FileText, Plus, Trash2, Sparkles } from 'lucide-react';
import { useQuotations, QuotationLineItem } from '@/hooks/useQuotations';
import { useUsers } from '@/hooks/useUsers';
import { useServices } from '@/hooks/useServices';
import { useAIPricing } from '@/hooks/useAIPricing';
import { CURRENCY_OPTIONS } from '@/types/crm';
import { formatCurrency } from '@/lib/formatters';
import { MultiSelect } from '@/components/ui/multi-select';
import AIPricingAdvisor from './AIPricingAdvisor';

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
  clientId,
  defaultData,
}) => {
  const { createQuotation } = useQuotations();
  const { users } = useUsers();
  const { services } = useServices();
  
  const activeServices = services.filter(s => s.is_active);
  const serviceOptions = activeServices.map(s => ({ value: s.id, label: s.name }));

  // Form state
  const [title, setTitle] = useState('');
  const [businessName, setBusinessName] = useState(defaultData?.business_name || '');
  const [contactPerson, setContactPerson] = useState(defaultData?.contact_person || '');
  const [contactEmail, setContactEmail] = useState(defaultData?.contact_email || '');
  const [contactPhone, setContactPhone] = useState(defaultData?.contact_phone || '');
  const [selectedServices, setSelectedServices] = useState<string[]>(defaultData?.interested_services || []);
  const [amount, setAmount] = useState(defaultData?.expected_amount?.toString() || '');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [taxAmount, setTaxAmount] = useState('0');
  const [currency, setCurrency] = useState(defaultData?.expected_currency || 'INR');
  const [quotationOwnerId, setQuotationOwnerId] = useState('');
  const [shareWithClient, setShareWithClient] = useState(false);
  const [validTill, setValidTill] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [clientNotes, setClientNotes] = useState('');
  const [termsConditions, setTermsConditions] = useState('');
  
  // Line items
  const [lineItems, setLineItems] = useState<QuotationLineItem[]>([]);

  // Reset form when dialog opens
  React.useEffect(() => {
    if (open && defaultData) {
      setBusinessName(defaultData.business_name || '');
      setContactPerson(defaultData.contact_person || '');
      setContactEmail(defaultData.contact_email || '');
      setContactPhone(defaultData.contact_phone || '');
      setAmount(defaultData.expected_amount?.toString() || '');
      setCurrency(defaultData.expected_currency || 'INR');
      setSelectedServices(defaultData.interested_services || []);
    }
  }, [open, defaultData]);

  const addLineItem = () => {
    setLineItems([...lineItems, { description: '', quantity: 1, unit_price: 0, total: 0 }]);
  };

  const updateLineItem = (index: number, field: keyof QuotationLineItem, value: string | number) => {
    const updated = [...lineItems];
    updated[index] = { ...updated[index], [field]: value };
    // Recalculate total
    updated[index].total = updated[index].quantity * updated[index].unit_price;
    setLineItems(updated);
  };

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    const baseAmount = parseFloat(amount) || 0;
    const discount = parseFloat(discountAmount) || 0;
    const tax = parseFloat(taxAmount) || 0;
    const lineItemsTotal = lineItems.reduce((sum, item) => sum + item.total, 0);
    return baseAmount + lineItemsTotal - discount + tax;
  };

  const handleSubmit = async () => {
    if (!businessName || !amount) return;

    await createQuotation.mutateAsync({
      lead_id: leadId,
      closure_id: closureId,
      client_id: clientId,
      business_name: businessName,
      contact_person: contactPerson || undefined,
      contact_email: contactEmail || undefined,
      contact_phone: contactPhone || undefined,
      title: title || undefined,
      services: selectedServices,
      line_items: lineItems,
      amount: parseFloat(amount),
      discount_amount: parseFloat(discountAmount) || 0,
      tax_amount: parseFloat(taxAmount) || 0,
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
    setTitle('');
    setBusinessName('');
    setContactPerson('');
    setContactEmail('');
    setContactPhone('');
    setSelectedServices([]);
    setAmount('');
    setDiscountAmount('0');
    setTaxAmount('0');
    setCurrency('INR');
    setQuotationOwnerId('');
    setShareWithClient(false);
    setValidTill('');
    setInternalNotes('');
    setClientNotes('');
    setTermsConditions('');
    setLineItems([]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Create Quotation
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Quotation title"
                />
              </div>
              <div className="space-y-2">
                <Label>Business Name *</Label>
                <Input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Business name"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Contact Person</Label>
                <Input
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="Contact person"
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
          </div>

          {/* Services */}
          <div className="space-y-2">
            <Label>Services</Label>
            <MultiSelect
              options={serviceOptions}
              selected={selectedServices}
              onChange={setSelectedServices}
              placeholder="Select services..."
            />
          </div>

          {/* Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Line Items</Label>
              <Button type="button" variant="outline" size="sm" onClick={addLineItem}>
                <Plus className="w-4 h-4 mr-1" />
                Add Item
              </Button>
            </div>
            {lineItems.map((item, index) => (
              <div key={index} className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                <Input
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                  className="flex-1"
                />
                <Input
                  type="number"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => updateLineItem(index, 'quantity', parseInt(e.target.value) || 0)}
                  className="w-20"
                />
                <Input
                  type="number"
                  placeholder="Price"
                  value={item.unit_price}
                  onChange={(e) => updateLineItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                  className="w-28"
                />
                <span className="w-24 text-right font-medium">
                  {formatCurrency(item.total)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeLineItem(index)}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>

          {/* Pricing */}
          <div className="grid grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Amount *</Label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Discount</Label>
              <Input
                type="number"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="space-y-2">
              <Label>Tax (GST)</Label>
              <Input
                type="number"
                value={taxAmount}
                onChange={(e) => setTaxAmount(e.target.value)}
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

          {/* Total */}
          <div className="bg-primary/10 p-4 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="font-medium">Total Amount</span>
              <span className="text-xl font-bold">{formatCurrency(calculateTotal())}</span>
            </div>
          </div>

          {/* Assignment & Sharing */}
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

          {/* Share Control - CRITICAL */}
          <div className="flex items-center justify-between p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <div>
              <Label className="text-base font-medium">Share with Client?</Label>
              <p className="text-sm text-muted-foreground">
                If disabled, quotation remains internal only
              </p>
            </div>
            <Switch
              checked={shareWithClient}
              onCheckedChange={setShareWithClient}
            />
          </div>

          {/* Notes */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Internal Notes (Not visible to client)</Label>
              <Textarea
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="Notes for internal use..."
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label>Client Notes</Label>
              <Textarea
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                placeholder="Notes for client..."
                rows={2}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Terms & Conditions</Label>
            <Textarea
              value={termsConditions}
              onChange={(e) => setTermsConditions(e.target.value)}
              placeholder="Enter terms and conditions..."
              rows={3}
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createQuotation.isPending || !businessName || !amount}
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
