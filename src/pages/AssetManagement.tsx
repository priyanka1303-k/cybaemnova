import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAssets, useCreateAsset, type Asset } from '@/hooks/useAssets';
import { useDeliveryRBAC } from '@/hooks/useDeliveryRBAC';
import { Monitor, Laptop, Server, Wifi, Package, Plus, Search, Wrench, UserPlus, Loader2, HardDrive, AlertTriangle, QrCode, MoreHorizontal, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AssetQRDialog from '@/components/assets/AssetQRDialog';
import AssetAllocateDialog from '@/components/assets/AssetAllocateDialog';
import MaintenanceLogDialog from '@/components/assets/MaintenanceLogDialog';

const categoryIcons: Record<string, React.ReactNode> = {
  desktop: <Monitor className="w-4 h-4" />, laptop: <Laptop className="w-4 h-4" />,
  server: <Server className="w-4 h-4" />, network_device: <Wifi className="w-4 h-4" />,
  software: <Package className="w-4 h-4" />, peripheral: <HardDrive className="w-4 h-4" />,
};

const statusColors: Record<string, string> = {
  available: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  allocated: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  under_maintenance: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  retired: 'bg-muted text-muted-foreground',
  disposed: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

const AssetManagement: React.FC = () => {
  const { data: assets, isLoading } = useAssets();
  const createAsset = useCreateAsset();
  const { isEngineer, hideFinancials, canManage, currentUserId } = useDeliveryRBAC();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<Record<string, any>>({});
  const [qrAsset, setQrAsset] = useState<Asset | null>(null);
  const [allocateAsset, setAllocateAsset] = useState<Asset | null>(null);
  const [maintenanceAsset, setMaintenanceAsset] = useState<Asset | null>(null);

  // For engineers, only show assigned assets
  const { data: assignedAssetIds } = useQuery({
    queryKey: ['my-asset-ids', currentUserId],
    queryFn: async () => {
      const { data } = await supabase
        .from('asset_allocations')
        .select('asset_id')
        .eq('allocated_to_employee_id', currentUserId!)
        .eq('is_active', true);
      return new Set((data || []).map(a => a.asset_id));
    },
    enabled: isEngineer && !!currentUserId,
  });

  const visibleAssets = isEngineer && assignedAssetIds
    ? (assets || []).filter(a => assignedAssetIds.has(a.id))
    : (assets || []);

  const filtered = visibleAssets.filter(a => {
    if (search && !a.name.toLowerCase().includes(search.toLowerCase()) && !a.asset_tag.toLowerCase().includes(search.toLowerCase())) return false;
    if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    return true;
  });

  const stats = {
    total: visibleAssets.length,
    available: visibleAssets.filter(a => a.status === 'available').length,
    allocated: visibleAssets.filter(a => a.status === 'allocated').length,
    maintenance: visibleAssets.filter(a => a.status === 'under_maintenance').length,
    warrantyExpiring: visibleAssets.filter(a => a.warranty_expiry && new Date(a.warranty_expiry) <= new Date(Date.now() + 30 * 86400000)).length,
  };

  const handleCreate = () => {
    createAsset.mutate({
      asset_tag: form.asset_tag, name: form.name, category: form.category || 'other',
      serial_number: form.serial_number, vendor: form.vendor, model: form.model,
      manufacturer: form.manufacturer, purchase_date: form.purchase_date || null,
      purchase_cost: hideFinancials ? null : (form.purchase_cost ? parseFloat(form.purchase_cost) : null),
      warranty_expiry: form.warranty_expiry || null, location: form.location,
      department: form.department, description: form.description,
    }, { onSuccess: () => { setShowCreate(false); setForm({}); } });
  };

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">{isEngineer ? 'My Assets' : 'Asset Management'}</h1>
            <p className="text-xs text-muted-foreground">
              {isEngineer ? 'Assets assigned to you' : 'Track, allocate, and maintain your IT assets'}
            </p>
          </div>
          {canManage && (
            <Dialog open={showCreate} onOpenChange={setShowCreate}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="w-4 h-4 mr-1" /> Add Asset</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Add New Asset</DialogTitle></DialogHeader>
                <div className="grid gap-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Asset Tag *</Label><Input value={form.asset_tag || ''} onChange={e => setForm(f => ({ ...f, asset_tag: e.target.value }))} placeholder="AST-001" /></div>
                    <div><Label>Name *</Label><Input value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="MacBook Pro 16" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Category</Label>
                      <Select value={form.category || 'other'} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['desktop','laptop','server','network_device','software','peripheral','mobile','other'].map(c =>
                            <SelectItem key={c} value={c}>{c.replace('_', ' ').replace(/^\w/, l => l.toUpperCase())}</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div><Label>Serial Number</Label><Input value={form.serial_number || ''} onChange={e => setForm(f => ({ ...f, serial_number: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Vendor</Label><Input value={form.vendor || ''} onChange={e => setForm(f => ({ ...f, vendor: e.target.value }))} /></div>
                    <div><Label>Model</Label><Input value={form.model || ''} onChange={e => setForm(f => ({ ...f, model: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label>Manufacturer</Label><Input value={form.manufacturer || ''} onChange={e => setForm(f => ({ ...f, manufacturer: e.target.value }))} /></div>
                    <div><Label>Location</Label><Input value={form.location || ''} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
                  </div>
                  <div className={`grid ${hideFinancials ? 'grid-cols-2' : 'grid-cols-3'} gap-3`}>
                    <div><Label>Purchase Date</Label><Input type="date" value={form.purchase_date || ''} onChange={e => setForm(f => ({ ...f, purchase_date: e.target.value }))} /></div>
                    {!hideFinancials && <div><Label>Purchase Cost</Label><Input type="number" value={form.purchase_cost || ''} onChange={e => setForm(f => ({ ...f, purchase_cost: e.target.value }))} /></div>}
                    <div><Label>Warranty Expiry</Label><Input type="date" value={form.warranty_expiry || ''} onChange={e => setForm(f => ({ ...f, warranty_expiry: e.target.value }))} /></div>
                  </div>
                  <div><Label>Department</Label><Input value={form.department || ''} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} /></div>
                  <div><Label>Description</Label><Textarea value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
                  <Button onClick={handleCreate} disabled={!form.asset_tag || !form.name || createAsset.isPending}>
                    {createAsset.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />} Create Asset
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Total Assets', value: stats.total, icon: <Package className="w-4 h-4 text-primary" /> },
            { label: 'Available', value: stats.available, icon: <Monitor className="w-4 h-4 text-primary" /> },
            { label: 'Allocated', value: stats.allocated, icon: <UserPlus className="w-4 h-4 text-primary" /> },
            { label: 'Maintenance', value: stats.maintenance, icon: <Wrench className="w-4 h-4 text-primary" /> },
            { label: 'Warranty Expiring', value: stats.warrantyExpiring, icon: <AlertTriangle className="w-4 h-4 text-destructive" /> },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="p-3 flex items-center gap-3">
                {s.icon}
                <div><p className="text-xs text-muted-foreground">{s.label}</p><p className="text-lg font-bold">{s.value}</p></div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-8" placeholder="Search assets..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {['desktop','laptop','server','network_device','software','peripheral','mobile','other'].map(c =>
                <SelectItem key={c} value={c}>{c.replace('_', ' ').replace(/^\w/, l => l.toUpperCase())}</SelectItem>
              )}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {['available','allocated','under_maintenance','retired','disposed'].map(s =>
                <SelectItem key={s} value={s}>{s.replace('_', ' ').replace(/^\w/, l => l.toUpperCase())}</SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>

        {/* Assets Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Asset</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Serial No.</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Warranty</TableHead>
                    {!hideFinancials && <TableHead>Cost</TableHead>}
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={hideFinancials ? 8 : 9} className="text-center py-8 text-muted-foreground">No assets found</TableCell></TableRow>
                  ) : filtered.map(asset => (
                    <TableRow key={asset.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {categoryIcons[asset.category] || <Package className="w-4 h-4" />}
                          <div>
                            <Link to={`/assets/${asset.id}`} className="font-medium text-sm hover:text-primary transition-colors">{asset.name}</Link>
                            <p className="text-xs text-muted-foreground">{asset.asset_tag}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{asset.category.replace('_', ' ')}</Badge></TableCell>
                      <TableCell className="text-xs font-mono">{asset.serial_number || '—'}</TableCell>
                      <TableCell className="text-xs">{asset.vendor || '—'}</TableCell>
                      <TableCell className="text-xs">{asset.location || '—'}</TableCell>
                      <TableCell><Badge className={`text-[10px] ${statusColors[asset.status] || ''}`}>{asset.status.replace('_', ' ')}</Badge></TableCell>
                      <TableCell className="text-xs">
                        {asset.warranty_expiry ? (
                          <span className={new Date(asset.warranty_expiry) < new Date() ? 'text-destructive' : ''}>
                            {format(new Date(asset.warranty_expiry), 'dd MMM yyyy')}
                          </span>
                        ) : '—'}
                      </TableCell>
                      {!hideFinancials && (
                        <TableCell className="text-xs">{asset.purchase_cost ? `₹${asset.purchase_cost.toLocaleString()}` : '—'}</TableCell>
                      )}
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="w-4 h-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild><Link to={`/assets/${asset.id}`}><Eye className="w-3 h-3 mr-2" /> View Details</Link></DropdownMenuItem>
                            {canManage && <DropdownMenuItem onClick={() => setAllocateAsset(asset)}><UserPlus className="w-3 h-3 mr-2" /> Allocate</DropdownMenuItem>}
                            <DropdownMenuItem onClick={() => setMaintenanceAsset(asset)}><Wrench className="w-3 h-3 mr-2" /> Service Log</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setQrAsset(asset)}><QrCode className="w-3 h-3 mr-2" /> Generate QR</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <AssetQRDialog asset={qrAsset} open={!!qrAsset} onOpenChange={o => !o && setQrAsset(null)} />
      <AssetAllocateDialog asset={allocateAsset} open={!!allocateAsset} onOpenChange={o => !o && setAllocateAsset(null)} />
      <MaintenanceLogDialog asset={maintenanceAsset} open={!!maintenanceAsset} onOpenChange={o => !o && setMaintenanceAsset(null)} />
    </MainLayout>
  );
};

export default AssetManagement;
