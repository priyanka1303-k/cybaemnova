import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Trash2 } from 'lucide-react';
import type { ProposalLineItem } from '@/hooks/useProposals';

interface HardwareLineItemsEditorProps {
  lineItems: ProposalLineItem[];
  onLineItemsChange: (items: ProposalLineItem[]) => void;
  taxMode: string;
  onTaxModeChange: (mode: string) => void;
  taxRate: number;
  onTaxRateChange: (rate: number) => void;
  discountAmount: number;
  onDiscountAmountChange: (amount: number) => void;
  currency: string;
  deliveryTimeline: string;
  onDeliveryTimelineChange: (val: string) => void;
  warrantyDetails: string;
  onWarrantyDetailsChange: (val: string) => void;
  installationScope: string;
  onInstallationScopeChange: (val: string) => void;
}

const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED' };
  return symbols[currency] || currency;
};

export const HardwareLineItemsEditor: React.FC<HardwareLineItemsEditorProps> = ({
  lineItems, onLineItemsChange, taxMode, onTaxModeChange, taxRate, onTaxRateChange,
  discountAmount, onDiscountAmountChange, currency,
  deliveryTimeline, onDeliveryTimelineChange,
  warrantyDetails, onWarrantyDetailsChange,
  installationScope, onInstallationScopeChange,
}) => {
  const symbol = getCurrencySymbol(currency);

  const addItem = () => {
    const newItem: ProposalLineItem = {
      sr_no: lineItems.length + 1,
      item_name: '',
      description: '',
      quantity: 1,
      unit_price: 0,
      total_price: 0,
    };
    onLineItemsChange([...lineItems, newItem]);
  };

  const updateItem = (index: number, field: keyof ProposalLineItem, value: string | number) => {
    const updated = lineItems.map((item, i) => {
      if (i !== index) return item;
      const newItem = { ...item, [field]: value };
      if (field === 'quantity' || field === 'unit_price') {
        newItem.total_price = (newItem.quantity || 0) * (newItem.unit_price || 0);
      }
      return newItem;
    });
    onLineItemsChange(updated);
  };

  const removeItem = (index: number) => {
    const updated = lineItems.filter((_, i) => i !== index).map((item, i) => ({ ...item, sr_no: i + 1 }));
    onLineItemsChange(updated);
  };

  const calculations = useMemo(() => {
    const subtotal = lineItems.reduce((sum, item) => sum + (item.total_price || 0), 0);
    const afterDiscount = subtotal - (discountAmount || 0);
    let taxAmount = 0;
    let grandTotal = afterDiscount;

    if (taxMode === 'exclusive') {
      taxAmount = afterDiscount * ((taxRate || 0) / 100);
      grandTotal = afterDiscount + taxAmount;
    } else {
      // Inclusive: tax is included in the subtotal
      taxAmount = afterDiscount - (afterDiscount / (1 + (taxRate || 0) / 100));
      grandTotal = afterDiscount;
    }

    return { subtotal, afterDiscount, taxAmount, grandTotal };
  }, [lineItems, discountAmount, taxRate, taxMode]);

  const formatAmount = (amount: number) => {
    return `${symbol}${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(amount)}`;
  };

  return (
    <div className="space-y-4">
      {/* Line Items Table */}
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-12 text-xs">Sr</TableHead>
              <TableHead className="text-xs">Item Name</TableHead>
              <TableHead className="text-xs">Description</TableHead>
              <TableHead className="w-20 text-xs text-right">Qty</TableHead>
              <TableHead className="w-28 text-xs text-right">Unit Price</TableHead>
              <TableHead className="w-28 text-xs text-right">Total</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lineItems.map((item, index) => (
              <TableRow key={index}>
                <TableCell className="text-xs text-muted-foreground">{item.sr_no}</TableCell>
                <TableCell>
                  <Input className="h-8 text-xs" value={item.item_name} onChange={e => updateItem(index, 'item_name', e.target.value)} placeholder="e.g., Dell PowerEdge R750" />
                </TableCell>
                <TableCell>
                  <Input className="h-8 text-xs" value={item.description} onChange={e => updateItem(index, 'description', e.target.value)} placeholder="Specs/details" />
                </TableCell>
                <TableCell>
                  <Input type="number" className="h-8 text-xs text-right" min={1} value={item.quantity} onChange={e => updateItem(index, 'quantity', parseInt(e.target.value) || 1)} />
                </TableCell>
                <TableCell>
                  <Input type="number" className="h-8 text-xs text-right" min={0} value={item.unit_price} onChange={e => updateItem(index, 'unit_price', parseFloat(e.target.value) || 0)} />
                </TableCell>
                <TableCell className="text-xs text-right font-medium">{formatAmount(item.total_price)}</TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeItem(index)}><Trash2 className="w-3 h-3 text-destructive" /></Button>
                </TableCell>
              </TableRow>
            ))}
            {lineItems.length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground text-sm">No items added. Click "Add Item" to start.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Button variant="outline" size="sm" onClick={addItem}><Plus className="w-3 h-3 mr-1" /> Add Item</Button>

      {/* Tax & Calculation */}
      <div className="grid grid-cols-2 gap-3">
        <div><Label className="text-xs">Tax Mode</Label>
          <Select value={taxMode} onValueChange={onTaxModeChange}>
            <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="exclusive">Tax Exclusive (added on top)</SelectItem>
              <SelectItem value="inclusive">Tax Inclusive (included in price)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div><Label className="text-xs">GST / Tax Rate (%)</Label>
          <Select value={String(taxRate)} onValueChange={v => onTaxRateChange(Number(v))}>
            <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="0">0% (No Tax)</SelectItem>
              <SelectItem value="5">5%</SelectItem>
              <SelectItem value="12">12%</SelectItem>
              <SelectItem value="18">18% (Standard GST)</SelectItem>
              <SelectItem value="28">28%</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div><Label className="text-xs">Discount Amount ({symbol})</Label>
        <Input type="number" className="h-8" min={0} value={discountAmount} onChange={e => onDiscountAmountChange(parseFloat(e.target.value) || 0)} />
      </div>

      {/* Summary Box */}
      <Card className="border-2">
        <CardContent className="p-4 space-y-2">
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span className="font-medium">{formatAmount(calculations.subtotal)}</span></div>
          {discountAmount > 0 && <div className="flex justify-between text-sm"><span className="text-muted-foreground">Discount</span><span className="font-medium text-green-600">-{formatAmount(discountAmount)}</span></div>}
          {taxRate > 0 && <div className="flex justify-between text-sm"><span className="text-muted-foreground">GST ({taxRate}%) {taxMode === 'inclusive' ? '(Incl.)' : ''}</span><span className="font-medium">{formatAmount(calculations.taxAmount)}</span></div>}
          <div className="flex justify-between text-base font-bold pt-2 border-t border-primary/20">
            <span>Total Amount</span><span className="text-primary">{formatAmount(calculations.grandTotal)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Optional Sections */}
      <div className="space-y-3 pt-2">
        <p className="text-sm font-medium text-muted-foreground">Optional Sections</p>
        <div><Label className="text-xs">Delivery Timeline</Label>
          <Textarea className="text-xs" rows={2} value={deliveryTimeline} onChange={e => onDeliveryTimelineChange(e.target.value)} placeholder="e.g., 7-15 business days from order confirmation..." />
        </div>
        <div><Label className="text-xs">Warranty Details</Label>
          <Textarea className="text-xs" rows={2} value={warrantyDetails} onChange={e => onWarrantyDetailsChange(e.target.value)} placeholder="e.g., 3-year manufacturer warranty with on-site support..." />
        </div>
        <div><Label className="text-xs">Installation Scope</Label>
          <Textarea className="text-xs" rows={2} value={installationScope} onChange={e => onInstallationScopeChange(e.target.value)} placeholder="e.g., Professional rack mounting, network integration, testing..." />
        </div>
      </div>
    </div>
  );
};

export const calculateLineItemTotals = (lineItems: ProposalLineItem[], discountAmount: number, taxRate: number, taxMode: string) => {
  const subtotal = lineItems.reduce((sum, item) => sum + (item.total_price || 0), 0);
  const afterDiscount = subtotal - (discountAmount || 0);
  let taxAmount = 0;
  let grandTotal = afterDiscount;

  if (taxMode === 'exclusive') {
    taxAmount = afterDiscount * ((taxRate || 0) / 100);
    grandTotal = afterDiscount + taxAmount;
  } else {
    taxAmount = afterDiscount - (afterDiscount / (1 + (taxRate || 0) / 100));
    grandTotal = afterDiscount;
  }

  return { subtotal, taxAmount, grandTotal };
};
