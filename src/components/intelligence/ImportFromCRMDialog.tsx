import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Users, Building2, ArrowRight, Loader2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ImportFromCRMDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported?: () => void;
}

const ImportFromCRMDialog: React.FC<ImportFromCRMDialogProps> = ({ open, onOpenChange, onImported }) => {
  const { toast } = useToast();
  const [tab, setTab] = useState<'leads' | 'clients'>('leads');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);

  // Fetch leads
  const { data: leads = [] } = useQuery({
    queryKey: ['import-crm-leads'],
    enabled: open,
    queryFn: async () => {
      const { data } = await supabase
        .from('leads')
        .select('id, business_name, contact_person, mobile, email, city, lead_source, prospect_id')
        .eq('is_archived', false)
        .order('created_at', { ascending: false })
        .limit(500);
      return data || [];
    },
  });

  // Fetch clients
  const { data: clients = [] } = useQuery({
    queryKey: ['import-crm-clients'],
    enabled: open,
    queryFn: async () => {
      const { data } = await supabase
        .from('clients')
        .select('id, business_name, contact_person, mobile, email, city, website_url, status')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(500);
      return data || [];
    },
  });

  const filteredLeads = useMemo(() => {
    if (!search) return leads;
    const q = search.toLowerCase();
    return leads.filter((l: any) =>
      l.business_name?.toLowerCase().includes(q) ||
      l.contact_person?.toLowerCase().includes(q) ||
      l.city?.toLowerCase().includes(q)
    );
  }, [leads, search]);

  const filteredClients = useMemo(() => {
    if (!search) return clients;
    const q = search.toLowerCase();
    return clients.filter((c: any) =>
      c.business_name?.toLowerCase().includes(q) ||
      c.contact_person?.toLowerCase().includes(q) ||
      c.city?.toLowerCase().includes(q)
    );
  }, [clients, search]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    const items = tab === 'leads' ? filteredLeads : filteredClients;
    const allSelected = items.every((i: any) => selectedIds.has(i.id));
    if (allSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        items.forEach((i: any) => next.delete(i.id));
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        items.forEach((i: any) => next.add(i.id));
        return next;
      });
    }
  };

  const handleImport = async () => {
    if (selectedIds.size === 0) return;
    setImporting(true);

    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .maybeSingle();

      if (!profile?.tenant_id) throw new Error('Tenant not found');

      const sourceItems = tab === 'leads'
        ? leads.filter((l: any) => selectedIds.has(l.id))
        : clients.filter((c: any) => selectedIds.has(c.id));

      let created = 0;
      let skipped = 0;

      for (const item of sourceItems) {
        // Check for duplicate by company name
        const { data: existing } = await supabase
          .from('intelligence_prospects' as any)
          .select('id')
          .eq('tenant_id', profile.tenant_id)
          .ilike('company_name', item.business_name)
          .is('deleted_at', null)
          .limit(1);

        if (existing && existing.length > 0) {
          skipped++;
          continue;
        }

        // Extract domain from email
        let domain: string | null = null;
        if (item.email && item.email.includes('@')) {
          const d = item.email.split('@')[1];
          if (!['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'].includes(d)) {
            domain = d;
          }
        }

        const { error } = await supabase
          .from('intelligence_prospects' as any)
          .insert({
            tenant_id: profile.tenant_id,
            company_name: item.business_name,
            domain,
            website: (item as any).website_url || null,
            city: item.city,
            primary_contact_name: item.contact_person,
            primary_contact_email: item.email,
            primary_contact_phone: item.mobile,
            source: tab === 'leads' ? 'manual' : 'partner',
            intent_score: 30,
            intent_level: 'COLD',
            buying_probability: 20,
            account_heat: 20,
            enrichment_status: 'pending',
            outreach_status: 'none',
            tech_stack: [],
            ai_talking_points: [],
            created_by_user_id: userData.user.id,
          } as any);

        if (error) {
          console.error('Import prospect error:', error);
          skipped++;
        } else {
          created++;
        }
      }

      toast({
        title: `Import Complete`,
        description: `${created} prospects imported${skipped > 0 ? `, ${skipped} skipped (duplicates)` : ''}`,
      });

      setSelectedIds(new Set());
      onImported?.();
      onOpenChange(false);
    } catch (err: any) {
      toast({ title: 'Import failed', description: err.message, variant: 'destructive' });
    } finally {
      setImporting(false);
    }
  };

  const currentItems = tab === 'leads' ? filteredLeads : filteredClients;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRight className="w-5 h-5 text-primary" />
            Import Prospect from CRM
          </DialogTitle>
          <DialogDescription>
            Select leads or clients to import as intelligence prospects.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={v => { setTab(v as any); setSelectedIds(new Set()); setSearch(''); }}>
          <TabsList className="w-full">
            <TabsTrigger value="leads" className="flex-1 gap-2">
              <Users className="w-4 h-4" /> Leads ({leads.length})
            </TabsTrigger>
            <TabsTrigger value="clients" className="flex-1 gap-2">
              <Building2 className="w-4 h-4" /> Clients ({clients.length})
            </TabsTrigger>
          </TabsList>

          <div className="mt-3 mb-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, contact, city..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          {selectedIds.size > 0 && (
            <div className="flex items-center justify-between mb-2 px-1">
              <Badge variant="secondary">{selectedIds.size} selected</Badge>
              <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
                Clear selection
              </Button>
            </div>
          )}

          <TabsContent value="leads" className="mt-0">
            <ItemList
              items={filteredLeads}
              selectedIds={selectedIds}
              onToggle={toggleSelect}
              onToggleAll={toggleAll}
              type="lead"
            />
          </TabsContent>
          <TabsContent value="clients" className="mt-0">
            <ItemList
              items={filteredClients}
              selectedIds={selectedIds}
              onToggle={toggleSelect}
              onToggleAll={toggleAll}
              type="client"
            />
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleImport} disabled={selectedIds.size === 0 || importing}>
            {importing ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Importing...</>
            ) : (
              <>Import {selectedIds.size} Prospect{selectedIds.size !== 1 ? 's' : ''}</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const ItemList: React.FC<{
  items: any[];
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  type: 'lead' | 'client';
}> = ({ items, selectedIds, onToggle, onToggleAll, type }) => {
  const allSelected = items.length > 0 && items.every(i => selectedIds.has(i.id));

  return (
    <ScrollArea className="h-[320px] border rounded-md">
      {items.length === 0 ? (
        <div className="flex items-center justify-center h-full text-muted-foreground text-sm py-12">
          No {type}s found
        </div>
      ) : (
        <div>
          <div className="flex items-center gap-3 px-3 py-2 border-b bg-muted/50 sticky top-0 z-10">
            <Checkbox checked={allSelected} onCheckedChange={onToggleAll} />
            <span className="text-xs font-medium text-muted-foreground">Select All ({items.length})</span>
          </div>
          {items.map((item: any) => (
            <div
              key={item.id}
              className="flex items-center gap-3 px-3 py-2 border-b last:border-b-0 hover:bg-muted/30 cursor-pointer"
              onClick={() => onToggle(item.id)}
            >
              <Checkbox checked={selectedIds.has(item.id)} onCheckedChange={() => onToggle(item.id)} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.business_name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {item.contact_person || 'No contact'} · {item.city || 'No city'}
                  {item.email && ` · ${item.email}`}
                </p>
              </div>
              {type === 'lead' && item.prospect_id && (
                <Badge variant="outline" className="text-[10px] shrink-0">Already Linked</Badge>
              )}
            </div>
          ))}
        </div>
      )}
    </ScrollArea>
  );
};

export default ImportFromCRMDialog;
