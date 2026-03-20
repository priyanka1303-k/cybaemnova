import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSLADefinitions } from '@/hooks/useSLADefinitions';
import { Plus, Trash2, Shield } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const SERVICE_TYPES = ['Support', 'Installation', 'Maintenance', 'Cloud', 'Software', 'Network', 'Security', 'AMC'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];

const SLAManagementTab: React.FC = () => {
  const { slaDefinitions, createSLA, deleteSLA } = useSLADefinitions();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    service_type: 'Support',
    priority: 'medium',
    response_hours: 4,
    resolution_hours: 24,
    escalation_after_hours: 8,
    escalate_to: '',
  });

  const { data: managers = [] } = useQuery({
    queryKey: ['managers-for-sla'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name').order('full_name');
      return data || [];
    },
  });

  const handleCreate = () => {
    createSLA.mutate({
      ...form,
      escalate_to: form.escalate_to || null,
    } as any, {
      onSuccess: () => {
        setShowCreate(false);
        setForm({ service_type: 'Support', priority: 'medium', response_hours: 4, resolution_hours: 24, escalation_after_hours: 8, escalate_to: '' });
      },
    });
  };

  const grouped = SERVICE_TYPES.reduce((acc, type) => {
    acc[type] = slaDefinitions.filter(s => s.service_type === type);
    return acc;
  }, {} as Record<string, typeof slaDefinitions>);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">SLA Definitions</h2>
        <Button size="sm" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4 mr-1" />Add SLA Rule</Button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.entries(grouped).filter(([, rules]) => rules.length > 0).map(([type, rules]) => (
          <Card key={type}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="h-4 w-4 text-primary" />
                <span className="font-medium text-sm">{type}</span>
              </div>
              <div className="space-y-2">
                {rules.map(rule => (
                  <div key={rule.id} className="flex items-center justify-between p-2 rounded bg-muted/50 text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant={rule.priority === 'critical' ? 'destructive' : rule.priority === 'high' ? 'default' : 'secondary'} className="text-[9px]">{rule.priority}</Badge>
                      <span>Response: {rule.response_hours}h</span>
                      <span>· Resolution: {rule.resolution_hours}h</span>
                      {rule.escalation_after_hours && <span>· Escalate: {rule.escalation_after_hours}h</span>}
                    </div>
                    <Button variant="ghost" size="sm" className="h-5 w-5 p-0 text-destructive" onClick={() => deleteSLA.mutate(rule.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
        {slaDefinitions.length === 0 && <p className="text-sm text-muted-foreground col-span-2 text-center py-8">No SLA rules configured</p>}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add SLA Rule</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Service Type</Label>
              <Select value={form.service_type} onValueChange={v => setForm(f => ({ ...f, service_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{SERVICE_TYPES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PRIORITIES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Response (hrs)</Label><Input type="number" value={form.response_hours} onChange={e => setForm(f => ({ ...f, response_hours: parseInt(e.target.value) || 0 }))} /></div>
              <div><Label>Resolution (hrs)</Label><Input type="number" value={form.resolution_hours} onChange={e => setForm(f => ({ ...f, resolution_hours: parseInt(e.target.value) || 0 }))} /></div>
              <div><Label>Escalate After (hrs)</Label><Input type="number" value={form.escalation_after_hours} onChange={e => setForm(f => ({ ...f, escalation_after_hours: parseInt(e.target.value) || 0 }))} /></div>
            </div>
            <div>
              <Label>Escalate To</Label>
              <Select value={form.escalate_to} onValueChange={v => setForm(f => ({ ...f, escalate_to: v }))}>
                <SelectTrigger><SelectValue placeholder="Select manager (optional)" /></SelectTrigger>
                <SelectContent>{managers.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter><Button onClick={handleCreate}>Save Rule</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SLAManagementTab;
