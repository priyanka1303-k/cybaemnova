import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAssets, useAssetAllocations, useMaintenanceLogs } from '@/hooks/useAssets';
import { QRCodeSVG } from 'qrcode.react';
import { Package, Wrench, UserPlus, QrCode, Clock, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import AssetAllocateDialog from '@/components/assets/AssetAllocateDialog';
import MaintenanceLogDialog from '@/components/assets/MaintenanceLogDialog';

const AssetDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data: assets, isLoading } = useAssets();
  const { data: allocations } = useAssetAllocations(id);
  const { data: logs } = useMaintenanceLogs(id);
  const [showAllocate, setShowAllocate] = useState(false);
  const [showMaintenance, setShowMaintenance] = useState(false);

  const asset = assets?.find(a => a.id === id);

  if (isLoading) return <MainLayout><div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div></MainLayout>;
  if (!asset) return <MainLayout><div className="text-center py-12 text-muted-foreground">Asset not found</div></MainLayout>;

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold">{asset.name}</h1>
            <p className="text-xs text-muted-foreground">{asset.asset_tag} • {asset.category}</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowAllocate(true)}><UserPlus className="w-4 h-4 mr-1" /> Allocate</Button>
            <Button size="sm" variant="outline" onClick={() => setShowMaintenance(true)}><Wrench className="w-4 h-4 mr-1" /> Service Log</Button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <Card className="md:col-span-2">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Details</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Serial Number', asset.serial_number],
                  ['Vendor', asset.vendor],
                  ['Model', asset.model],
                  ['Manufacturer', asset.manufacturer],
                  ['Location', asset.location],
                  ['Department', asset.department],
                  ['Purchase Date', asset.purchase_date ? format(new Date(asset.purchase_date), 'dd MMM yyyy') : null],
                  ['Purchase Cost', asset.purchase_cost ? `₹${asset.purchase_cost.toLocaleString()}` : null],
                  ['Warranty Expiry', asset.warranty_expiry ? format(new Date(asset.warranty_expiry), 'dd MMM yyyy') : null],
                  ['Status', asset.status],
                ].map(([label, value]) => (
                  <div key={label as string}>
                    <p className="text-[10px] text-muted-foreground">{label}</p>
                    <p className="text-xs font-medium">{(value as string) || '—'}</p>
                  </div>
                ))}
              </div>
              {asset.description && <p className="text-xs text-muted-foreground mt-3 pt-3 border-t">{asset.description}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1"><QrCode className="w-4 h-4" /> QR Code</CardTitle></CardHeader>
            <CardContent className="flex justify-center">
              <div className="p-3 bg-white rounded-lg">
                <QRCodeSVG value={`${window.location.origin}/assets/${asset.id}`} size={150} level="M" includeMargin />
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="allocations">
          <TabsList>
            <TabsTrigger value="allocations" className="text-xs">Allocation History</TabsTrigger>
            <TabsTrigger value="maintenance" className="text-xs">Service History</TabsTrigger>
          </TabsList>
          <TabsContent value="allocations">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Type</TableHead><TableHead>Date</TableHead><TableHead>Return</TableHead><TableHead>Condition</TableHead><TableHead>Status</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {!allocations?.length ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No allocation history</TableCell></TableRow>
                    ) : allocations.map(a => (
                      <TableRow key={a.id}>
                        <TableCell className="text-xs">{a.allocation_type}</TableCell>
                        <TableCell className="text-xs">{format(new Date(a.allocation_date), 'dd MMM yyyy')}</TableCell>
                        <TableCell className="text-xs">{a.actual_return_date ? format(new Date(a.actual_return_date), 'dd MMM yyyy') : a.expected_return_date ? format(new Date(a.expected_return_date), 'dd MMM yyyy') : '—'}</TableCell>
                        <TableCell className="text-xs">{a.condition_at_allocation}</TableCell>
                        <TableCell><Badge variant={a.is_active ? 'default' : 'secondary'} className="text-[10px]">{a.is_active ? 'Active' : 'Returned'}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="maintenance">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Title</TableHead><TableHead>Type</TableHead><TableHead>Date</TableHead><TableHead>Cost</TableHead><TableHead>Vendor</TableHead><TableHead>Warranty</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {!logs?.length ? (
                      <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No service history</TableCell></TableRow>
                    ) : logs.map(l => (
                      <TableRow key={l.id}>
                        <TableCell><p className="text-xs font-medium">{l.title}</p><p className="text-[10px] text-muted-foreground">{l.resolution || '—'}</p></TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{l.maintenance_type}</Badge></TableCell>
                        <TableCell className="text-xs">{format(new Date(l.start_date), 'dd MMM yyyy')}</TableCell>
                        <TableCell className="text-xs">₹{l.cost.toLocaleString()}</TableCell>
                        <TableCell className="text-xs">{l.vendor_name || '—'}</TableCell>
                        <TableCell><Badge variant={l.is_warranty_claim ? 'default' : 'secondary'} className="text-[10px]">{l.is_warranty_claim ? 'Yes' : 'No'}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <AssetAllocateDialog asset={asset} open={showAllocate} onOpenChange={setShowAllocate} />
        <MaintenanceLogDialog asset={asset} open={showMaintenance} onOpenChange={setShowMaintenance} />
      </div>
    </MainLayout>
  );
};

export default AssetDetail;
