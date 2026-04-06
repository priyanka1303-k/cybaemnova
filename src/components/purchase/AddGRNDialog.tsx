import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Package, Link, AlertTriangle } from 'lucide-react';
import { useGoodsReceived } from '@/hooks/useGoodsReceived';
import { useVendors } from '@/hooks/useVendors';
import { usePurchaseOrders } from '@/hooks/usePurchaseOrders';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

const AddGRNDialog: React.FC<Props> = ({ open, onOpenChange }) => {
  const { createGRN } = useGoodsReceived();
  const { vendors } = useVendors();
  const { orders, updateOrder } = usePurchaseOrders();
  const { user } = useAuth();
  const qc = useQueryClient();

  const [form, setForm] = useState({
    vendor_id: '',
    purchase_order_id: '',
    total_ordered_qty: '',
    total_received_qty: '',
    total_rejected_qty: '0',
    quality_status: 'pending',
    inspection_notes: '',
    notes: '',
    items: [] as any[],
  });

  // Filter POs that are approved/sent/acknowledged/in_transit
  const eligiblePOs = orders.filter(o => ['approved', 'sent', 'acknowledged', 'in_transit'].includes(o.status));

  // Auto-populate from PO selection
  const handlePOSelect = (poId: string) => {
    const po = orders.find(o => o.id === poId);
    setForm(prev => ({
      ...prev,
      purchase_order_id: poId,
      vendor_id: po?.vendor_id || prev.vendor_id,
      total_ordered_qty: String(po?.items?.reduce((s: number, i: any) => s + (Number(i.quantity) || 0), 0) || 0),
      items: po?.items || [],
    }));
  };

  const selectedPO = orders.find(o => o.id === form.purchase_order_id);

  const handleSubmit = async () => {
    if (!form.vendor_id) return;

    const grnItems = form.items.map((item: any, idx: number) => ({
      name: item.name || item.item_name || `Item ${idx + 1}`,
      ordered_qty: Number(item.quantity) || 0,
      received_qty: Number(item.received_qty) || Number(item.quantity) || 0,
      rejected_qty: Number(item.rejected_qty) || 0,
      unit_price: Number(item.unit_price) || 0,
    }));

    createGRN.mutate({
      vendor_id: form.vendor_id,
      purchase_order_id: form.purchase_order_id || null,
      total_ordered_qty: Number(form.total_ordered_qty) || 0,
      total_received_qty: Number(form.total_received_qty) || 0,
      total_rejected_qty: Number(form.total_rejected_qty) || 0,
      quality_status: form.quality_status,
      inspection_notes: form.inspection_notes || null,
      notes: form.notes || null,
      items: grnItems,
      status: 'submitted',
    }, {
      onSuccess: async () => {
        // Update PO status based on received qty
        if (form.purchase_order_id && selectedPO) {
          const totalOrdered = Number(form.total_ordered_qty) || 0;
          const totalReceived = Number(form.total_received_qty) || 0;
          const newStatus = totalReceived >= totalOrdered ? 'delivered' : 'in_transit';
          
          try {
            await updateOrder.mutateAsync({
              id: form.purchase_order_id,
              status: newStatus,
            });
          } catch (e) {
            // Status update is best-effort
          }

          // Create inventory entries from GRN items
          if (user) {
            const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user.id).single();
            if (profile?.tenant_id) {
              const inventoryItems = grnItems
                .filter(i => i.received_qty > 0)
                .map(i => ({
                  tenant_id: profile.tenant_id,
                  item_name: i.name,
                  quantity: i.received_qty,
                  unit_cost: i.unit_price,
                  total_value: i.received_qty * i.unit_price,
                  purchase_order_id: form.purchase_order_id || null,
                  vendor_id: form.vendor_id,
                  status: 'in_stock',
                  created_by: user.id,
                }));
              
              if (inventoryItems.length > 0) {
                await supabase.from('procurement_inventory' as any).insert(inventoryItems);
                qc.invalidateQueries({ queryKey: ['procurement_inventory'] });
              }
            }
          }
        }

        onOpenChange(false);
        setForm({ vendor_id: '', purchase_order_id: '', total_ordered_qty: '', total_received_qty: '', total_rejected_qty: '0', quality_status: 'pending', inspection_notes: '', notes: '', items: [] });
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            Record Goods Received
          </DialogTitle>
          <DialogDescription>Link to a Purchase Order to auto-populate items</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {/* Link to PO */}
          <div className="grid gap-2">
            <Label className="text-xs font-medium flex items-center gap-1.5">
              <Link className="w-3 h-3" />Link to Purchase Order
            </Label>
            <Select value={form.purchase_order_id} onValueChange={handlePOSelect}>
              <SelectTrigger><SelectValue placeholder="Select PO to receive goods against" /></SelectTrigger>
              <SelectContent>
                {eligiblePOs.map(o => (
                  <SelectItem key={o.id} value={o.id}>
                    PO-{o.po_number} — {o.vendor?.vendor_name} (₹{Number(o.grand_total).toLocaleString('en-IN')})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedPO && (
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className="text-[10px]">PO-{selectedPO.po_number}</Badge>
                <Badge variant="secondary" className="text-[10px]">{selectedPO.items?.length || 0} items</Badge>
                <Badge variant="secondary" className="text-[10px]">₹{Number(selectedPO.grand_total).toLocaleString('en-IN')}</Badge>
              </div>
            )}
          </div>

          {/* Vendor */}
          <div className="grid gap-2">
            <Label className="text-xs font-medium">Vendor *</Label>
            <Select value={form.vendor_id} onValueChange={v => setForm(p => ({ ...p, vendor_id: v }))}>
              <SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger>
              <SelectContent>{vendors.filter(v => v.is_active).map(v => (
                <SelectItem key={v.id} value={v.id}>{v.vendor_name}</SelectItem>
              ))}</SelectContent>
            </Select>
          </div>

          {/* PO Items (auto-populated) */}
          {form.items.length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs font-medium">Received Items</Label>
              <div className="border rounded-lg overflow-hidden">
                <div className="grid grid-cols-[1fr_80px_80px_80px] gap-2 p-2 bg-muted/40 text-[10px] font-medium text-muted-foreground uppercase">
                  <span>Item</span><span>Ordered</span><span>Received</span><span>Rejected</span>
                </div>
                {form.items.map((item: any, idx: number) => (
                  <div key={idx} className="grid grid-cols-[1fr_80px_80px_80px] gap-2 p-2 border-t items-center">
                    <span className="text-xs font-medium">{item.name || item.item_name}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{item.quantity}</span>
                    <Input
                      type="number"
                      className="h-7 text-xs"
                      value={item.received_qty ?? item.quantity}
                      onChange={e => {
                        const newItems = [...form.items];
                        newItems[idx] = { ...newItems[idx], received_qty: Number(e.target.value) };
                        const totalReceived = newItems.reduce((s, i) => s + (Number(i.received_qty) ?? (Number(i.quantity) || 0)), 0);
                        setForm(p => ({ ...p, items: newItems, total_received_qty: String(totalReceived) }));
                      }}
                    />
                    <Input
                      type="number"
                      className="h-7 text-xs"
                      value={item.rejected_qty ?? 0}
                      onChange={e => {
                        const newItems = [...form.items];
                        newItems[idx] = { ...newItems[idx], rejected_qty: Number(e.target.value) };
                        const totalRejected = newItems.reduce((s, i) => s + (Number(i.rejected_qty) || 0), 0);
                        setForm(p => ({ ...p, items: newItems, total_rejected_qty: String(totalRejected) }));
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Manual qty entry when no PO linked */}
          {form.items.length === 0 && (
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-2">
                <Label className="text-xs font-medium">Ordered Qty</Label>
                <Input type="number" value={form.total_ordered_qty} onChange={e => setForm(p => ({ ...p, total_ordered_qty: e.target.value }))} />
              </div>
              <div className="grid gap-2">
                <Label className="text-xs font-medium">Received Qty</Label>
                <Input type="number" value={form.total_received_qty} onChange={e => setForm(p => ({ ...p, total_received_qty: e.target.value }))} />
              </div>
              <div className="grid gap-2">
                <Label className="text-xs font-medium">Rejected Qty</Label>
                <Input type="number" value={form.total_rejected_qty} onChange={e => setForm(p => ({ ...p, total_rejected_qty: e.target.value }))} />
              </div>
            </div>
          )}

          <div className="grid gap-2">
            <Label className="text-xs font-medium">Quality Status</Label>
            <Select value={form.quality_status} onValueChange={v => setForm(p => ({ ...p, quality_status: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="partial">Partial Accept</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label className="text-xs font-medium">Inspection Notes</Label>
            <Textarea value={form.inspection_notes} onChange={e => setForm(p => ({ ...p, inspection_notes: e.target.value }))} rows={2} />
          </div>

          {Number(form.total_rejected_qty) > 0 && (
            <div className="flex items-center gap-2 text-xs text-destructive bg-destructive/5 rounded-lg p-2.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{form.total_rejected_qty} items rejected — vendor will be notified</span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!form.vendor_id || createGRN.isPending}>
            {createGRN.isPending ? 'Saving...' : 'Record GRN'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddGRNDialog;
