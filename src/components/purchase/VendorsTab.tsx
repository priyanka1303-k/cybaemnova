import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useVendors, VENDOR_CATEGORY_LABELS } from '@/hooks/useVendors';
import AddVendorDialog from './AddVendorDialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const VendorsTab: React.FC = () => {
  const { vendors, isLoading } = useVendors();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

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
                <TableRow key={v.id}>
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
    </div>
  );
};

export default VendorsTab;
