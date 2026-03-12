import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Star, Upload } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useVendors, VENDOR_CATEGORY_LABELS } from '@/hooks/useVendors';
import AddVendorDialog from './AddVendorDialog';
import ImportVendorsDialog from './ImportVendorsDialog';
import AssignedUsersSection from '@/components/shared/AssignedUsersSection';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const VendorsTab: React.FC = () => {
  const { vendors, isLoading } = useVendors();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<any | null>(null);

  const filtered = vendors.filter(v => {
    if (search && !v.vendor_name.toLowerCase().includes(search.toLowerCase()) && !v.contact_person?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search vendors..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8" />
        </div>
        <Button onClick={() => setShowImport(true)} size="sm" variant="outline"><Upload className="w-4 h-4 mr-1" />Import</Button>
        <Button onClick={() => setShowAdd(true)} size="sm"><Plus className="w-4 h-4 mr-1" />Add Vendor</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor Name</TableHead>
                <TableHead>Contact Person</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No vendors found</TableCell></TableRow>
              ) : filtered.map(v => (
                <TableRow key={v.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelectedVendor(v)}>
                  <TableCell className="font-medium">{v.vendor_name}</TableCell>
                  <TableCell className="text-sm">{v.contact_person || '—'}</TableCell>
                  <TableCell className="text-sm">{v.email || '—'}</TableCell>
                  <TableCell className="text-sm">{v.phone || '—'}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[10px]">{VENDOR_CATEGORY_LABELS[v.category] || v.category}</Badge></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < v.rating ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/30'}`} />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell><Badge variant={v.is_active ? 'default' : 'secondary'} className="text-[10px]">{v.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AddVendorDialog open={showAdd} onOpenChange={setShowAdd} />
      <ImportVendorsDialog open={showImport} onOpenChange={setShowImport} />

      <Dialog open={!!selectedVendor} onOpenChange={(open) => { if (!open) setSelectedVendor(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedVendor?.vendor_name}</DialogTitle>
          </DialogHeader>
          {selectedVendor && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Contact:</span> <span className="font-medium">{selectedVendor.contact_person || '—'}</span></div>
                <div><span className="text-muted-foreground">Email:</span> <span className="font-medium">{selectedVendor.email || '—'}</span></div>
                <div><span className="text-muted-foreground">Phone:</span> <span className="font-medium">{selectedVendor.phone || '—'}</span></div>
                <div><span className="text-muted-foreground">Category:</span> <Badge variant="outline" className="text-[10px] ml-1">{VENDOR_CATEGORY_LABELS[selectedVendor.category] || selectedVendor.category}</Badge></div>
              </div>
              <AssignedUsersSection entityType="vendor" entityId={selectedVendor.id} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VendorsTab;