import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFieldService } from '@/hooks/useFieldService';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CalendarPlus } from 'lucide-react';
import type { ModuleType } from './ModuleFilterBar';

interface Props {
  moduleType: Exclude<ModuleType, 'all'>;
  referenceId?: string;
  referenceLabel?: string;
  clientId?: string;
  defaultVisitType?: string;
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  size?: 'sm' | 'default' | 'lg';
  label?: string;
}

const VISIT_TYPES = ['installation', 'support', 'maintenance', 'demo', 'inspection'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];

export const CreateVisitButton: React.FC<Props> = ({
  moduleType, referenceId, referenceLabel, clientId,
  defaultVisitType = 'support', variant = 'outline', size = 'sm',
  label = 'Schedule Visit',
}) => {
  const [open, setOpen] = useState(false);
  const { createVisit } = useFieldService();
  const [form, setForm] = useState({
    visit_title: referenceLabel ? `Visit for ${referenceLabel}` : '',
    visit_type: defaultVisitType,
    priority: 'medium',
    visit_date: '',
    scheduled_time: '',
    location: '',
    problem_description: '',
    assigned_user_id: '',
  });

  const { data: engineers = [] } = useQuery({
    queryKey: ['field-ops-engineers'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name').order('full_name');
      return data || [];
    },
    enabled: open,
  });

  const submit = () => {
    if (!form.visit_title || !form.visit_date) return;
    createVisit.mutate({
      ...form,
      module_type: moduleType,
      reference_id: referenceId || null,
      reference_label: referenceLabel || null,
      client_id: clientId || null,
      lead_id: moduleType === 'crm' ? referenceId : null,
      deal_id: null,
      ticket_id: moduleType === 'itsm' ? referenceId : null,
      project_id: moduleType === 'project' ? referenceId : null,
      candidate_id: moduleType === 'hr' ? referenceId : null,
      vendor_id: moduleType === 'vendor' ? referenceId : null,
      requires_approval: true,
      approval_status: 'pending',
      status: 'scheduled',
      scheduled_time: form.scheduled_time ? `${form.visit_date}T${form.scheduled_time}:00` : null,
    } as any, {
      onSuccess: () => {
        setOpen(false);
        setForm({ ...form, visit_title: '', visit_date: '', scheduled_time: '', problem_description: '', location: '' });
      },
    });
  };

  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)} className="gap-1.5">
        <CalendarPlus className="h-3.5 w-3.5" /> {label}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Schedule Visit · <span className="capitalize text-muted-foreground text-sm">{moduleType}</span></DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {referenceLabel && (
              <div className="text-xs text-muted-foreground bg-muted/40 rounded p-2">
                Linked to: <span className="font-medium text-foreground">{referenceLabel}</span>
              </div>
            )}
            <div>
              <Label className="text-xs">Visit Title *</Label>
              <Input value={form.visit_title} onChange={e => setForm(f => ({ ...f, visit_title: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Type</Label>
                <Select value={form.visit_type} onValueChange={v => setForm(f => ({ ...f, visit_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{VISIT_TYPES.map(t => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Priority</Label>
                <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PRIORITIES.map(p => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Date *</Label>
                <Input type="date" value={form.visit_date} onChange={e => setForm(f => ({ ...f, visit_date: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Time</Label>
                <Input type="time" value={form.scheduled_time} onChange={e => setForm(f => ({ ...f, scheduled_time: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Assign To</Label>
              <Select value={form.assigned_user_id} onValueChange={v => setForm(f => ({ ...f, assigned_user_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
                <SelectContent>{engineers.map((e: any) => <SelectItem key={e.id} value={e.id}>{e.full_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Location</Label>
              <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Address or site name" />
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Textarea rows={2} value={form.problem_description} onChange={e => setForm(f => ({ ...f, problem_description: e.target.value }))} />
            </div>
            <p className="text-[11px] text-muted-foreground bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 rounded p-2">
              ⚠ This visit will be submitted as <strong>Pending Approval</strong>. A manager must approve before it can be started.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} disabled={!form.visit_title || !form.visit_date || createVisit.isPending}>
              Submit for Approval
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CreateVisitButton;
