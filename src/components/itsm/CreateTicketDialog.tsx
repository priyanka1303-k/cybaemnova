import React, { useEffect, useMemo, useState } from 'react';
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
  // Customer company = portal_company (auto-synced from CRM clients)
  const [companyId, setCompanyId] = useState<string>('');
  // Contact / requester = portal_user from that company
  const [contactUserId, setContactUserId] = useState<string>('');
  const [assetId, setAssetId] = useState<string>('');
  const [assignedTo, setAssignedTo] = useState<string>('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [slaHours, setSlaHours] = useState(24);

  const subs = categoryId ? childrenOf(categoryId) : [];
  const selectedCat = parents.find((p) => p.id === categoryId);
  const selectedSub = subs.find((s) => s.id === subcategoryId);

  // Apply category/subcategory defaults to priority + SLA
  useEffect(() => {
    const src = selectedSub || selectedCat;
    if (src) {
      setPriority(src.default_priority as TicketPriority);
      setSlaHours(src.default_sla_hours);
    }
  }, [categoryId, subcategoryId]);

  // Customer companies (synced from CRM clients via DB trigger)
  const { data: companies = [] } = useQuery({
    queryKey: ['itsm-customer-companies'],
    queryFn: async () => {
      const { data } = await supabase
        .from('portal_companies')
        .select('id, name, client_id, email, phone')
        .order('name')
        .limit(500);
      return data || [];
    },
    enabled: open,
  });

  // Contact persons = portal users (end users) of the selected company
  const { data: contacts = [] } = useQuery({
    queryKey: ['itsm-company-contacts', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data } = await supabase
        .from('portal_company_members')
        .select('portal_user_id, member_role, portal_users:portal_user_id(id, full_name, email, phone)')
        .eq('company_id', companyId)
        .eq('status', 'active');
      return (data || [])
        .map((m: any) => m.portal_users)
        .filter(Boolean);
    },
    enabled: open && !!companyId,
  });

  // Auto-fill contact fields when a contact person is picked
  useEffect(() => {
    if (!contactUserId) return;
    const c: any = (contacts as any[]).find((u) => u.id === contactUserId);
    if (c) {
      setContactName(c.full_name || '');
      setContactEmail(c.email || '');
      setContactPhone(c.phone || '');
    }
  }, [contactUserId, contacts]);

  // Reset contact when company changes
  useEffect(() => {
    setContactUserId('');
  }, [companyId]);

  // Assets scoped to selected company's CRM client
  const selectedCompany: any = (companies as any[]).find((c) => c.id === companyId);
  const clientId: string | null = selectedCompany?.client_id || null;

  const { data: assets = [] } = useQuery({
    queryKey: ['itsm-assets-mini', companyId, clientId],
    queryFn: async () => {
      let q = supabase.from('assets').select('id, name, asset_tag, company_id, assigned_client_id').is('deleted_at', null).order('name').limit(200);
      if (companyId) q = q.or(`company_id.eq.${companyId}${clientId ? `,assigned_client_id.eq.${clientId}` : ''}`);
      const { data } = await q;
      return data || [];
    },
    enabled: open,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['itsm-users-mini'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name, email').order('full_name').limit(200);
      const { filterActiveUsers } = await import('@/lib/itsm/filterDeletedUsers');
      return filterActiveUsers(data);
    },
    enabled: open,
  });

  const reset = () => {
    setSubject(''); setDescription(''); setPriority('medium');
    setCompanyId(''); setContactUserId(''); setAssetId('');
    setAssignedTo(''); setContactName(''); setContactPhone(''); setContactEmail(''); setSlaHours(24);
    setCategoryId(''); setSubcategoryId('');
  };

  const submit = async () => {
    if (!subject.trim()) return;
    await create.mutateAsync({
      subject,
      description,
      priority,
      // Pass both — DB trigger fills the missing side, but we set both when we have them.
      client_id: clientId,
      company_id: companyId || null,
      requester_user_id: contactUserId || null,
      end_user_id: contactUserId || null,
      asset_id: assetId || null,
      category_id: categoryId || null,
      subcategory_id: subcategoryId || null,
      assigned_to: assignedTo || null,
      contact_person_name: contactName || null,
      contact_person_phone: contactPhone || null,
      contact_person_email: contactEmail || null,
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
              <SelectTrigger><SelectValue placeholder={categoryId ? (subs.length ? 'Select subcategory' : 'None') : 'Pick a category first'} /></SelectTrigger>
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
            <Label>Client (Customer Company)</Label>
            <Select value={companyId} onValueChange={setCompanyId}>
              <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
              <SelectContent>
                {(companies as any[]).map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Contact Person {companyId ? '' : '(select client first)'}</Label>
            <Select value={contactUserId} onValueChange={setContactUserId} disabled={!companyId}>
              <SelectTrigger>
                <SelectValue placeholder={
                  !companyId ? 'Select client first' :
                  (contacts as any[]).length === 0 ? 'No portal users in this company' :
                  'Select contact'
                } />
              </SelectTrigger>
              <SelectContent>
                {(contacts as any[]).map((u: any) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.full_name}{u.email ? ` · ${u.email}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Linked Asset</Label>
            <Select value={assetId} onValueChange={setAssetId}>
              <SelectTrigger><SelectValue placeholder="Select asset" /></SelectTrigger>
              <SelectContent>
                {(assets as any[]).map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.asset_tag} — {a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Assign Engineer</Label>
            <Select value={assignedTo} onValueChange={setAssignedTo}>
              <SelectTrigger><SelectValue placeholder="Assign to..." /></SelectTrigger>
              <SelectContent>
                {(users as any[]).map((u) => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Contact Name</Label>
            <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Auto-filled from contact" />
          </div>

          <div className="space-y-1.5">
            <Label>Contact Email</Label>
            <Input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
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
