import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAdvancedIncentives, IncentivePlan, IncentiveSlab } from '@/hooks/useAdvancedIncentives';
import { formatCurrency } from '@/lib/formatters';
import { Plus, Edit, Trash2, Layers, Loader2 } from 'lucide-react';

const INCENTIVE_TYPES = [
  { value: 'percentage', label: 'Percentage of Value' },
  { value: 'slab', label: 'Slab-based' },
  { value: 'fixed', label: 'Fixed Amount' },
  { value: 'hybrid', label: 'Hybrid (Base + %)' },
];

const INCENTIVE_BASIS = [
  { value: 'deal_value', label: 'Deal Value' },
  { value: 'collected_payment', label: 'Collected Payment' },
  { value: 'mrr', label: 'MRR' },
  { value: 'renewals', label: 'Renewals' },
];

const FREQUENCIES = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

export const IncentivePlanManager: React.FC = () => {
  const { plans, createPlan, updatePlan, isAdmin, isBranchManager, isLoading } = useAdvancedIncentives();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<IncentivePlan | null>(null);
  const [newPlan, setNewPlan] = useState<Partial<IncentivePlan>>({
    plan_name: '',
    description: '',
    incentive_type: 'percentage',
    incentive_basis: 'deal_value',
    frequency: 'monthly',
    min_target_percentage: 0,
    min_deal_value: 0,
    base_value: 0,
    percentage_value: 10,
    slabs: [],
    is_default: false,
  });
  const [slabs, setSlabs] = useState<IncentiveSlab[]>([]);

  const canManage = isAdmin || isBranchManager;

  const resetForm = () => {
    setNewPlan({
      plan_name: '',
      description: '',
      incentive_type: 'percentage',
      incentive_basis: 'deal_value',
      frequency: 'monthly',
      min_target_percentage: 0,
      min_deal_value: 0,
      base_value: 0,
      percentage_value: 10,
      slabs: [],
      is_default: false,
    });
    setSlabs([]);
    setEditingPlan(null);
  };

  const handleEdit = (plan: IncentivePlan) => {
    setEditingPlan(plan);
    setNewPlan(plan);
    setSlabs(plan.slabs || []);
    setIsDialogOpen(true);
  };

  const handleAddSlab = () => {
    setSlabs([...slabs, { min: 0, max: null, percentage: 10, label: `Slab ${slabs.length + 1}` }]);
  };

  const handleRemoveSlab = (index: number) => {
    setSlabs(slabs.filter((_, i) => i !== index));
  };

  const handleUpdateSlab = (index: number, field: keyof IncentiveSlab, value: number | string | null) => {
    const updated = [...slabs];
    updated[index] = { ...updated[index], [field]: value };
    setSlabs(updated);
  };

  const handleSave = async () => {
    const planData = { ...newPlan, slabs };
    
    if (editingPlan) {
      await updatePlan.mutateAsync({ id: editingPlan.id, ...planData });
    } else {
      await createPlan.mutateAsync(planData);
    }
    
    setIsDialogOpen(false);
    resetForm();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Incentive Plans</h3>
          <p className="text-sm text-muted-foreground">Configure different incentive structures</p>
        </div>
        {canManage && (
          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Plan
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingPlan ? 'Edit Plan' : 'Create Incentive Plan'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Plan Name *</Label>
                    <Input
                      value={newPlan.plan_name}
                      onChange={(e) => setNewPlan({ ...newPlan, plan_name: e.target.value })}
                      placeholder="e.g., Standard Sales Plan"
                    />
                  </div>
                  <div>
                    <Label>Frequency</Label>
                    <Select value={newPlan.frequency} onValueChange={(v) => setNewPlan({ ...newPlan, frequency: v as IncentivePlan['frequency'] })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {FREQUENCIES.map(f => (
                          <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Description</Label>
                  <Textarea
                    value={newPlan.description || ''}
                    onChange={(e) => setNewPlan({ ...newPlan, description: e.target.value })}
                    placeholder="Plan description..."
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Incentive Type</Label>
                    <Select value={newPlan.incentive_type} onValueChange={(v) => setNewPlan({ ...newPlan, incentive_type: v as IncentivePlan['incentive_type'] })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {INCENTIVE_TYPES.map(t => (
                          <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Incentive Basis</Label>
                    <Select value={newPlan.incentive_basis} onValueChange={(v) => setNewPlan({ ...newPlan, incentive_basis: v as IncentivePlan['incentive_basis'] })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {INCENTIVE_BASIS.map(b => (
                          <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Percentage/Fixed values */}
                {(newPlan.incentive_type === 'percentage' || newPlan.incentive_type === 'hybrid') && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label>Percentage Value</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          value={newPlan.percentage_value}
                          onChange={(e) => setNewPlan({ ...newPlan, percentage_value: Number(e.target.value) })}
                        />
                        <span>%</span>
                      </div>
                    </div>
                    {newPlan.incentive_type === 'hybrid' && (
                      <div>
                        <Label>Base Amount</Label>
                        <div className="flex items-center gap-2">
                          <span>₹</span>
                          <Input
                            type="number"
                            value={newPlan.base_value}
                            onChange={(e) => setNewPlan({ ...newPlan, base_value: Number(e.target.value) })}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {newPlan.incentive_type === 'fixed' && (
                  <div>
                    <Label>Fixed Amount per Deal</Label>
                    <div className="flex items-center gap-2">
                      <span>₹</span>
                      <Input
                        type="number"
                        value={newPlan.base_value}
                        onChange={(e) => setNewPlan({ ...newPlan, base_value: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                )}

                {/* Slabs for slab-based */}
                {newPlan.incentive_type === 'slab' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="flex items-center gap-2">
                        <Layers className="h-4 w-4" />
                        Incentive Slabs
                      </Label>
                      <Button type="button" variant="outline" size="sm" onClick={handleAddSlab}>
                        <Plus className="h-4 w-4 mr-1" />
                        Add Slab
                      </Button>
                    </div>
                    {slabs.map((slab, index) => (
                      <div key={index} className="flex items-center gap-2 p-3 border rounded-lg">
                        <div className="flex-1 grid gap-2 md:grid-cols-4">
                          <div>
                            <Label className="text-xs">Label</Label>
                            <Input
                              value={slab.label}
                              onChange={(e) => handleUpdateSlab(index, 'label', e.target.value)}
                              placeholder="Slab name"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Min Value</Label>
                            <Input
                              type="number"
                              value={slab.min}
                              onChange={(e) => handleUpdateSlab(index, 'min', Number(e.target.value))}
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Max Value</Label>
                            <Input
                              type="number"
                              value={slab.max ?? ''}
                              onChange={(e) => handleUpdateSlab(index, 'max', e.target.value ? Number(e.target.value) : null)}
                              placeholder="No limit"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Percentage</Label>
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                value={slab.percentage ?? ''}
                                onChange={(e) => handleUpdateSlab(index, 'percentage', Number(e.target.value))}
                              />
                              <span className="text-sm">%</span>
                            </div>
                          </div>
                        </div>
                        <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveSlab(index)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                    {slabs.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">No slabs defined. Add slabs to configure tier-based incentives.</p>
                    )}
                  </div>
                )}

                {/* Eligibility */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Min Target Achievement %</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        value={newPlan.min_target_percentage}
                        onChange={(e) => setNewPlan({ ...newPlan, min_target_percentage: Number(e.target.value) })}
                      />
                      <span>%</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Minimum target to qualify</p>
                  </div>
                  <div>
                    <Label>Min Deal Value</Label>
                    <div className="flex items-center gap-2">
                      <span>₹</span>
                      <Input
                        type="number"
                        value={newPlan.min_deal_value}
                        onChange={(e) => setNewPlan({ ...newPlan, min_deal_value: Number(e.target.value) })}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Deals below this don't count</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={newPlan.is_default}
                    onCheckedChange={(checked) => setNewPlan({ ...newPlan, is_default: checked })}
                  />
                  <Label>Set as Default Plan</Label>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }}>Cancel</Button>
                <Button onClick={handleSave} disabled={!newPlan.plan_name || createPlan.isPending || updatePlan.isPending}>
                  {editingPlan ? 'Update Plan' : 'Create Plan'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plan Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Basis</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Status</TableHead>
                {canManage && <TableHead>Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.map(plan => (
                <TableRow key={plan.id}>
                  <TableCell>
                    <div>
                      <span className="font-medium">{plan.plan_name}</span>
                      {plan.is_default && <Badge variant="secondary" className="ml-2">Default</Badge>}
                    </div>
                    {plan.description && <p className="text-xs text-muted-foreground">{plan.description}</p>}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">{plan.incentive_type}</Badge>
                  </TableCell>
                  <TableCell className="capitalize">{plan.incentive_basis.replace('_', ' ')}</TableCell>
                  <TableCell className="capitalize">{plan.frequency}</TableCell>
                  <TableCell>
                    {plan.incentive_type === 'percentage' && `${plan.percentage_value}%`}
                    {plan.incentive_type === 'fixed' && formatCurrency(plan.base_value)}
                    {plan.incentive_type === 'hybrid' && `${formatCurrency(plan.base_value)} + ${plan.percentage_value}%`}
                    {plan.incentive_type === 'slab' && `${plan.slabs.length} slabs`}
                  </TableCell>
                  <TableCell>
                    <Badge variant={plan.is_active ? 'default' : 'secondary'}>
                      {plan.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  {canManage && (
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(plan)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
              {plans.length === 0 && (
                <TableRow>
                  <TableCell colSpan={canManage ? 7 : 6} className="text-center text-muted-foreground py-8">
                    No incentive plans created yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default IncentivePlanManager;
