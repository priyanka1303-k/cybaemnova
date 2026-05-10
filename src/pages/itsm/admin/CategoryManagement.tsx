import React, { useState, useMemo } from 'react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { useTicketCategories, TicketCategory } from '@/hooks/useTicketCategories';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { Tags, Plus, Edit2, Trash2, Search, Layers } from 'lucide-react';

const COLOR_OPTIONS = ['indigo','blue','purple','red','orange','amber','green','cyan','sky','violet','rose','pink'];
const PRIORITIES = ['low','medium','high','critical'] as const;

const colorClass = (c?: string | null) => {
  const map: Record<string,string> = {
    indigo: 'bg-indigo-500/10 text-indigo-600 border-indigo-200',
    blue: 'bg-blue-500/10 text-blue-600 border-blue-200',
    purple: 'bg-purple-500/10 text-purple-600 border-purple-200',
    red: 'bg-red-500/10 text-red-600 border-red-200',
    orange: 'bg-orange-500/10 text-orange-600 border-orange-200',
    amber: 'bg-amber-500/10 text-amber-700 border-amber-200',
    green: 'bg-green-500/10 text-green-600 border-green-200',
    cyan: 'bg-cyan-500/10 text-cyan-600 border-cyan-200',
    sky: 'bg-sky-500/10 text-sky-600 border-sky-200',
    violet: 'bg-violet-500/10 text-violet-600 border-violet-200',
    rose: 'bg-rose-500/10 text-rose-600 border-rose-200',
    pink: 'bg-pink-500/10 text-pink-600 border-pink-200',
  };
  return map[c || 'indigo'] || map.indigo;
};

const priorityBadge = (p: string) => {
  const map: Record<string,string> = {
    low: 'bg-slate-100 text-slate-700',
    medium: 'bg-blue-100 text-blue-700',
    high: 'bg-orange-100 text-orange-700',
    critical: 'bg-red-100 text-red-700',
  };
  return map[p] || map.medium;
};

interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initial?: Partial<TicketCategory>;
  parentId?: string | null;
  parents: TicketCategory[];
  onSave: (payload: Partial<TicketCategory>) => Promise<any>;
}

