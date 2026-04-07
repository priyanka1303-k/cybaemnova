import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Trash2, Users, Clock, IndianRupee } from 'lucide-react';

export interface TMResource {
  sr_no: number;
  role: string;
  resource_type: string;
  rate: number;
  rate_unit: 'hour' | 'day';
  estimated_hours: number;
  total: number;
}

interface TMResourceEditorProps {
  resources: TMResource[];
  onResourcesChange: (resources: TMResource[]) => void;
  billingType: string;
  onBillingTypeChange: (type: string) => void;
  paymentFrequency: string;
  onPaymentFrequencyChange: (freq: string) => void;
  engagementNotes: string;
  onEngagementNotesChange: (notes: string) => void;
  assumptions: string;
  onAssumptionsChange: (assumptions: string) => void;
  currency: string;
  discountAmount: number;
  onDiscountAmountChange: (amount: number) => void;
  taxRate: number;
  onTaxRateChange: (rate: number) => void;
}

const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED' };
  return symbols[currency] || currency;
};

const formatAmount = (amount: number, symbol: string) =>
  `${symbol}${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`;

export const calculateTMTotals = (resources: TMResource[], discountAmount: number, taxRate: number) => {
  const subtotal = resources.reduce((sum, r) => sum + r.total, 0);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const taxAmount = afterDiscount * (taxRate / 100);
  const grandTotal = afterDiscount + taxAmount;
  const totalHours = resources.reduce((sum, r) => sum + r.estimated_hours, 0);
  return { subtotal, afterDiscount, taxAmount, grandTotal, totalHours };
};

const ROLE_PRESETS = [
  'Developer', 'Senior Developer', 'Tech Lead', 'Architect',
  'DevOps Engineer', 'QA Engineer', 'UI/UX Designer', 'Project Manager',
  'Business Analyst', 'L1 Support', 'L2 Support', 'L3 Support',
  'Cloud Engineer', 'Data Engineer', 'Security Engineer',
];

const RESOURCE_TYPES = [
  'Frontend', 'Backend', 'Full Stack', 'Mobile', 'Cloud/Infra',
  'QA/Testing', 'Design', 'Management', 'Support', 'DevOps', 'Data', 'Security',
];

