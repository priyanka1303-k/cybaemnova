import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Plus, Edit2, Trash2, ShieldAlert, DollarSign } from 'lucide-react';
import { usePricingGuardrails, PricingGuardrail } from '@/hooks/usePricingGuardrails';
import { useServices } from '@/hooks/useServices';
import { CURRENCY_OPTIONS } from '@/types/crm';
import { formatCurrency } from '@/lib/formatters';

const ROLE_OPTIONS = [
  { value: 'sales_executive', label: 'Sales Executive' },
  { value: 'branch_manager', label: 'Branch Manager' },
  { value: 'admin', label: 'Admin' },
];

const PricingGuardrailsConfig: React.FC = () => {
  const { guardrails, isLoading, createGuardrail, updateGuardrail, deleteGuardrail } = usePricingGuardrails();
  const { services } = useServices();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [serviceId, setServiceId] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [minimumPrice, setMinimumPrice] = useState('');
  const [recommendedMin, setRecommendedMin] = useState('');
  const [recommendedMax, setRecommendedMax] = useState('');
  const [maximumPrice, setMaximumPrice] = useState('');
  const [requiresApproval, setRequiresApproval] = useState(true);
  const [approvalRole, setApprovalRole] = useState('admin');

  const activeServices = services.filter(s => s.is_active);

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setServiceId('');
    setCurrency('INR');
    setMinimumPrice('');
    setRecommendedMin('');
    setRecommendedMax('');
    setMaximumPrice('');
    setRequiresApproval(true);
    setApprovalRole('admin');
  };

  const startEdit = (guardrail: PricingGuardrail) => {
    setEditingId(guardrail.id);
    setServiceId(guardrail.service_id);
    setCurrency(guardrail.currency);
    setMinimumPrice(guardrail.minimum_price.toString());
    setRecommendedMin(guardrail.recommended_min?.toString() || '');
    setRecommendedMax(guardrail.recommended_max?.toString() || '');
    setMaximumPrice(guardrail.maximum_price?.toString() || '');
    setRequiresApproval(guardrail.requires_approval_below_min);
    setApprovalRole(guardrail.approval_role);
    setShowForm(true);
  };

  const handleSave = async () => {
    const data = {
      service_id: serviceId,
      currency,
      minimum_price: parseFloat(minimumPrice),
      recommended_min: recommendedMin ? parseFloat(recommendedMin) : null,
      recommended_max: recommendedMax ? parseFloat(recommendedMax) : null,
      maximum_price: maximumPrice ? parseFloat(maximumPrice) : null,
      requires_approval_below_min: requiresApproval,
      approval_role: approvalRole,
      is_active: true,
    };

    if (editingId) {
      await updateGuardrail.mutateAsync({ id: editingId, ...data });
    } else {
      await createGuardrail.mutateAsync(data);
    }
    resetForm();
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" />
            Pricing Guardrails
          </CardTitle>
          <CardDescription>
            Define minimum and maximum pricing per service to prevent revenue leakage
          </CardDescription>
        </div>
        <Button size="sm" onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4 mr-1" />
          Add Guardrail
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {showForm && (
          <div className="bg-muted p-4 rounded-lg space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>Service *</Label>
                <Select value={serviceId} onValueChange={setServiceId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select service..." />
                  </SelectTrigger>
                  <SelectContent>
                    {activeServices.map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
              <div className="space-y-2">
                <Label>Minimum Price *</Label>
                <Input
                  type="number"
                  value={minimumPrice}
                  onChange={(e) => setMinimumPrice(e.target.value)}
                  placeholder="5000"
                />
              </div>
              <div className="space-y-2">
                <Label>Maximum Price</Label>
                <Input
                  type="number"
                  value={maximumPrice}
                  onChange={(e) => setMaximumPrice(e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>Recommended Min</Label>
                <Input
                  type="number"
                  value={recommendedMin}
                  onChange={(e) => setRecommendedMin(e.target.value)}
                  placeholder="Suggested min"
                />
              </div>
              <div className="space-y-2">
                <Label>Recommended Max</Label>
                <Input
                  type="number"
                  value={recommendedMax}
                  onChange={(e) => setRecommendedMax(e.target.value)}
                  placeholder="Suggested max"
                />
              </div>
              <div className="space-y-2">
                <Label>Approval Role</Label>
                <Select value={approvalRole} onValueChange={setApprovalRole}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_OPTIONS.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        {role.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2 pt-6">
                <Switch
                  checked={requiresApproval}
                  onCheckedChange={setRequiresApproval}
                />
                <Label className="text-sm">Require approval below min</Label>
              </div>
            </div>

            <div className="flex gap-2">
              <Button size="sm" onClick={handleSave} disabled={!serviceId || !minimumPrice}>
                {editingId ? 'Update' : 'Add'} Guardrail
              </Button>
              <Button size="sm" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Service</TableHead>
              <TableHead>Currency</TableHead>
              <TableHead>Min Price</TableHead>
              <TableHead>Recommended Range</TableHead>
              <TableHead>Max Price</TableHead>
              <TableHead>Approval</TableHead>
              <TableHead className="w-20">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {guardrails.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  No pricing guardrails configured
                </TableCell>
              </TableRow>
            ) : (
              guardrails.map((guardrail) => (
                <TableRow key={guardrail.id}>
                  <TableCell className="font-medium">
                    {guardrail.service?.name || 'Unknown Service'}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{guardrail.currency}</Badge>
                  </TableCell>
                  <TableCell className="font-mono">
                    {formatCurrency(guardrail.minimum_price)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {guardrail.recommended_min && guardrail.recommended_max
                      ? `${formatCurrency(guardrail.recommended_min)} - ${formatCurrency(guardrail.recommended_max)}`
                      : '-'}
                  </TableCell>
                  <TableCell className="font-mono">
                    {guardrail.maximum_price ? formatCurrency(guardrail.maximum_price) : '-'}
                  </TableCell>
                  <TableCell>
                    {guardrail.requires_approval_below_min ? (
                      <Badge className="bg-amber-100 text-amber-700">
                        {ROLE_OPTIONS.find((r) => r.value === guardrail.approval_role)?.label}
                      </Badge>
                    ) : (
                      <Badge variant="outline">Auto</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => startEdit(guardrail)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteGuardrail.mutate(guardrail.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default PricingGuardrailsConfig;
