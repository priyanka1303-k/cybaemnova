import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, Mail, Phone, MapPin, CreditCard, Star, FileText, Package, IndianRupee } from 'lucide-react';
import { VENDOR_CATEGORY_LABELS, type Vendor } from '@/hooks/useVendors';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { PO_STATUS_LABELS } from '@/hooks/usePurchaseOrders';
import AssignedUsersSection from '@/components/shared/AssignedUsersSection';
import { format } from 'date-fns';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendor: Vendor | null;
}

const InfoRow: React.FC<{ icon: React.ReactNode; label: string; value: string | React.ReactNode }> = ({ icon, label, value }) => (
  <div className="flex items-start gap-3 py-2">
    <div className="p-1.5 rounded-md bg-muted/60 text-muted-foreground">{icon}</div>
    <div>
      <p className="text-[11px] text-muted-foreground font-medium">{label}</p>
      <p className="text-sm font-medium">{value || '—'}</p>
    </div>
  </div>
);

const VendorDetailDialog: React.FC<Props> = ({ open, onOpenChange, vendor }) => {
  const { orders } = usePurchaseOrders();

  if (!vendor) return null;

  const vendorOrders = orders.filter(o => o.vendor_id === vendor.id);
  const totalPOValue = vendorOrders.reduce((s, o) => s + Number(o.grand_total), 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10">
              <Building2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg">{vendor.vendor_name}</DialogTitle>
              <DialogDescription className="flex items-center gap-2 mt-0.5">
                <Badge variant="outline" className="text-[10px]">{VENDOR_CATEGORY_LABELS[vendor.category] || vendor.category}</Badge>
                <Badge variant={vendor.is_active ? 'default' : 'secondary'} className="text-[10px]">{vendor.is_active ? 'Active' : 'Inactive'}</Badge>
                <div className="flex items-center gap-0.5 ml-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`w-3 h-3 ${i < vendor.rating ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/20'}`} />
                  ))}
                </div>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Tabs defaultValue="details" className="mt-2">
          <TabsList className="w-full grid grid-cols-3 h-9">
            <TabsTrigger value="details" className="text-xs">Details</TabsTrigger>
            <TabsTrigger value="orders" className="text-xs">Purchase Orders ({vendorOrders.length})</TabsTrigger>
            <TabsTrigger value="team" className="text-xs">Team</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="mt-4 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <Card className="border-none shadow-sm">
                <CardContent className="p-3 text-center">
                  <FileText className="w-4 h-4 mx-auto text-primary mb-1" />
                  <p className="text-lg font-bold text-primary">{vendorOrders.length}</p>
                  <p className="text-[10px] text-muted-foreground">Total POs</p>
                </CardContent>
              </Card>
              <Card className="border-none shadow-sm">
                <CardContent className="p-3 text-center">
                  <IndianRupee className="w-4 h-4 mx-auto text-success mb-1" />
                  <p className="text-lg font-bold text-success">₹{totalPOValue.toLocaleString('en-IN')}</p>
                  <p className="text-[10px] text-muted-foreground">Total Value</p>
                </CardContent>
              </Card>
              <Card className="border-none shadow-sm">
                <CardContent className="p-3 text-center">
                  <Package className="w-4 h-4 mx-auto text-accent mb-1" />
                  <p className="text-lg font-bold text-accent">{vendorOrders.filter(o => o.status === 'delivered').length}</p>
                  <p className="text-[10px] text-muted-foreground">Delivered</p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-none shadow-sm">
              <CardContent className="p-4 space-y-1">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Contact Information</h4>
                <InfoRow icon={<Building2 className="w-3.5 h-3.5" />} label="Contact Person" value={vendor.contact_person || '—'} />
                <InfoRow icon={<Mail className="w-3.5 h-3.5" />} label="Email" value={vendor.email || '—'} />
                <InfoRow icon={<Phone className="w-3.5 h-3.5" />} label="Phone" value={vendor.phone || '—'} />
                <InfoRow icon={<MapPin className="w-3.5 h-3.5" />} label="Address" value={[vendor.address, vendor.city, vendor.country].filter(Boolean).join(', ') || '—'} />
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardContent className="p-4 space-y-1">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Financial Details</h4>
                <InfoRow icon={<CreditCard className="w-3.5 h-3.5" />} label="GST Number" value={vendor.gst_number || '—'} />
                <InfoRow icon={<CreditCard className="w-3.5 h-3.5" />} label="PAN Number" value={vendor.pan_number || '—'} />
                <InfoRow icon={<CreditCard className="w-3.5 h-3.5" />} label="Payment Terms" value={vendor.payment_terms || '—'} />
              </CardContent>
            </Card>

            {vendor.notes && (
              <Card className="border-none shadow-sm">
                <CardContent className="p-4">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Notes</h4>
                  <p className="text-sm text-muted-foreground">{vendor.notes}</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="orders" className="mt-4">
            {vendorOrders.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No purchase orders for this vendor</p>
              </div>
            ) : (
              <div className="space-y-2">
                {vendorOrders.map(o => (
                  <Card key={o.id} className="border-none shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-semibold text-primary">PO-{o.po_number}</span>
                        <Badge variant={o.status === 'approved' || o.status === 'delivered' ? 'default' : 'outline'} className="text-[10px]">
                          {PO_STATUS_LABELS[o.status] || o.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="font-semibold tabular-nums">₹{Number(o.grand_total).toLocaleString('en-IN')}</span>
                        <span className="text-xs text-muted-foreground">{format(new Date(o.created_at), 'dd MMM yyyy')}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="team" className="mt-4">
            <AssignedUsersSection entityType="vendor" entityId={vendor.id} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default VendorDetailDialog;
