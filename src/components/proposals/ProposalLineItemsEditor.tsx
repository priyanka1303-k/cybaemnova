import React, { useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-react';

export interface ProposalLineItem {
  sr_no: number;
  item_name: string;
  description: string;
  quantity: number;
  rate: number;
  tax_percent: number;
  total: number;
}

interface ProposalLineItemsEditorProps {
  lineItems: ProposalLineItem[];
  onLineItemsChange: (items: ProposalLineItem[]) => void;
  currency: string;
  discountAmount: number;
  onDiscountAmountChange: (amount: number) => void;
}

const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED' };
  return symbols[currency] || currency;
};

const formatAmount = (amount: number, symbol: string) =>
  `${symbol}${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`;

export const calculateProposalLineItemTotals = (items: ProposalLineItem[], discountAmount: number) => {
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.rate), 0);
  const totalTax = items.reduce((sum, item) => {
    const lineTotal = item.quantity * item.rate;
    return sum + (lineTotal * (item.tax_percent / 100));
  }, 0);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const grandTotal = afterDiscount + totalTax;
  return { subtotal, totalTax, afterDiscount, grandTotal };
};

const ProposalLineItemsEditor: React.FC<ProposalLineItemsEditorProps> = ({
  lineItems, onLineItemsChange, currency, discountAmount, onDiscountAmountChange,
}) => {
  const symbol = getCurrencySymbol(currency);

  const addItem = () => {
    onLineItemsChange([...lineItems, {
      sr_no: lineItems.length + 1,
      item_name: '',
      description: '',
      quantity: 1,
      rate: 0,
      tax_percent: 18,
      total: 0,
    }]);
  };

  const updateItem = (index: number, field: keyof ProposalLineItem, value: string | number) => {
    const updated = lineItems.map((item, i) => {
      if (i !== index) return item;
      const newItem = { ...item, [field]: value };
      const lineSubtotal = newItem.quantity * newItem.rate;
      const lineTax = lineSubtotal * (newItem.tax_percent / 100);
      newItem.total = lineSubtotal + lineTax;
      return newItem;
    });
    onLineItemsChange(updated);
  };

  const removeItem = (index: number) => {
    onLineItemsChange(lineItems.filter((_, i) => i !== index).map((item, i) => ({ ...item, sr_no: i + 1 })));
  };

  const calc = useMemo(() => calculateProposalLineItemTotals(lineItems, discountAmount), [lineItems, discountAmount]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-semibold">Pricing Table</Label>
        <Button variant="outline" size="sm" onClick={addItem}>
          <Plus className="w-3 h-3 mr-1" /> Add Item
        </Button>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table style={{ tableLayout: 'fixed' }}>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-8 text-xs">#</TableHead>
              <TableHead className="text-xs" style={{ width: '28%' }}>Item Details</TableHead>
              <TableHead className="text-xs text-right" style={{ width: '10%' }}>Qty</TableHead>
              <TableHead className="text-xs text-right" style={{ width: '16%' }}>Rate</TableHead>
              <TableHead className="text-xs text-right" style={{ width: '12%' }}>Tax %</TableHead>
              <TableHead className="text-xs text-right" style={{ width: '18%' }}>Total</TableHead>
              <TableHead className="w-8"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lineItems.map((item, index) => (
              <React.Fragment key={index}>
                {/* Row 1: Item details */}
                <TableRow className="border-b-0">
                  <TableCell className="text-xs text-muted-foreground font-mono pb-1">{item.sr_no}</TableCell>
                  <TableCell className="pb-1">
                    <Input className="h-7 text-xs" value={item.item_name} onChange={e => updateItem(index, 'item_name', e.target.value)} placeholder="Service / Item name" />
                  </TableCell>
                  <TableCell className="pb-1">
                    <Input type="number" className="h-7 text-xs text-right" min={1} value={item.quantity} onChange={e => updateItem(index, 'quantity', parseInt(e.target.value) || 1)} />
                  </TableCell>
                  <TableCell className="pb-1">
                    <Input type="number" className="h-7 text-xs text-right" min={0} value={item.rate} onChange={e => updateItem(index, 'rate', parseFloat(e.target.value) || 0)} />
                  </TableCell>
                  <TableCell className="pb-1">
                    <Select value={String(item.tax_percent)} onValueChange={v => updateItem(index, 'tax_percent', Number(v))}>
                      <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">0%</SelectItem>
                        <SelectItem value="5">5%</SelectItem>
                        <SelectItem value="12">12%</SelectItem>
                        <SelectItem value="18">18%</SelectItem>
                        <SelectItem value="28">28%</SelectItem>
                      </SelectContent>
                    </Select>
                    {item.tax_percent > 0 && (
                      <span className="text-[10px] text-muted-foreground tabular-nums block text-right mt-0.5">
                        {formatAmount(item.quantity * item.rate * (item.tax_percent / 100), symbol)}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-right font-semibold tabular-nums pb-1">
                    {formatAmount(item.total, symbol)}
                  </TableCell>
                  <TableCell className="pb-1">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeItem(index)}>
                      <Trash2 className="w-3 h-3 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
                {/* Row 2: Description spanning full width */}
                <TableRow className="border-b">
                  <TableCell className="pt-0"></TableCell>
                  <TableCell colSpan={6} className="pt-0 pb-2">
                    <Textarea
                      className="text-xs min-h-[36px] resize-none bg-muted/30"
                      rows={1}
                      value={item.description}
                      onChange={e => updateItem(index, 'description', e.target.value)}
                      placeholder="Item description (multi-line supported)..."
                    />
                  </TableCell>
                </TableRow>
              </React.Fragment>
            ))}
            {lineItems.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-sm">
                  No items added yet. Click "Add Item" to build your pricing table.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Discount */}
      <div className="max-w-xs">
        <Label className="text-xs">Discount ({symbol})</Label>
        <Input type="number" className="h-8" min={0} value={discountAmount} onChange={e => onDiscountAmountChange(parseFloat(e.target.value) || 0)} />
      </div>

      {/* Summary */}
      {lineItems.length > 0 && (
        <Card className="border-2 border-primary/20">
          <CardContent className="p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium tabular-nums">{formatAmount(calc.subtotal, symbol)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Discount</span>
                <span className="font-medium text-green-600 tabular-nums">-{formatAmount(discountAmount, symbol)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tax</span>
              <span className="font-medium tabular-nums">{formatAmount(calc.totalTax, symbol)}</span>
            </div>
            <div className="flex justify-between text-base font-bold pt-2 border-t">
              <span>Grand Total</span>
              <span className="text-primary tabular-nums">{formatAmount(calc.grandTotal, symbol)}</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProposalLineItemsEditor;