const TMResourceEditor: React.FC<TMResourceEditorProps> = ({
  resources, onResourcesChange,
  billingType, onBillingTypeChange,
  paymentFrequency, onPaymentFrequencyChange,
  engagementNotes, onEngagementNotesChange,
  assumptions, onAssumptionsChange,
  currency, discountAmount, onDiscountAmountChange,
  taxRate, onTaxRateChange,
}) => {
  const symbol = getCurrencySymbol(currency);
  const calc = useMemo(() => calculateTMTotals(resources, discountAmount, taxRate), [resources, discountAmount, taxRate]);

  const addResource = () => {
    onResourcesChange([...resources, {
      sr_no: resources.length + 1,
      role: '',
      resource_type: '',
      rate: 0,
      rate_unit: billingType === 'daily' ? 'day' : 'hour',
      estimated_hours: 0,
      total: 0,
    }]);
  };

  const updateResource = (index: number, field: keyof TMResource, value: string | number) => {
    const updated = resources.map((item, i) => {
      if (i !== index) return item;
      const newItem = { ...item, [field]: value };
      newItem.total = newItem.rate * newItem.estimated_hours;
      return newItem;
    });
    onResourcesChange(updated);
  };

  const removeResource = (index: number) => {
    onResourcesChange(resources.filter((_, i) => i !== index).map((r, i) => ({ ...r, sr_no: i + 1 })));
  };

  return (
    <div className="space-y-6">
      {/* Engagement Model */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Engagement Model
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Billing Type</Label>
              <Select value={billingType} onValueChange={onBillingTypeChange}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="hourly">Hourly Billing</SelectItem>
                  <SelectItem value="daily">Daily Billing</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Payment Frequency</Label>
              <Select value={paymentFrequency} onValueChange={onPaymentFrequencyChange}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="biweekly">Bi-Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Engagement Notes</Label>
            <Textarea
              value={engagementNotes}
              onChange={(e) => onEngagementNotesChange(e.target.value)}
              placeholder="Invoicing cycle, ramp-up period, minimum commitment..."
              rows={2}
            />
          </div>
        </CardContent>
      </Card>

      {/* Resource & Rate Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            Resource & Rate Table
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-10">#</TableHead>
                  <TableHead className="w-[160px]">Role</TableHead>
                  <TableHead className="w-[130px]">Resource Type</TableHead>
                  <TableHead className="w-[130px]">Rate ({symbol}/{billingType === 'daily' ? 'day' : 'hr'})</TableHead>
                  <TableHead className="w-[100px]">Est. {billingType === 'daily' ? 'Days' : 'Hours'}</TableHead>
                  <TableHead className="w-[120px] text-right">Total</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resources.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No resources added. Click "Add Resource" to begin.
                    </TableCell>
                  </TableRow>
                ) : (
                  resources.map((resource, index) => (
                    <TableRow key={index}>
                      <TableCell className="text-muted-foreground text-xs">{resource.sr_no}</TableCell>
                      <TableCell>
                        <Select value={resource.role} onValueChange={(v) => updateResource(index, 'role', v)}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            {ROLE_PRESETS.map((r) => (
                              <SelectItem key={r} value={r}>{r}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Select value={resource.resource_type} onValueChange={(v) => updateResource(index, 'resource_type', v)}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Type" />
                          </SelectTrigger>
                          <SelectContent>
                            {RESOURCE_TYPES.map((t) => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          className="h-8 text-xs"
                          value={resource.rate || ''}
                          onChange={(e) => updateResource(index, 'rate', parseFloat(e.target.value) || 0)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          className="h-8 text-xs"
                          value={resource.estimated_hours || ''}
                          onChange={(e) => updateResource(index, 'estimated_hours', parseFloat(e.target.value) || 0)}
                        />
                      </TableCell>
                      <TableCell className="text-right font-medium text-xs">
                        {formatAmount(resource.total, symbol)}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeResource(index)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <Button variant="outline" size="sm" onClick={addResource} className="mt-3 gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Add Resource
          </Button>

          {/* Totals */}
          {resources.length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs">Discount Amount</Label>
                  <Input
                    type="number"
                    value={discountAmount || ''}
                    onChange={(e) => onDiscountAmountChange(parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className="h-8"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Tax Rate (%)</Label>
                  <Input
                    type="number"
                    value={taxRate}
                    onChange={(e) => onTaxRateChange(parseFloat(e.target.value) || 0)}
                    className="h-8"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Total Est. {billingType === 'daily' ? 'Days' : 'Hours'}</Label>
                  <div className="h-8 flex items-center px-3 bg-muted rounded-md text-sm font-medium">
                    {calc.totalHours}
                  </div>
                </div>
              </div>

              <div className="border rounded-lg overflow-hidden mt-3">
                <div className="flex justify-between p-2.5 bg-muted/50 text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">{formatAmount(calc.subtotal, symbol)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between p-2.5 border-t text-sm">
                    <span className="text-green-600">Discount</span>
                    <span className="font-medium text-green-600">-{formatAmount(discountAmount, symbol)}</span>
                  </div>
                )}
                <div className="flex justify-between p-2.5 border-t text-sm">
                  <span className="text-muted-foreground">Tax ({taxRate}%)</span>
                  <span className="font-medium">{formatAmount(calc.taxAmount, symbol)}</span>
                </div>
                <div className="flex justify-between p-3 bg-primary text-primary-foreground text-sm">
                  <span className="font-semibold">Estimated Grand Total</span>
                  <span className="font-bold text-base">{formatAmount(calc.grandTotal, symbol)}</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assumptions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Assumptions & Conditions</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={assumptions}
            onChange={(e) => onAssumptionsChange(e.target.value)}
            placeholder={"• Scope may evolve based on project requirements\n• Billing is based on actual effort logged\n• Client approval required for scope changes\n• Resources can be scaled up/down with 2 weeks notice"}
            rows={4}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default TMResourceEditor;
