import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MultiSelect } from '@/components/ui/multi-select';
import { useCreateTicket, TICKET_PRIORITIES, PRIORITY_LABEL, TicketPriority } from '@/hooks/useItsmTickets';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTicketCategories } from '@/hooks/useTicketCategories';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';

interface Props { open: boolean; onOpenChange: (v: boolean) => void; }

type AddEntityType = 'category' | 'subcategory' | 'company' | 'contact' | 'engineer' | null;

const CreateTicketDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const create = useCreateTicket();
  const queryClient = useQueryClient();
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { parents, childrenOf } = useTicketCategories();

  const handleDeleteCategory = async (id: string, name: string, isSub: boolean = false) => {
    if (!confirm(`Are you sure you want to delete the ${isSub ? 'subcategory' : 'category'} "${name}"?`)) {
      return;
    }
    try {
      if (!isSub) {
        await supabase.from('ticket_categories').delete().eq('parent_id', id);
      }
      const { error } = await supabase.from('ticket_categories').delete().eq('id', id);
      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['ticket-categories'] });
      toast.success(`${isSub ? 'Subcategory' : 'Category'} "${name}" deleted`);

      if (isSub) {
        if (subcategoryId === id) setSubcategoryId('');
      } else {
        if (categoryId === id) {
          setCategoryId('');
          setSubcategoryId('');
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete category');
    }
  };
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
  const [assignedTo, setAssignedTo] = useState<string[]>([]);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [slaHours, setSlaHours] = useState(24);

  // Direct Add New entity states
  const [addType, setAddType] = useState<AddEntityType>(null);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [isSavingNew, setIsSavingNew] = useState(false);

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
    if (!contactUserId) {
      setContactUserId('');
    }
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

  const engineerOptions = useMemo(() => {
    const rawUsers = users as any[];
    if (user?.id) {
      const selfUser = rawUsers.find((u) => u.id === user.id);
      const selfName = selfUser?.full_name || selfUser?.email || 'Self';
      const selfOption = {
        value: user.id,
        label: `⚡ Assign to self (${selfName})`,
      };
      const otherOptions = rawUsers
        .filter((u) => u.id !== user.id)
        .map((u) => ({
          value: u.id,
          label: u.full_name || u.email || 'Unnamed Engineer',
        }));
      return [selfOption, ...otherOptions];
    }

    return rawUsers.map((u) => ({
      value: u.id,
      label: u.full_name || u.email || 'Unnamed Engineer',
    }));
  }, [users, user?.id]);

  const handleSaveNewEntity = async () => {
    if (!newName.trim()) return;
    setIsSavingNew(true);
    try {
      const tenantId = tenant?.id || null;

      if (addType === 'category') {
        const { data, error } = await supabase
          .from('ticket_categories')
          .insert({ name: newName.trim(), is_active: true, tenant_id: tenantId } as any)
          .select()
          .single();
        if (error) throw error;
        queryClient.invalidateQueries({ queryKey: ['ticket-categories'] });
        setCategoryId(data.id);
        setSubcategoryId('');
        toast.success(`Category "${newName.trim()}" created`);
      } else if (addType === 'subcategory') {
        if (!categoryId) {
          toast.error('Please select a Category first');
          return;
        }
        const { data, error } = await supabase
          .from('ticket_categories')
          .insert({ name: newName.trim(), parent_id: categoryId, is_active: true, tenant_id: tenantId } as any)
          .select()
          .single();
        if (error) throw error;
        queryClient.invalidateQueries({ queryKey: ['ticket-categories'] });
        setSubcategoryId(data.id);
        toast.success(`Subcategory "${newName.trim()}" created`);
      } else if (addType === 'company') {
        const { data: cData } = await supabase
          .from('clients')
          .insert({ business_name: newName.trim(), status: 'active', tenant_id: tenantId } as any)
          .select()
          .single();

        const { data: pComp, error } = await supabase
          .from('portal_companies')
          .insert({
            name: newName.trim(),
            client_id: cData?.id || null,
            tenant_id: tenantId,
          } as any)
          .select()
          .single();
        if (error) throw error;

        queryClient.invalidateQueries({ queryKey: ['itsm-customer-companies'] });
        queryClient.invalidateQueries({ queryKey: ['clients-for-fsv'] });
        setCompanyId(pComp.id);
        toast.success(`Client "${newName.trim()}" created`);
      } else if (addType === 'contact') {
        const fallbackEmail = `${newName.toLowerCase().replace(/[^a-z0-9]/g, '')}_${Date.now().toString().slice(-4)}@contact.local`;
        const { data: pUser, error } = await supabase
          .from('portal_users')
          .insert({
            full_name: newName.trim(),
            email: newEmail.trim() || fallbackEmail,
            phone: newPhone.trim() || null,
            password_hash: '$2a$10$contact_person_default_hash',
            password_salt: 'contact_person_default_salt',
            tenant_id: tenantId,
          } as any)
          .select()
          .single();
        if (error) throw error;

        if (companyId) {
          await supabase.from('portal_company_members').insert({
            company_id: companyId,
            portal_user_id: pUser.id,
            status: 'active',
            tenant_id: tenantId,
          } as any);
        }

        queryClient.invalidateQueries({ queryKey: ['itsm-company-contacts', companyId] });
        setContactUserId(pUser.id);
        setContactName(newName.trim());
        setContactEmail(newEmail.trim());
        setContactPhone(newPhone.trim());
        toast.success(`Contact "${newName.trim()}" created`);
      } else if (addType === 'engineer') {
        // Use the create-user Edge Function (service-role) to create a real
        // auth user + profile instead of directly inserting into profiles
        // (which is blocked by RLS).
        const email = newEmail.trim() || `${newName.toLowerCase().replace(/\s+/g, '.')}@cybaemtech.com`;
        const tempPassword = `Eng${Date.now().toString().slice(-6)}!`;  // temp password

        const { data: session } = await supabase.auth.getSession();
        const token = session?.session?.access_token;

        const res = await fetch(
          `https://pkwlgywowvyztnbsvjff.supabase.co/functions/v1/create-user`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
              apikey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8',
            },
            body: JSON.stringify({
              email,
              password: tempPassword,
              full_name: newName.trim(),
              role: 'technical_engineer',
            }),
          }
        );

        const result = await res.json();
        if (!res.ok) throw new Error(result.error || 'Failed to create engineer');

        const newUserId = result.user_id;
        queryClient.invalidateQueries({ queryKey: ['itsm-users-mini'] });
        queryClient.invalidateQueries({ queryKey: ['field-ops-engineers'] });
        setAssignedTo((prev) => Array.from(new Set([...prev, newUserId])));
        toast.success(`Engineer "${newName.trim()}" created`);
      }

      setAddType(null);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to create item');
    } finally {
      setIsSavingNew(false);
    }
  };

  const reset = () => {
    setSubject(''); setDescription(''); setPriority('medium');
    setCompanyId(''); setContactUserId(''); setAssetId('');
    setAssignedTo([]); setContactName(''); setContactPhone(''); setContactEmail(''); setSlaHours(24);
    setCategoryId(''); setSubcategoryId('');
  };

  const submit = async () => {
    if (!subject.trim()) return;
    await create.mutateAsync({
      subject,
      description,
      priority,
      client_id: clientId,
      company_id: companyId || null,
      requester_user_id: contactUserId || null,
      end_user_id: contactUserId || null,
      asset_id: assetId || null,
      category_id: categoryId || null,
      subcategory_id: subcategoryId || null,
      assigned_to: assignedTo[0] || null,
      assigned_to_ids: assignedTo,
      contact_person_name: contactName || null,
      contact_person_phone: contactPhone || null,
      contact_person_email: contactEmail || null,
      sla_hours: slaHours,
      status: assignedTo.length > 0 ? 'assigned' : 'open',
    } as any);
    reset();
    onOpenChange(false);
  };

  return (
    <>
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

            {/* 1. Category */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>Category</Label>
                {categoryId && (
                  <button
                    type="button"
                    className="text-xs text-destructive hover:underline font-medium flex items-center gap-1"
                    onClick={() => {
                      const cat = parents.find((p) => p.id === categoryId);
                      if (cat) handleDeleteCategory(cat.id, cat.name, false);
                    }}
                  >
                    <Trash2 className="h-3 w-3" /> Delete category
                  </button>
                )}
              </div>
              <Select
                value={categoryId}
                onValueChange={(v) => {
                  if (v === '__ADD_NEW__') {
                    setNewName('');
                    setAddType('category');
                  } else {
                    setCategoryId(v);
                    setSubcategoryId('');
                  }
                }}
              >
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__ADD_NEW__" className="font-semibold text-primary flex items-center gap-1 border-b mb-1">
                    + Add New Category
                  </SelectItem>
                  {parents.filter((p) => p.is_active).map((p) => (
                    <SelectItem key={p.id} value={p.id} className="group cursor-pointer">
                      <div className="flex items-center justify-between w-full gap-2 pr-1">
                        <span>{p.name}</span>
                        <span
                          role="button"
                          className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive rounded transition-opacity"
                          title={`Delete category "${p.name}"`}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            handleDeleteCategory(p.id, p.name, false);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 2. Subcategory */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>Subcategory</Label>
                {subcategoryId && (
                  <button
                    type="button"
                    className="text-xs text-destructive hover:underline font-medium flex items-center gap-1"
                    onClick={() => {
                      const sub = subs.find((s) => s.id === subcategoryId);
                      if (sub) handleDeleteCategory(sub.id, sub.name, true);
                    }}
                  >
                    <Trash2 className="h-3 w-3" /> Delete subcategory
                  </button>
                )}
              </div>
              <Select
                value={subcategoryId}
                onValueChange={(v) => {
                  if (v === '__ADD_NEW__') {
                    setNewName('');
                    setAddType('subcategory');
                  } else {
                    setSubcategoryId(v);
                  }
                }}
                disabled={!categoryId}
              >
                <SelectTrigger><SelectValue placeholder={categoryId ? (subs.length ? 'Select subcategory' : 'None') : 'Pick a category first'} /></SelectTrigger>
                <SelectContent>
                  {categoryId && (
                    <SelectItem value="__ADD_NEW__" className="font-semibold text-primary flex items-center gap-1 border-b mb-1">
                      + Add New Subcategory
                    </SelectItem>
                  )}
                  {subs.filter((s) => s.is_active).map((s) => (
                    <SelectItem key={s.id} value={s.id} className="group cursor-pointer">
                      <div className="flex items-center justify-between w-full gap-2 pr-1">
                        <span>{s.name}</span>
                        <span
                          role="button"
                          className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive rounded transition-opacity"
                          title={`Delete subcategory "${s.name}"`}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            handleDeleteCategory(s.id, s.name, true);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </SelectItem>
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

            {/* 3. Client (Customer Company) */}
            <div className="space-y-1.5">
              <Label>Client (Customer Company)</Label>
              <Select
                value={companyId}
                onValueChange={(v) => {
                  if (v === '__ADD_NEW__') {
                    setNewName('');
                    setAddType('company');
                  } else {
                    setCompanyId(v);
                  }
                }}
              >
                <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__ADD_NEW__" className="font-semibold text-primary flex items-center gap-1 border-b mb-1">
                    + Add New Client / Company
                  </SelectItem>
                  {(companies as any[]).map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 4. Contact Person */}
            <div className="space-y-1.5">
              <Label>Contact Person {companyId ? '' : '(select client first)'}</Label>
              <Select
                value={contactUserId}
                onValueChange={(v) => {
                  if (v === '__ADD_NEW__') {
                    setNewName(''); setNewEmail(''); setNewPhone('');
                    setAddType('contact');
                  } else {
                    setContactUserId(v);
                  }
                }}
                disabled={!companyId}
              >
                <SelectTrigger>
                  <SelectValue placeholder={
                    !companyId ? 'Select client first' :
                    (contacts as any[]).length === 0 ? 'No portal users in this company' :
                    'Select contact'
                  } />
                </SelectTrigger>
                <SelectContent>
                  {companyId && (
                    <SelectItem value="__ADD_NEW__" className="font-semibold text-primary flex items-center gap-1 border-b mb-1">
                      + Add New Contact Person
                    </SelectItem>
                  )}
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

            {/* 5. Assign Engineer */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>Assign Engineer</Label>
                {user?.id && (
                  <Button
                    type="button"
                    variant={assignedTo.includes(user.id) ? "default" : "outline"}
                    size="sm"
                    className="h-6 text-xs px-2.5 py-0"
                    onClick={() => {
                      if (assignedTo.includes(user.id)) {
                        setAssignedTo((prev) => prev.filter((id) => id !== user.id));
                      } else {
                        setAssignedTo((prev) => [...prev, user.id]);
                      }
                    }}
                  >
                    ⚡ {assignedTo.includes(user.id) ? 'Assigned to Me' : 'Assign to Me'}
                  </Button>
                )}
              </div>
              <MultiSelect
                options={engineerOptions}
                selected={assignedTo}
                onChange={setAssignedTo}
                placeholder="Assign engineer(s)..."
                onAddNew={() => {
                  setNewName('');
                  setNewEmail('');
                  setAddType('engineer');
                }}
                addNewLabel="+ Add New Engineer"
              />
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

      {/* Quick Modal for Direct Creation of missing entries */}
      <Dialog open={!!addType} onOpenChange={(o) => !o && setAddType(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-primary" />
              {addType === 'category' && 'Add New Category'}
              {addType === 'subcategory' && 'Add New Subcategory'}
              {addType === 'company' && 'Add New Client / Company'}
              {addType === 'contact' && 'Add New Contact Person'}
              {addType === 'engineer' && 'Add New Engineer'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {(addType === 'category' || addType === 'subcategory' || addType === 'company') && (
              <div>
                <Label className="text-xs">Name *</Label>
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Enter name"
                  autoFocus
                />
              </div>
            )}
            {addType === 'contact' && (
              <>
                <div>
                  <Label className="text-xs">Full Name *</Label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. John Doe"
                    autoFocus
                  />
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <Input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="e.g. john@client.com"
                  />
                </div>
                <div>
                  <Label className="text-xs">Phone</Label>
                  <Input
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="e.g. +1 555-0199"
                  />
                </div>
              </>
            )}
            {addType === 'engineer' && (
              <>
                <div>
                  <Label className="text-xs">Full Name *</Label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Alex Smith"
                    autoFocus
                  />
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <Input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="e.g. alex@cybaemtech.com"
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setAddType(null)}>Cancel</Button>
            <Button size="sm" onClick={handleSaveNewEntity} disabled={!newName.trim() || isSavingNew}>
              {isSavingNew ? 'Saving...' : 'Save & Select'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CreateTicketDialog;
