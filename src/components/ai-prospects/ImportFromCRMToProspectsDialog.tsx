import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Users, Building2, ArrowRight, Loader2 } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ImportFromCRMToProspectsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported?: () => void;
}

const ImportFromCRMToProspectsDialog: React.FC<ImportFromCRMToProspectsDialogProps> = ({ open, onOpenChange, onImported }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'leads' | 'clients'>('leads');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);

  const { data: leads = [] } = useQuery({
    queryKey: ['import-crm-leads-to-prospects'],
    enabled: open,
    queryFn: async () => {
      const { data } = await supabase
        .from('leads')
        .select('id, business_name, contact_person, mobile, email, city, lead_source')
        .eq('is_archived', false)
        .order('created_at', { ascending: false })
        .limit(500);
      return data || [];
    },
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['import-crm-clients-to-prospects'],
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

      const sourceItems = tab === 'leads'
        ? leads.filter((l: any) => selectedIds.has(l.id))
        : clients.filter((c: any) => selectedIds.has(c.id));

      let created = 0;
      let updated = 0;
      let skipped = 0;

      for (const item of sourceItems) {
        // Check for exact duplicate by business_name AND mobile in prospects
        const { data: existing } = await supabase
          .from('prospects')
          .select('id')
          .eq('business_name', item.business_name)
          .is('deleted_at', null)
          .limit(1);

        if (existing && existing.length > 0) {
          // Update existing prospect with CRM data instead of skipping
          const { error: updateError } = await supabase
            .from('prospects')
            .update({
              contact_person: item.contact_person || undefined,
              email: item.email || undefined,
              city: item.city || undefined,
              source_detail: `Updated from CRM ${tab === 'leads' ? 'Lead' : 'Client'}`,
            } as any)
            .eq('id', existing[0].id);

          if (updateError) {
            console.error('Update prospect error:', updateError);
            skipped++;
          } else {
            updated++;
          }
          continue;
        }

        const { error } = await supabase
          .from('prospects')
          .insert({
            business_name: item.business_name,
            contact_person: item.contact_person || null,
            mobile: item.mobile || 'N/A',
            email: item.email || null,
            city: item.city || null,
            source: 'referral' as any,
            source_detail: `Imported from CRM ${tab === 'leads' ? 'Lead' : 'Client'}`,
            status: 'not_called' as any,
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
        description: `${created} new, ${updated} updated${skipped > 0 ? `, ${skipped} skipped` : ''}`,
      });

      setSelectedIds(new Set());
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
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
            Import from CRM
          </DialogTitle>
          <DialogDescription>
            Select leads or clients to import as AI prospects for scoring and enrichment.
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
            <ItemList items={filteredLeads} selectedIds={selectedIds} onToggle={toggleSelect} onToggleAll={toggleAll} type="lead" />
          </TabsContent>
          <TabsContent value="clients" className="mt-0">
            <ItemList items={filteredClients} selectedIds={selectedIds} onToggle={toggleSelect} onToggleAll={toggleAll} type="client" />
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
            </div>
          ))}
        </div>
      )}
    </ScrollArea>
  );
};

export default ImportFromCRMToProspectsDialog;
