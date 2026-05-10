import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCreateTicket, TICKET_PRIORITIES, PRIORITY_LABEL, TicketPriority } from '@/hooks/useItsmTickets';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTicketCategories } from '@/hooks/useTicketCategories';

interface Props { open: boolean; onOpenChange: (v: boolean) => void; }

const CreateTicketDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const create = useCreateTicket();
  const { parents, childrenOf } = useTicketCategories();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [categoryId, setCategoryId] = useState<string>('');
  const [subcategoryId, setSubcategoryId] = useState<string>('');
  const [clientId, setClientId] = useState<string>('');
  const [assetId, setAssetId] = useState<string>('');
  const [assignedTo, setAssignedTo] = useState<string>('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [slaHours, setSlaHours] = useState(24);

  const subs = categoryId ? childrenOf(categoryId) : [];
  const selectedCat = parents.find((p) => p.id === categoryId);
  const selectedSub = subs.find((s) => s.id === subcategoryId);

  // Apply category/subcategory defaults to priority + SLA
  React.useEffect(() => {
    const src = selectedSub || selectedCat;
    if (src) {
      setPriority(src.default_priority as TicketPriority);
      setSlaHours(src.default_sla_hours);
    }
  }, [categoryId, subcategoryId]);

  const { data: clients = [] } = useQuery({
    queryKey: ['itsm-clients-mini'],
    queryFn: async () => {
      const { data } = await supabase.from('clients').select('id, business_name').order('business_name').limit(200);
      return data || [];
    },
    enabled: open,
  });

  const { data: assets = [] } = useQuery({
    queryKey: ['itsm-assets-mini'],
    queryFn: async () => {
      const { data } = await supabase.from('assets').select('id, name, asset_tag').is('deleted_at', null).order('name').limit(200);
      return data || [];
    },
    enabled: open,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['itsm-users-mini'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name').order('full_name').limit(200);
      return data || [];
    },
    enabled: open,
  });

  const reset = () => {
    setSubject(''); setDescription(''); setPriority('medium'); setClientId(''); setAssetId('');
    setAssignedTo(''); setContactName(''); setContactPhone(''); setSlaHours(24);
    setCategoryId(''); setSubcategoryId('');
  };

  const submit = async () => {
    if (!subject.trim()) return;
    await create.mutateAsync({
      subject,
      description,
      priority,
      client_id: clientId || null,
      asset_id: assetId || null,
      category_id: categoryId || null,
      subcategory_id: subcategoryId || null,
      assigned_to: assignedTo || null,
      contact_person_name: contactName || null,
      contact_person_phone: contactPhone || null,
      sla_hours: slaHours,
      status: assignedTo ? 'assigned' : 'open',
    } as any);
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>New Ticket</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          <div className="col-span-2 space-y-1.5">
            <Label>Subject *</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Brief summary of the issue" />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>Description</Label>
            <Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={categoryId} onValueChange={(v) => { setCategoryId(v); setSubcategoryId(''); }}>
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>
                {parents.filter((p) => p.is_active).map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Subcategory</Label>
            <Select value={subcategoryId} onValueChange={setSubcategoryId} disabled={!categoryId || subs.length === 0}>
              <SelectTrigger><SelectValue placeholder={categoryId ? 'Select subcategory' : 'Pick a category first'} /></SelectTrigger>
              <SelectContent>
                {subs.filter((s) => s.is_active).map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Priority</Label>
            <Select value={priority} onValueChange={(v) => setPriority(v as TicketPriority)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {TICKET_PRIORITIES.map((p) => <SelectItem key={p} value={p}>{PRIORITY_LABEL[p]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>SLA (hours)</Label>
            <Input type="number" value={slaHours} onChange={(e) => setSlaHours(parseInt(e.target.value) || 24)} />
          </div>

          <div className="space-y-1.5">
            <Label>Client</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
              <SelectContent>
                {clients.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Linked Asset</Label>
            <Select value={assetId} onValueChange={setAssetId}>
              <SelectTrigger><SelectValue placeholder="Select asset" /></SelectTrigger>
              <SelectContent>
                {assets.map((a: any) => <SelectItem key={a.id} value={a.id}>{a.asset_tag} — {a.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Assign Engineer</Label>
            <Select value={assignedTo} onValueChange={setAssignedTo}>
              <SelectTrigger><SelectValue placeholder="Assign to..." /></SelectTrigger>
              <SelectContent>
                {users.map((u: any) => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Contact Person</Label>
            <Input value={contactName} onChange={(e) => setContactName(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label>Contact Phone</Label>
            <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={!subject.trim() || create.isPending}>Create Ticket</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateTicketDialog;
