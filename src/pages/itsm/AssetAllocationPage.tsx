import React, { useMemo, useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Boxes, UserPlus, Search, Loader2, RotateCcw, Package, AlertTriangle, CheckCircle2, Share2, Users, Inbox, FilterX, PackageOpen,
  ArrowUp, ArrowDown, ArrowUpDown, History, ShieldAlert, ChevronLeft, ChevronRight, Clock, LogIn, LogOut, Pencil,
} from 'lucide-react';
import { useAssets, useCreateAllocation, useAllocationsQuery, useAllocationActivity, type AllocSortKey } from '@/hooks/useAssets';
import { useDeliveryRBAC } from '@/hooks/useDeliveryRBAC';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useTenant } from '@/contexts/TenantContext';
import { format, formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';
import CustomerPortalLinkCard from '@/components/itsm/CustomerPortalLinkCard';
import { filterActiveUsers } from '@/lib/itsm/filterDeletedUsers';

const typeColors: Record<string, string> = {
  employee: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  client: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
  department: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  project: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
};

const AssetAllocationPage: React.FC = () => {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { canManage, role } = useDeliveryRBAC();
  const { data: assets = [], isLoading: assetsLoading, isError: assetsError, error: assetsErrObj, refetch: refetchAssets } = useAssets();
  const createAllocation = useCreateAllocation();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'employee' | 'client' | 'department' | 'project'>('all');
  const [tab, setTab] = useState<'active' | 'history'>('active');
  const [sortKey, setSortKey] = useState<AllocSortKey>('allocation_date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const pageSize = 25;
  const [openShare, setOpenShare] = useState(false);
  const [openNew, setOpenNew] = useState(false);
  const [returnAlloc, setReturnAlloc] = useState<null | { id: string; asset_id: string }>(null);
  const [returnCondition, setReturnCondition] = useState('good');
  const [historyAllocId, setHistoryAllocId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});

  // Debounce search
  React.useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search.trim().toLowerCase()); setPage(0); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  // Reset page when tab/type changes
  React.useEffect(() => { setPage(0); }, [tab, typeFilter]);

  // Client-side asset filter → drives server-side .in('asset_id', ...) when search present
  const matchedAssetIds = useMemo(() => {
    if (!debouncedSearch) return undefined;
    return assets
      .filter(a => a.name.toLowerCase().includes(debouncedSearch) || a.asset_tag.toLowerCase().includes(debouncedSearch))
      .map(a => a.id);
  }, [assets, debouncedSearch]);

  // Server-side filtered + sorted allocations
  const {
    data: allocResult,
    isLoading: allocLoading,
    isError: allocError,
    error: allocErrObj,
    refetch: refetchAllocations,
  } = useAllocationsQuery({
    status: tab === 'active' ? 'active' : 'returned',
    allocationType: typeFilter,
    assetIds: matchedAssetIds,
    sortKey,
    sortDir,
    page,
    pageSize,
  });
  const allocations = allocResult?.rows || [];
  const totalCount = allocResult?.count || 0;


  // Fetch employees from profiles (asset_allocations.allocated_to_employee_id FKs to profiles.id)
  const { data: employees = [], isLoading: employeesLoading, isError: employeesError } = useQuery({
    queryKey: ['alloc-employees-profiles', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .eq('is_active', true)
        .is('deleted_at', null)
        .order('full_name');
      if (error) throw error;
      return filterActiveUsers(data || []);
    },
    enabled: !!tenant?.id,
  });

  // Fetch clients (for client-type allocation)
  const { data: clients = [], isLoading: clientsLoading, isError: clientsError } = useQuery({
    queryKey: ['clients-mini', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('clients').select('id, company_name').order('company_name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenant?.id,
  });

  // Surface fetch errors once each
  React.useEffect(() => {
    if (assetsError) toast({ title: 'Failed to load assets', description: (assetsErrObj as any)?.message || 'Please retry.', variant: 'destructive' });
  }, [assetsError, assetsErrObj, toast]);
  React.useEffect(() => {
    if (allocError) toast({ title: 'Failed to load allocations', description: (allocErrObj as any)?.message || 'Please retry.', variant: 'destructive' });
  }, [allocError, allocErrObj, toast]);
  React.useEffect(() => {
    if (employeesError) toast({ title: 'Could not load employees', description: 'Employee list is unavailable.', variant: 'destructive' });
  }, [employeesError, toast]);
  React.useEffect(() => {
    if (clientsError) toast({ title: 'Could not load clients', description: 'Client list is unavailable.', variant: 'destructive' });
  }, [clientsError, toast]);

  const assetById = useMemo(() => new Map(assets.map(a => [a.id, a])), [assets]);
  const empById = useMemo(() => new Map((employees as any[]).map(e => [e.id, e])), [employees]);
  const clientById = useMemo(() => new Map((clients as any[]).map(c => [c.id, c])), [clients]);

  const enriched = useMemo(() => (allocations || []).map(a => {
    const asset = assetById.get(a.asset_id);
    const label = a.allocation_type === 'employee'
      ? (empById.get(a.allocated_to_employee_id || '')?.full_name || '—')
      : a.allocation_type === 'client'
      ? (clientById.get(a.allocated_to_client_id || '')?.company_name || '—')
      : (a.notes?.split('\n')[0] || '—');
    const overdue = a.is_active && a.expected_return_date && new Date(a.expected_return_date) < new Date();
    return { ...a, asset, allocatedToLabel: label, overdue };
  }), [allocations, assetById, empById, clientById]);

  // Server-side stats (independent of pagination)
  const { data: statsData } = useQuery({
    queryKey: ['alloc-stats', tenant?.id],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
      const [active, overdue, returnedM] = await Promise.all([
        supabase.from('asset_allocations').select('id', { count: 'exact', head: false }).eq('is_active', true),
        supabase.from('asset_allocations').select('id', { count: 'exact', head: false }).eq('is_active', true).lt('expected_return_date', today),
        supabase.from('asset_allocations').select('id', { count: 'exact', head: false }).eq('is_active', false).gte('actual_return_date', monthStart),
      ]);
      return { active: active.count || 0, overdue: overdue.count || 0, returnedThisMonth: returnedM.count || 0 };
    },
    enabled: !!tenant?.id,
  });

  const availableAssets = assets.filter(a => a.status === 'available');
  const stats = {
    active: statsData?.active || 0,
    overdue: statsData?.overdue || 0,
    available: availableAssets.length,
    returnedThisMonth: statsData?.returnedThisMonth || 0,
  };

  const returnMutation = useMutation({
    mutationFn: async (input: { id: string; asset_id: string; condition: string }) => {
      if (!canManage) throw new Error('Your role cannot return assets.');
      const { error } = await supabase.from('asset_allocations').update({
        is_active: false,
        actual_return_date: new Date().toISOString().split('T')[0],
        condition_at_return: input.condition,
      } as any).eq('id', input.id);
      if (error) throw error;
      await supabase.from('assets').update({ status: 'available' } as any).eq('id', input.asset_id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['asset-allocations-query'] });
      qc.invalidateQueries({ queryKey: ['assets'] });
      qc.invalidateQueries({ queryKey: ['alloc-stats'] });
      qc.invalidateQueries({ queryKey: ['allocation-activity'] });
      toast({ title: 'Asset Returned' });
      setReturnAlloc(null);
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const handleCreate = async () => {
    if (!canManage) { toast({ title: 'Not allowed', description: 'Your role cannot allocate assets.', variant: 'destructive' }); return; }
    if (!form.asset_id) { toast({ title: 'Pick an asset', variant: 'destructive' }); return; }
    const { data: u } = await supabase.auth.getUser();
    createAllocation.mutate({
      asset_id: form.asset_id,
      allocation_type: form.allocation_type || 'employee',
      allocated_to_employee_id: form.allocation_type === 'employee' ? form.target_id : null,
      allocated_to_client_id: form.allocation_type === 'client' ? form.target_id : null,
      allocated_by: u.user?.id || null,
      allocation_date: form.allocation_date || new Date().toISOString().split('T')[0],
      expected_return_date: form.expected_return_date || null,
      condition_at_allocation: form.condition || 'good',
      notes: form.notes || null,
    } as any, { onSuccess: () => { setOpenNew(false); setForm({}); qc.invalidateQueries({ queryKey: ['allocation-activity'] }); qc.invalidateQueries({ queryKey: ['alloc-stats'] }); } });
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Boxes className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Asset Allocation</h1>
              <p className="text-sm text-muted-foreground">Allocate and track assets per employee or client</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canManage ? (
              <Button size="sm" onClick={() => setOpenNew(true)}>
                <UserPlus className="h-4 w-4 mr-1.5" /> New Allocation
              </Button>
            ) : (
              <Badge variant="outline" className="text-[11px] gap-1 py-1.5 px-2">
                <ShieldAlert className="h-3 w-3" /> Read-only ({role || 'user'})
              </Badge>
            )}
            <Button size="sm" variant="outline" onClick={() => setOpenShare(true)}>
              <Share2 className="h-4 w-4 mr-1.5" /> Share Customer Portal
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Active Allocations', value: stats.active, icon: <Users className="w-4 h-4 text-primary" /> },
            { label: 'Overdue Returns', value: stats.overdue, icon: <AlertTriangle className="w-4 h-4 text-destructive" /> },
            { label: 'Available Assets', value: stats.available, icon: <Package className="w-4 h-4 text-primary" /> },
            { label: 'Returned (This Month)', value: stats.returnedThisMonth, icon: <CheckCircle2 className="w-4 h-4 text-primary" /> },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-3 flex items-center gap-3">
                {s.icon}
                <div><p className="text-xs text-muted-foreground">{s.label}</p><p className="text-lg font-bold">{s.value}</p></div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters + Tabs */}
        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <div className="flex gap-2 flex-wrap items-center justify-between">
            <TabsList>
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>
            <div className="flex gap-2 flex-wrap">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input className="pl-8 w-[220px]" placeholder="Search asset or holder..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
                <SelectTrigger className="w-[140px]"><SelectValue placeholder="Type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="employee">Employee</SelectItem>
                  <SelectItem value="client">Client</SelectItem>
                  <SelectItem value="department">Department</SelectItem>
                  <SelectItem value="project">Project</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <TabsContent value={tab} className="mt-3">
            <Card>
              <CardContent className="p-0">
                {allocLoading || assetsLoading ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-2">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <p className="text-xs text-muted-foreground">Loading allocations…</p>
                  </div>
                ) : (assetsError || allocError) ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-3 text-center px-6">
                    <AlertTriangle className="w-10 h-10 text-destructive" />
                    <div>
                      <p className="text-sm font-medium">Failed to load allocation data</p>
                      <p className="text-xs text-muted-foreground mt-1">Check your connection and try again.</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => { refetchAssets(); refetchAllocations(); }}>
                      <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Retry
                    </Button>
                  </div>
                ) : (
                  <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Asset</TableHead>
                        <SortableHead label="Type" col="allocation_type" sortKey={sortKey} sortDir={sortDir} onSort={(k, d) => { setSortKey(k); setSortDir(d); }} />
                        <TableHead>Allocated To</TableHead>
                        <SortableHead label="Allocation Date" col="allocation_date" sortKey={sortKey} sortDir={sortDir} onSort={(k, d) => { setSortKey(k); setSortDir(d); }} />
                        <SortableHead label="Expected Return" col="expected_return_date" sortKey={sortKey} sortDir={sortDir} onSort={(k, d) => { setSortKey(k); setSortDir(d); }} />
                        {tab === 'history' && (
                          <SortableHead label="Returned On" col="actual_return_date" sortKey={sortKey} sortDir={sortDir} onSort={(k, d) => { setSortKey(k); setSortDir(d); }} />
                        )}
                        <TableHead>Condition</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {enriched.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={tab === 'history' ? 9 : 8} className="py-14">
                            {(() => {
                              const filtersActive = search.trim() !== '' || typeFilter !== 'all';
                              if (filtersActive) {
                                return (
                                  <div className="flex flex-col items-center gap-2 text-center">
                                    <FilterX className="w-10 h-10 text-muted-foreground/60" />
                                    <p className="text-sm font-medium">No results match your filters</p>
                                    <p className="text-xs text-muted-foreground">Try clearing the search or type filter.</p>
                                    <Button size="sm" variant="ghost" className="mt-1" onClick={() => { setSearch(''); setTypeFilter('all'); }}>
                                      Clear filters
                                    </Button>
                                  </div>
                                );
                              }
                              return (
                                <div className="flex flex-col items-center gap-2 text-center">
                                  <Inbox className="w-10 h-10 text-muted-foreground/60" />
                                  <p className="text-sm font-medium">
                                    {tab === 'active' ? 'No active allocations yet' : 'No returned allocations yet'}
                                  </p>
                                  <p className="text-xs text-muted-foreground max-w-xs">
                                    {tab === 'active'
                                      ? 'Allocate an available asset to an employee or client to see it here.'
                                      : 'Returned allocations will appear here once assets are checked back in.'}
                                  </p>
                                  {tab === 'active' && canManage && (
                                    <Button size="sm" className="mt-2" onClick={() => setOpenNew(true)}>
                                      <UserPlus className="w-3.5 h-3.5 mr-1.5" /> New Allocation
                                    </Button>
                                  )}
                                </div>
                              );
                            })()}
                          </TableCell>
                        </TableRow>
                      ) : enriched.map(a => (
                        <TableRow key={a.id}>
                          <TableCell>
                            {a.asset ? (
                              <Link to={`/assets/${a.asset.id}`} className="hover:text-primary">
                                <div className="font-medium text-sm">{a.asset.name}</div>
                                <div className="text-xs text-muted-foreground font-mono">{a.asset.asset_tag}</div>
                              </Link>
                            ) : <span className="text-muted-foreground text-xs">Unknown asset</span>}
                          </TableCell>
                          <TableCell><Badge className={`text-[10px] ${typeColors[a.allocation_type] || ''}`}>{a.allocation_type}</Badge></TableCell>
                          <TableCell className="text-sm">{a.allocatedToLabel}</TableCell>
                          <TableCell className="text-xs">{format(new Date(a.allocation_date), 'dd MMM yyyy')}</TableCell>
                          <TableCell className="text-xs">
                            {a.expected_return_date ? (
                              <span className={a.overdue ? 'text-destructive font-medium' : ''}>
                                {format(new Date(a.expected_return_date), 'dd MMM yyyy')}
                              </span>
                            ) : '—'}
                          </TableCell>
                          {tab === 'history' && (
                            <TableCell className="text-xs">{a.actual_return_date ? format(new Date(a.actual_return_date), 'dd MMM yyyy') : '—'}</TableCell>
                          )}
                          <TableCell className="text-xs capitalize">{a.condition_at_return || a.condition_at_allocation}</TableCell>
                          <TableCell>
                            {a.is_active ? (
                              a.overdue
                                ? <Badge variant="destructive" className="text-[10px]">Overdue</Badge>
                                : <Badge className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">Active</Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px]">Returned</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button size="sm" variant="ghost" title="View history" onClick={() => setHistoryAllocId(a.id)}>
                                <History className="h-3.5 w-3.5" />
                              </Button>
                              {a.is_active && canManage && (
                                <Button size="sm" variant="outline" onClick={() => { setReturnCondition('good'); setReturnAlloc({ id: a.id, asset_id: a.asset_id }); }}>
                                  <RotateCcw className="h-3 w-3 mr-1" /> Return
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {/* Pagination */}
                  {totalCount > pageSize && (
                    <div className="flex items-center justify-between px-4 py-3 border-t">
                      <p className="text-xs text-muted-foreground">
                        Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, totalCount)} of {totalCount}
                      </p>
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="outline" disabled={(page + 1) * pageSize >= totalCount} onClick={() => setPage(p => p + 1)}>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>


      {/* New Allocation Dialog */}
      <Dialog open={openNew} onOpenChange={setOpenNew}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>New Asset Allocation</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label className="text-xs">Asset *</Label>
              <Select value={form.asset_id || ''} onValueChange={v => setForm(f => ({ ...f, asset_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select available asset" /></SelectTrigger>
                <SelectContent>
                  {assetsLoading ? (
                    <div className="px-3 py-3 flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="w-3 h-3 animate-spin" /> Loading assets…
                    </div>
                  ) : availableAssets.length === 0 ? (
                    <div className="px-3 py-3 flex flex-col items-center gap-1 text-center">
                      <PackageOpen className="w-5 h-5 text-muted-foreground/60" />
                      <p className="text-xs text-muted-foreground">No available assets</p>
                      <p className="text-[10px] text-muted-foreground/70">Add assets or return existing ones first.</p>
                    </div>
                  ) : availableAssets.map(a => (
                    <SelectItem key={a.id} value={a.id}>{a.name} — {a.asset_tag}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Allocation Type</Label>
              <Select value={form.allocation_type || 'employee'} onValueChange={v => setForm(f => ({ ...f, allocation_type: v, target_id: null }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee">Employee</SelectItem>
                  <SelectItem value="client">Client</SelectItem>
                  <SelectItem value="department">Department</SelectItem>
                  <SelectItem value="project">Project</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(form.allocation_type === 'employee' || !form.allocation_type) && (
              <div>
                <Label className="text-xs">Employee</Label>
                <Select value={form.target_id || ''} onValueChange={v => setForm(f => ({ ...f, target_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                  <SelectContent>
                    {employeesLoading ? (
                      <div className="px-3 py-3 flex items-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="w-3 h-3 animate-spin" /> Loading employees…
                      </div>
                    ) : (employees as any[]).length === 0 ? (
                      <div className="px-3 py-3 text-xs text-muted-foreground text-center">No employees available</div>
                    ) : (employees as any[]).map(e => (
                      <SelectItem key={e.id} value={e.id}>{e.full_name}{e.email ? ` — ${e.email}` : ''}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {form.allocation_type === 'client' && (
              <div>
                <Label className="text-xs">Client</Label>
                <Select value={form.target_id || ''} onValueChange={v => setForm(f => ({ ...f, target_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                  <SelectContent>
                    {clientsLoading ? (
                      <div className="px-3 py-3 flex items-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="w-3 h-3 animate-spin" /> Loading clients…
                      </div>
                    ) : (clients as any[]).length === 0 ? (
                      <div className="px-3 py-3 text-xs text-muted-foreground text-center">No clients available</div>
                    ) : (clients as any[]).map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.company_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Allocation Date</Label>
                <Input type="date" value={form.allocation_date || new Date().toISOString().split('T')[0]} onChange={e => setForm(f => ({ ...f, allocation_date: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Expected Return</Label>
                <Input type="date" value={form.expected_return_date || ''} onChange={e => setForm(f => ({ ...f, expected_return_date: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Condition at Allocation</Label>
              <Select value={form.condition || 'good'} onValueChange={v => setForm(f => ({ ...f, condition: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="good">Good</SelectItem>
                  <SelectItem value="fair">Fair</SelectItem>
                  <SelectItem value="poor">Poor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Input value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes..." />
            </div>
            <Button onClick={handleCreate} disabled={createAllocation.isPending || !form.asset_id}>
              {createAllocation.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <UserPlus className="w-4 h-4 mr-1" />} Allocate Asset
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Return Dialog */}
      <Dialog open={!!returnAlloc} onOpenChange={(o) => !o && setReturnAlloc(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Return Asset</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label className="text-xs">Condition at Return</Label>
              <Select value={returnCondition} onValueChange={setReturnCondition}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="good">Good</SelectItem>
                  <SelectItem value="fair">Fair</SelectItem>
                  <SelectItem value="poor">Poor</SelectItem>
                  <SelectItem value="damaged">Damaged</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={() => returnAlloc && returnMutation.mutate({ id: returnAlloc.id, asset_id: returnAlloc.asset_id, condition: returnCondition })}
              disabled={returnMutation.isPending}
            >
              {returnMutation.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <RotateCcw className="w-4 h-4 mr-1" />} Confirm Return
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Portal */}
      <Dialog open={openShare} onOpenChange={setOpenShare}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Share Customer Portal</DialogTitle></DialogHeader>
          <CustomerPortalLinkCard />
        </DialogContent>
      </Dialog>

      {/* Activity History Timeline */}
      <AllocationHistoryDialog allocId={historyAllocId} onClose={() => setHistoryAllocId(null)} />
    </MainLayout>
  );
};

// ---------- Sortable table head ----------
interface SortableHeadProps {
  label: string;
  col: AllocSortKey;
  sortKey: AllocSortKey;
  sortDir: 'asc' | 'desc';
  onSort: (k: AllocSortKey, d: 'asc' | 'desc') => void;
}
const SortableHead: React.FC<SortableHeadProps> = ({ label, col, sortKey, sortDir, onSort }) => {
  const active = sortKey === col;
  const toggle = () => {
    if (!active) onSort(col, 'desc');
    else onSort(col, sortDir === 'desc' ? 'asc' : 'desc');
  };
  return (
    <TableHead>
      <button type="button" onClick={toggle} className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
        {label}
        {active
          ? (sortDir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)
          : <ArrowUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </TableHead>
  );
};

// ---------- Activity/history timeline dialog ----------
const AllocationHistoryDialog: React.FC<{ allocId: string | null; onClose: () => void }> = ({ allocId, onClose }) => {
  const { data: activity = [], isLoading, isError } = useAllocationActivity(allocId || undefined);
  const performerIds = useMemo(() => Array.from(new Set(activity.map(a => a.performed_by).filter(Boolean) as string[])), [activity]);
  const { data: performers = [] } = useQuery({
    queryKey: ['activity-performers', performerIds.join(',')],
    queryFn: async () => {
      if (performerIds.length === 0) return [] as { id: string; full_name: string }[];
      const { data } = await supabase.from('profiles').select('id, full_name').in('id', performerIds);
      return data || [];
    },
    enabled: performerIds.length > 0,
  });
  const nameById = new Map(performers.map(p => [p.id, p.full_name]));

  const actionMeta: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
    allocated: { icon: <LogOut className="h-3.5 w-3.5" />, color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', label: 'Allocated' },
    returned: { icon: <LogIn className="h-3.5 w-3.5" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', label: 'Returned' },
    updated: { icon: <Pencil className="h-3.5 w-3.5" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', label: 'Updated' },
  };

  return (
    <Dialog open={!!allocId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-4 w-4" /> Allocation History
          </DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        ) : isError ? (
          <div className="text-center py-6 text-sm text-destructive">Failed to load history</div>
        ) : activity.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <Clock className="h-8 w-8 text-muted-foreground/60" />
            <p className="text-sm font-medium">No activity yet</p>
            <p className="text-xs text-muted-foreground">Events will appear here as this allocation changes.</p>
          </div>
        ) : (
          <div className="relative pl-6 max-h-[420px] overflow-y-auto">
            <div className="absolute left-2 top-2 bottom-2 w-px bg-border" />
            {activity.map((ev) => {
              const meta = actionMeta[ev.action] || { icon: <Clock className="h-3.5 w-3.5" />, color: 'bg-muted text-muted-foreground', label: ev.action };
              return (
                <div key={ev.id} className="relative pb-4">
                  <div className={`absolute -left-[18px] w-4 h-4 rounded-full flex items-center justify-center ${meta.color}`}>
                    {meta.icon}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge className={`text-[10px] ${meta.color}`}>{meta.label}</Badge>
                    <span className="text-[11px] text-muted-foreground" title={format(new Date(ev.created_at), 'dd MMM yyyy, HH:mm')}>
                      {formatDistanceToNow(new Date(ev.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-xs mt-1">
                    <span className="text-muted-foreground">by</span>{' '}
                    <span className="font-medium">{ev.performed_by ? (nameById.get(ev.performed_by) || 'Unknown user') : 'System'}</span>
                  </p>
                  {ev.notes && <p className="text-xs text-muted-foreground mt-1 italic">"{ev.notes}"</p>}
                  {ev.metadata && Object.keys(ev.metadata).length > 0 && (
                    <div className="mt-1 text-[11px] text-muted-foreground grid grid-cols-2 gap-x-3 gap-y-0.5">
                      {Object.entries(ev.metadata).filter(([, v]) => v !== null && v !== '').slice(0, 6).map(([k, v]) => (
                        <div key={k} className="truncate"><span className="capitalize">{k.replace(/_/g, ' ')}:</span> <span className="text-foreground">{String(v)}</span></div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AssetAllocationPage;
