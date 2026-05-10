import React, { useState } from 'react';
import { Workflow, Plus, Send } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useServiceCatalog, useSaveCatalogItem, type ServiceCatalogItem } from '@/hooks/useServiceCatalog';
import { useServiceRequests } from '@/hooks/useServiceRequests';
import { useItsmRole } from '@/hooks/useItsmRole';

const CATEGORY_LABELS: Record<string, string> = {
  software: 'Software', access: 'Access', vpn: 'VPN', cloud: 'Cloud',
  hardware: 'Hardware', onboarding: 'Onboarding', firewall: 'Firewall',
  security: 'Security', email: 'Email', other: 'Other',
};

const ServiceCatalog: React.FC = () => {
  const { data: items = [], isLoading } = useServiceCatalog(false);
  const save = useSaveCatalogItem();
  const { createRequest } = useServiceRequests();
  const { isItManager } = useItsmRole();

  const [editorOpen, setEditorOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [active, setActive] = useState<ServiceCatalogItem | null>(null);
  const [draft, setDraft] = useState<Partial<ServiceCatalogItem>>({ category: 'software', sla_hours: 24, is_active: true });
  const [requestDraft, setRequestDraft] = useState({ title: '', description: '' });

  const grouped = items.reduce<Record<string, ServiceCatalogItem[]>>((acc, item) => {
    (acc[item.category] ||= []).push(item); return acc;
  }, {});

  const handleSaveItem = async () => {
    if (!draft.name) return;
    await save.mutateAsync(draft);
    setEditorOpen(false);
    setDraft({ category: 'software', sla_hours: 24, is_active: true });
  };

  const handleSubmitRequest = async () => {
    if (!active || !requestDraft.title) return;
    await createRequest.mutateAsync({
      title: requestDraft.title,
      description: `${active.name}\n\n${requestDraft.description}`,
      request_source: 'internal',
      priority: 'medium',
      status: 'new',
    });
    setRequestOpen(false);
    setRequestDraft({ title: '', description: '' });
  };

  return (
    <ItsmPageShell
      title="Service Catalog"
      description="Browse and request IT services"
      icon={<Workflow className="h-6 w-6 text-primary" />}
      actions={isItManager ? <Button size="sm" onClick={() => setEditorOpen(true)}><Plus className="h-4 w-4 mr-1.5" /> Add Service</Button> : undefined}
    >
      {isLoading ? (
        <Card className="p-6 text-muted-foreground">Loading…</Card>
      ) : items.length === 0 ? (
        <Card className="p-10 text-center text-muted-foreground">
          No services published yet. {isItManager && 'Click "Add Service" to create one.'}
        </Card>
      ) : (
        Object.entries(grouped).map(([cat, list]) => (
          <div key={cat} className="space-y-2 mt-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">{CATEGORY_LABELS[cat] ?? cat}</h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {list.map(item => (
                <Card key={item.id} className="p-4 flex flex-col gap-2 hover:shadow-md transition">
                  <div className="flex items-start justify-between">
                    <div className="font-semibold">{item.name}</div>
                    {!item.is_active && <Badge variant="outline">Inactive</Badge>}
                  </div>
                  {item.description && <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>}
                  <div className="text-xs text-muted-foreground flex gap-3 mt-auto">
                    <span>SLA: {item.sla_hours}h</span>
                    {item.requires_approval && <span>Approval required</span>}
                  </div>
                  <Button size="sm" disabled={!item.is_active} onClick={() => { setActive(item); setRequestDraft({ title: item.name, description: '' }); setRequestOpen(true); }}>
                    <Send className="h-3.5 w-3.5 mr-1.5" /> Request
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        ))
      )}

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Service Catalog Item</DialogTitle>
            <DialogDescription>Publish a service for users to request.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label>Name *</Label><Input value={draft.name ?? ''} onChange={e => setDraft({ ...draft, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Category</Label>
                <Select value={draft.category} onValueChange={v => setDraft({ ...draft, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>SLA Hours</Label><Input type="number" value={draft.sla_hours ?? 24} onChange={e => setDraft({ ...draft, sla_hours: Number(e.target.value) })} /></div>
            </div>
            <div><Label>Description</Label><Textarea rows={3} value={draft.description ?? ''} onChange={e => setDraft({ ...draft, description: e.target.value })} /></div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setEditorOpen(false)}>Cancel</Button><Button onClick={handleSaveItem} disabled={!draft.name || save.isPending}>Save</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Raise Request</DialogTitle>
            <DialogDescription>Submit a request for {active?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label>Title</Label><Input value={requestDraft.title} onChange={e => setRequestDraft({ ...requestDraft, title: e.target.value })} /></div>
            <div><Label>Details</Label><Textarea rows={4} value={requestDraft.description} onChange={e => setRequestDraft({ ...requestDraft, description: e.target.value })} placeholder="Describe what you need…" /></div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setRequestOpen(false)}>Cancel</Button><Button onClick={handleSubmitRequest} disabled={!requestDraft.title || createRequest.isPending}>Submit</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </ItsmPageShell>
  );
};

export default ServiceCatalog;