const CategoryDialog: React.FC<CategoryDialogProps> = ({ open, onOpenChange, initial, parentId, parents, onSave }) => {
  const [form, setForm] = useState<Partial<TicketCategory>>({
    name: '', code: '', description: '', color: 'indigo', icon: '',
    default_priority: 'medium', default_sla_hours: 24, default_response_hours: 4,
    display_order: 0, requires_approval: false, is_active: true, parent_id: parentId ?? null,
    ...initial,
  });

  React.useEffect(() => {
    setForm({
      name: '', code: '', description: '', color: 'indigo', icon: '',
      default_priority: 'medium', default_sla_hours: 24, default_response_hours: 4,
      display_order: 0, requires_approval: false, is_active: true, parent_id: parentId ?? null,
      ...initial,
    });
  }, [initial, parentId, open]);

  const isSub = !!form.parent_id;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial?.id ? 'Edit' : 'New'} {isSub ? 'Subcategory' : 'Category'}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          <div className="col-span-2">
            <Label>Parent Category</Label>
            <Select value={form.parent_id || '__none__'} onValueChange={(v) => setForm({ ...form, parent_id: v === '__none__' ? null : v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">— Top-level category —</SelectItem>
                {parents.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2"><Label>Name *</Label><Input value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Code</Label><Input value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></div>
          <div><Label>Display Order</Label><Input type="number" value={form.display_order ?? 0} onChange={(e) => setForm({ ...form, display_order: parseInt(e.target.value) || 0 })} /></div>
          <div className="col-span-2"><Label>Description</Label><Textarea rows={2} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div>
            <Label>Color</Label>
            <Select value={form.color || 'indigo'} onValueChange={(v) => setForm({ ...form, color: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {COLOR_OPTIONS.map(c => <SelectItem key={c} value={c}><span className={`inline-block w-3 h-3 rounded mr-2 ${colorClass(c).split(' ')[0]}`} />{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Icon (lucide name)</Label><Input value={form.icon || ''} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="Server, Network..." /></div>
          <div>
            <Label>Default Priority</Label>
            <Select value={form.default_priority} onValueChange={(v: any) => setForm({ ...form, default_priority: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{PRIORITIES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Severity</Label><Input value={form.severity || ''} onChange={(e) => setForm({ ...form, severity: e.target.value })} placeholder="S1/S2/S3..." /></div>
          <div><Label>Response SLA (hours)</Label><Input type="number" value={form.default_response_hours ?? 4} onChange={(e) => setForm({ ...form, default_response_hours: parseInt(e.target.value) || 0 })} /></div>
          <div><Label>Resolution SLA (hours)</Label><Input type="number" value={form.default_sla_hours ?? 24} onChange={(e) => setForm({ ...form, default_sla_hours: parseInt(e.target.value) || 0 })} /></div>
          <div><Label>Workflow Key</Label><Input value={form.workflow_key || ''} onChange={(e) => setForm({ ...form, workflow_key: e.target.value })} /></div>
          <div className="flex items-center gap-2 pt-6">
            <Switch checked={!!form.requires_approval} onCheckedChange={(v) => setForm({ ...form, requires_approval: v })} />
            <Label>Requires Approval</Label>
          </div>
          <div className="flex items-center gap-2 pt-6">
            <Switch checked={!!form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
            <Label>Active</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={async () => {
              if (!form.name?.trim()) return;
              await onSave(form);
              onOpenChange(false);
            }}
            disabled={!form.name?.trim()}
          >Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const CategoryManagement: React.FC = () => {
  const { categories, parents, childrenOf, isLoading, upsert, remove } = useTicketCategories();
  const [search, setSearch] = useState('');
  const [selectedParentId, setSelectedParentId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<TicketCategory> | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creatingSubFor, setCreatingSubFor] = useState<string | null>(null);

  const filteredParents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return parents;
    return parents.filter(p => p.name.toLowerCase().includes(q) || (p.code || '').toLowerCase().includes(q));
  }, [parents, search]);

  const selectedParent = parents.find(p => p.id === selectedParentId) || filteredParents[0];
  const subs = selectedParent ? childrenOf(selectedParent.id) : [];

  const openNew = (parentId: string | null) => {
    setEditing(null);
    setCreatingSubFor(parentId);
    setDialogOpen(true);
  };
  const openEdit = (cat: TicketCategory) => {
    setEditing(cat);
    setCreatingSubFor(cat.parent_id);
    setDialogOpen(true);
  };

  return (
    <ItsmPageShell
      title="Ticket Categories"
      description="Manage helpdesk categories, subcategories, SLA defaults, and routing"
      icon={<Tags className="h-7 w-7 text-indigo-600" />}
      actions={
        <Button size="sm" onClick={() => openNew(null)}><Plus className="h-4 w-4 mr-1.5" /> New Category</Button>
      }
    >
      <div className="grid grid-cols-12 gap-4">
        {/* Left: category list */}
        <Card className="col-span-12 md:col-span-4 p-3 max-h-[75vh] overflow-y-auto">
          <div className="relative mb-2">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-8 h-9" placeholder="Search categories..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="space-y-1">
            {isLoading && <div className="text-sm text-muted-foreground p-2">Loading...</div>}
            {filteredParents.map(p => {
              const childCount = childrenOf(p.id).length;
              const active = selectedParent?.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedParentId(p.id)}
                  className={`w-full text-left p-2.5 rounded-lg border transition-all ${active ? 'border-indigo-300 bg-indigo-50/60' : 'border-transparent hover:bg-muted/50'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`inline-block w-2.5 h-2.5 rounded-full ${colorClass(p.color).split(' ')[0]}`} />
                      <div className="min-w-0">
                        <div className="font-medium text-sm truncate">{p.name}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{p.code || '—'} · {childCount} subs</div>
                      </div>
                    </div>
                    <Badge variant="outline" className={`text-[10px] ${priorityBadge(p.default_priority)}`}>{p.default_priority}</Badge>
                  </div>
                </button>
              );
            })}
            {filteredParents.length === 0 && !isLoading && (
              <div className="text-sm text-muted-foreground p-4 text-center">No categories found</div>
            )}
          </div>
        </Card>

        {/* Right: detail */}
        <div className="col-span-12 md:col-span-8 space-y-4">
          {selectedParent ? (
            <>
              <Card className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-lg border ${colorClass(selectedParent.color)}`}>
                      <Layers className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg font-semibold">{selectedParent.name}</h2>
                        {selectedParent.code && <Badge variant="outline">{selectedParent.code}</Badge>}
                        <Badge className={priorityBadge(selectedParent.default_priority)}>{selectedParent.default_priority}</Badge>
                        {!selectedParent.is_active && <Badge variant="secondary">Inactive</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {selectedParent.description || 'No description'}
                      </p>
                      <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                        <span>Response SLA: <strong className="text-foreground">{selectedParent.default_response_hours}h</strong></span>
                        <span>Resolution SLA: <strong className="text-foreground">{selectedParent.default_sla_hours}h</strong></span>
                        {selectedParent.requires_approval && <span className="text-amber-600">Approval required</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(selectedParent)}><Edit2 className="h-3.5 w-3.5 mr-1" />Edit</Button>
                    <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700"
                      onClick={() => { if (confirm(`Delete "${selectedParent.name}" and ${subs.length} subcategories?`)) remove.mutate(selectedParent.id); }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>

              <Tabs defaultValue="subs">
                <TabsList>
                  <TabsTrigger value="subs">Subcategories ({subs.length})</TabsTrigger>
                  <TabsTrigger value="sla">SLA Defaults</TabsTrigger>
                  <TabsTrigger value="routing">Routing</TabsTrigger>
                </TabsList>

                <TabsContent value="subs">
                  <Card className="p-3">
                    <div className="flex justify-between items-center mb-2">
                      <p className="text-sm text-muted-foreground">Subcategories under <strong>{selectedParent.name}</strong></p>
                      <Button size="sm" onClick={() => openNew(selectedParent.id)}><Plus className="h-3.5 w-3.5 mr-1" />Add Subcategory</Button>
                    </div>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Priority</TableHead>
                          <TableHead>Response</TableHead>
                          <TableHead>Resolution</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="w-[80px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {subs.map(s => (
                          <TableRow key={s.id}>
                            <TableCell className="font-medium">{s.name}</TableCell>
                            <TableCell><Badge className={priorityBadge(s.default_priority)}>{s.default_priority}</Badge></TableCell>
                            <TableCell>{s.default_response_hours}h</TableCell>
                            <TableCell>{s.default_sla_hours}h</TableCell>
                            <TableCell>{s.is_active ? <Badge variant="outline" className="bg-green-50 text-green-700">Active</Badge> : <Badge variant="secondary">Inactive</Badge>}</TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(s)}><Edit2 className="h-3.5 w-3.5" /></Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7 text-red-600" onClick={() => { if (confirm(`Delete "${s.name}"?`)) remove.mutate(s.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                        {subs.length === 0 && (
                          <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">No subcategories yet</TableCell></TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </Card>
                </TabsContent>

                <TabsContent value="sla">
                  <Card className="p-4 text-sm space-y-2">
                    <p className="text-muted-foreground">SLA defaults inherited automatically when a ticket is created with this category.</p>
                    <div className="grid grid-cols-3 gap-3 mt-2">
                      <div className="p-3 rounded-lg bg-muted/40">
                        <div className="text-xs text-muted-foreground">Default Priority</div>
                        <div className="font-semibold mt-1 capitalize">{selectedParent.default_priority}</div>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/40">
                        <div className="text-xs text-muted-foreground">Response SLA</div>
                        <div className="font-semibold mt-1">{selectedParent.default_response_hours} hours</div>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/40">
                        <div className="text-xs text-muted-foreground">Resolution SLA</div>
                        <div className="font-semibold mt-1">{selectedParent.default_sla_hours} hours</div>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground pt-2">
                      Edit the category to change SLA defaults. Per-priority SLA overrides are managed under SLA Policies.
                    </p>
                  </Card>
                </TabsContent>

                <TabsContent value="routing">
                  <Card className="p-4 text-sm space-y-2">
                    <p className="text-muted-foreground">Auto-assignment uses the engineer pool. Engineers added to the pool for this category will receive new tickets via round-robin.</p>
                    <Button size="sm" variant="outline" onClick={() => window.location.href = '/itsm/support/sla'}>
                      Manage Engineer Pool & Rules
                    </Button>
                  </Card>
                </TabsContent>
              </Tabs>
            </>
          ) : (
            <Card className="p-10 text-center text-muted-foreground">
              Select a category to view details, or create a new one.
            </Card>
          )}
        </div>
      </div>

      <CategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editing || undefined}
        parentId={creatingSubFor}
        parents={parents}
        onSave={(p) => upsert.mutateAsync(p)}
      />
    </ItsmPageShell>
  );
};

export default CategoryManagement;
