import React, { useState } from 'react';
import FounderLayout from '@/components/layout/FounderLayout';
import { useTargetManagement, TARGET_TYPE_LABELS, TARGET_LEVEL_LABELS, TargetType, TargetLevel } from '@/hooks/useTargetManagement';
import { useTeamManagement } from '@/hooks/useTeamManagement';
import { useServices } from '@/hooks/useServices';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Loader2, Plus, Lock, Trash2, Target, Users, Briefcase } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import { format, startOfMonth, addMonths } from 'date-fns';

const FounderTargets: React.FC = () => {
  const [selectedMonth, setSelectedMonth] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const { targets, isLoading, createTarget, lockTarget, deleteTarget } = useTargetManagement(selectedMonth);
  const { teamMembers } = useTeamManagement();
  const { services } = useServices();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState({
    target_level: 'person' as TargetLevel,
    target_type: 'revenue' as TargetType,
    user_id: '',
    service_id: '',
    pod: '',
    target_value: '',
    notes: '',
  });

  const handleAdd = async () => {
    await createTarget.mutateAsync({
      target_level: formData.target_level,
      target_type: formData.target_type,
      user_id: formData.target_level === 'person' ? formData.user_id : null,
      service_id: formData.target_level === 'service' ? formData.service_id : null,
      pod: formData.target_level === 'pod' ? (formData.pod as 'india' | 'global') : null,
      target_month: selectedMonth,
      target_value: parseFloat(formData.target_value),
      notes: formData.notes || null,
    });
    setIsAddOpen(false);
    setFormData({
      target_level: 'person',
      target_type: 'revenue',
      user_id: '',
      service_id: '',
      pod: '',
      target_value: '',
      notes: '',
    });
  };

  // Generate month options
  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const date = addMonths(startOfMonth(new Date()), i - 6);
    return {
      value: format(date, 'yyyy-MM-dd'),
      label: format(date, 'MMMM yyyy'),
    };
  });

  // Group targets by level
  const personTargets = targets.filter(t => t.target_level === 'person');
  const serviceTargets = targets.filter(t => t.target_level === 'service');
  const podTargets = targets.filter(t => t.target_level === 'pod');

  const getLevelIcon = (level: TargetLevel) => {
    switch (level) {
      case 'person': return <Users className="w-4 h-4" />;
      case 'service': return <Briefcase className="w-4 h-4" />;
      case 'pod': return <Target className="w-4 h-4" />;
    }
  };

  const renderTargetTable = (targetList: typeof targets, title: string, icon: React.ReactNode) => (
    <div className="bg-card border rounded-xl overflow-hidden">
      <div className="p-4 border-b flex items-center gap-2">
        {icon}
        <h3 className="font-semibold">{title}</h3>
        <Badge variant="secondary">{targetList.length}</Badge>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Target</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Value</TableHead>
            <TableHead>Status</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {targetList.map((target) => (
            <TableRow key={target.id}>
              <TableCell className="font-medium">
                {target.user_name || target.service_name || target.pod?.toUpperCase()}
              </TableCell>
              <TableCell>
                <Badge variant="outline">{TARGET_TYPE_LABELS[target.target_type]}</Badge>
              </TableCell>
              <TableCell className="text-right font-semibold">
                {target.target_type === 'revenue' || target.target_type === 'pipeline_value' || target.target_type === 'mrr'
                  ? formatCurrency(target.target_value)
                  : target.target_value.toLocaleString()}
              </TableCell>
              <TableCell>
                {target.is_locked ? (
                  <Badge className="bg-muted text-muted-foreground">
                    <Lock className="w-3 h-3 mr-1" /> Locked
                  </Badge>
                ) : (
                  <Badge className="bg-success/10 text-success">Active</Badge>
                )}
              </TableCell>
              <TableCell>
                <div className="flex gap-1">
                  {!target.is_locked && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => lockTarget.mutate(target.id)}
                        title="Lock target"
                      >
                        <Lock className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteTarget.mutate(target.id)}
                        className="text-destructive"
                        title="Delete target"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
          {targetList.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                No targets set
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <FounderLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Target Management</h1>
          <p className="text-muted-foreground">Set and lock monthly targets by person, service, or pod</p>
        </div>
        <div className="flex gap-3">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => setIsAddOpen(true)}>
            <Plus className="w-4 h-4 mr-2" /> Add Target
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-6">
          {renderTargetTable(personTargets, 'Person Targets', <Users className="w-5 h-5 text-primary" />)}
          {renderTargetTable(serviceTargets, 'Service Targets', <Briefcase className="w-5 h-5 text-blue-500" />)}
          {renderTargetTable(podTargets, 'Pod Targets', <Target className="w-5 h-5 text-green-500" />)}
        </div>
      )}

      {/* Add Target Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Target</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Target Level</Label>
                <Select
                  value={formData.target_level}
                  onValueChange={(v) => setFormData({ ...formData, target_level: v as TargetLevel })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TARGET_LEVEL_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Target Type</Label>
                <Select
                  value={formData.target_type}
                  onValueChange={(v) => setFormData({ ...formData, target_type: v as TargetType })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TARGET_TYPE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {formData.target_level === 'person' && (
              <div className="space-y-2">
                <Label>Person</Label>
                <Select value={formData.user_id} onValueChange={(v) => setFormData({ ...formData, user_id: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select person" />
                  </SelectTrigger>
                  <SelectContent>
                    {teamMembers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {formData.target_level === 'service' && (
              <div className="space-y-2">
                <Label>Service</Label>
                <Select value={formData.service_id} onValueChange={(v) => setFormData({ ...formData, service_id: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select service" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {formData.target_level === 'pod' && (
              <div className="space-y-2">
                <Label>Pod</Label>
                <Select value={formData.pod} onValueChange={(v) => setFormData({ ...formData, pod: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select pod" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="india">India</SelectItem>
                    <SelectItem value="global">Global</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>Target Value</Label>
              <Input
                type="number"
                value={formData.target_value}
                onChange={(e) => setFormData({ ...formData, target_value: e.target.value })}
                placeholder="Enter target value"
              />
            </div>

            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Input
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Any notes about this target"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={createTarget.isPending || !formData.target_value}>
              {createTarget.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Create Target
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FounderLayout>
  );
};

export default FounderTargets;
