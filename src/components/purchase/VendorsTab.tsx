import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Star, Upload, MoreHorizontal, Pencil, Trash2, Eye, FileText, Building2, TrendingUp, Users, ShieldCheck, Filter, ToggleLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useVendors, VENDOR_CATEGORY_LABELS, type Vendor } from '@/hooks/useVendors';
import AddVendorDialog from './AddVendorDialog';
import EditVendorDialog from './EditVendorDialog';
import VendorDetailDialog from './VendorDetailDialog';
import ImportVendorsDialog from './ImportVendorsDialog';
import { BulkDeleteBar } from '@/components/common/BulkDeleteBar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';

const VendorsTab: React.FC = () => {
  const { vendors, isLoading, updateVendor, deleteVendor, bulkDeleteVendors } = useVendors();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [viewVendor, setViewVendor] = useState<Vendor | null>(null);
  const [editVendor, setEditVendor] = useState<Vendor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vendor | null>(null);
  const [toggleTarget, setToggleTarget] = useState<Vendor | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = vendors.filter(v => {
    if (search && !v.vendor_name.toLowerCase().includes(search.toLowerCase()) && !v.contact_person?.toLowerCase().includes(search.toLowerCase()) && !v.email?.toLowerCase().includes(search.toLowerCase())) return false;
    if (categoryFilter !== 'all' && v.category !== categoryFilter) return false;
    if (statusFilter !== 'all') {
      if (statusFilter === 'active' && !v.is_active) return false;
      if (statusFilter === 'inactive' && v.is_active) return false;
    }
    if (ratingFilter !== 'all' && v.rating < Number(ratingFilter)) return false;
    return true;
  });

  const activeCount = vendors.filter(v => v.is_active).length;
  const inactiveCount = vendors.length - activeCount;
  const avgRating = vendors.length ? (vendors.reduce((s, v) => s + v.rating, 0) / vendors.length).toFixed(1) : '0';

  const kpis = [
    { label: 'Total Vendors', value: vendors.length, icon: Building2, color: 'text-primary', bgColor: 'bg-primary/10' },
    { label: 'Active', value: activeCount, icon: ShieldCheck, color: 'text-success', bgColor: 'bg-success/10' },
    { label: 'Inactive', value: inactiveCount, icon: ToggleLeft, color: 'text-muted-foreground', bgColor: 'bg-muted' },
    { label: 'Avg Rating', value: avgRating, icon: Star, color: 'text-amber-500', bgColor: 'bg-amber-500/10' },
  ];

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  const toggleAll = () => {
    setSelectedIds(prev => prev.length === filtered.length ? [] : filtered.map(v => v.id));
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteVendor.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleBulkDelete = async () => {
    await bulkDeleteVendors.mutateAsync(selectedIds);
    setSelectedIds([]);
  };

  const handleToggleStatus = async () => {
    if (!toggleTarget) return;
    await updateVendor.mutateAsync({ id: toggleTarget.id, is_active: !toggleTarget.is_active });
    setToggleTarget(null);
  };

  const handleUpdateRating = async (vendor: Vendor, rating: number) => {
    await updateVendor.mutateAsync({ id: vendor.id, rating });
    toast({ title: `Rating updated to ${rating} stars` });
  };

  return (
    <div className="space-y-6 mt-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Vendor Management</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Manage vendor records and relationships</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => setShowImport(true)} size="sm" variant="outline">
            <Upload className="w-4 h-4 mr-1" />Import
          </Button>
          <Button onClick={() => setShowAdd(true)} size="sm" className="shadow-sm">
            <Plus className="w-4 h-4 mr-1" />Add Vendor
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map(kpi => (
          <Card key={kpi.label} className="border-none shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-lg ${kpi.bgColor}`}>
                  <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
                <TrendingUp className="w-3.5 h-3.5 text-muted-foreground/40" />
              </div>
              <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
              <p className="text-[11px] text-muted-foreground font-medium mt-0.5">{kpi.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="border-none shadow-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search vendors..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9 h-9 bg-muted/30 border-0 focus-visible:bg-background focus-visible:ring-1"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[150px] h-9 bg-muted/30 border-0">
                  <Filter className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {Object.entries(VENDOR_CATEGORY_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[130px] h-9 bg-muted/30 border-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <Select value={ratingFilter} onValueChange={setRatingFilter}>
                <SelectTrigger className="w-[130px] h-9 bg-muted/30 border-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Ratings</SelectItem>
                  <SelectItem value="4">4+ Stars</SelectItem>
                  <SelectItem value="3">3+ Stars</SelectItem>
                  <SelectItem value="2">2+ Stars</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">{filtered.length} of {vendors.length} vendors</p>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border-none shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="w-[40px]">
                  <Checkbox
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onCheckedChange={toggleAll}
                  />
                </TableHead>
                <TableHead className="font-semibold text-xs">Vendor Name</TableHead>
                <TableHead className="font-semibold text-xs">Contact</TableHead>
                <TableHead className="font-semibold text-xs">Email</TableHead>
                <TableHead className="font-semibold text-xs">Category</TableHead>
                <TableHead className="font-semibold text-xs">Rating</TableHead>
                <TableHead className="font-semibold text-xs">Status</TableHead>
                <TableHead className="w-[60px] font-semibold text-xs text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-16">
                    <div className="flex flex-col items-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
                      <p className="text-sm text-muted-foreground">Loading vendors...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-16">
                    <div className="flex flex-col items-center gap-3">
                      <div className="p-3 rounded-full bg-muted">
                        <Building2 className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">No vendors found</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Add a vendor to get started</p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filtered.map(v => (
                <TableRow
                  key={v.id}
                  className="cursor-pointer hover:bg-primary/[0.02] transition-colors group"
                  onClick={() => setViewVendor(v)}
                >
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedIds.includes(v.id)}
                      onCheckedChange={() => toggleSelect(v.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-md bg-primary/5">
                        <Building2 className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <span className="font-medium text-sm">{v.vendor_name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{v.contact_person || '—'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{v.email || '—'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px] font-medium">{VENDOR_CATEGORY_LABELS[v.category] || v.category}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < v.rating ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/20'}`} />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={v.is_active ? 'default' : 'secondary'} className="text-[10px] font-medium">{v.is_active ? 'Active' : 'Inactive'}</Badge>
                  </TableCell>
                  <TableCell onClick={e => e.stopPropagation()} className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem onClick={() => setViewVendor(v)}>
                          <Eye className="h-3.5 w-3.5 mr-2" />View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setEditVendor(v)}>
                          <Pencil className="h-3.5 w-3.5 mr-2" />Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => setToggleTarget(v)}>
                          <ToggleLeft className="h-3.5 w-3.5 mr-2" />{v.is_active ? 'Deactivate' : 'Activate'}
                        </DropdownMenuItem>
                        {/* Rating submenu */}
                        <DropdownMenuItem onClick={() => handleUpdateRating(v, Math.min(5, v.rating + 1))} disabled={v.rating >= 5}>
                          <Star className="h-3.5 w-3.5 mr-2" />Increase Rating
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => setDeleteTarget(v)} className="text-destructive focus:text-destructive">
                          <Trash2 className="h-3.5 w-3.5 mr-2" />Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Bulk Delete Bar */}
      <BulkDeleteBar
        selectedCount={selectedIds.length}
        entityLabel="Vendors"
        onDelete={handleBulkDelete}
        onClear={() => setSelectedIds([])}
        isDeleting={bulkDeleteVendors.isPending}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Vendor</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <span className="font-semibold">{deleteTarget?.vendor_name}</span>? This cannot be undone. Vendors with active POs cannot be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Status Toggle Confirmation */}
      <AlertDialog open={!!toggleTarget} onOpenChange={open => { if (!open) setToggleTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{toggleTarget?.is_active ? 'Deactivate' : 'Activate'} Vendor</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to {toggleTarget?.is_active ? 'deactivate' : 'activate'} <span className="font-semibold">{toggleTarget?.vendor_name}</span>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleToggleStatus}>
              {toggleTarget?.is_active ? 'Deactivate' : 'Activate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AddVendorDialog open={showAdd} onOpenChange={setShowAdd} />
      <ImportVendorsDialog open={showImport} onOpenChange={setShowImport} />
      <EditVendorDialog open={!!editVendor} onOpenChange={open => { if (!open) setEditVendor(null); }} vendor={editVendor} />
      <VendorDetailDialog open={!!viewVendor} onOpenChange={open => { if (!open) setViewVendor(null); }} vendor={viewVendor} />
    </div>
  );
};

export default VendorsTab;
