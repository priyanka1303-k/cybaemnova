
-- Add grn_id to purchase_payments for GRN→Invoice→Payment linking
ALTER TABLE public.purchase_payments 
ADD COLUMN IF NOT EXISTS grn_id uuid REFERENCES public.goods_received_notes(id);

-- Add invoice_date to purchase_payments if not exists (already exists per schema)
-- Add indexes for cross-module queries
CREATE INDEX IF NOT EXISTS idx_purchase_orders_purchase_request_id ON public.purchase_orders(purchase_request_id);
CREATE INDEX IF NOT EXISTS idx_goods_received_notes_purchase_order_id ON public.goods_received_notes(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_purchase_payments_purchase_order_id ON public.purchase_payments(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_purchase_payments_grn_id ON public.purchase_payments(grn_id);
CREATE INDEX IF NOT EXISTS idx_procurement_inventory_grn_id ON public.procurement_inventory(grn_id);
CREATE INDEX IF NOT EXISTS idx_procurement_inventory_purchase_order_id ON public.procurement_inventory(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_vendor_id ON public.purchase_orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_goods_received_notes_vendor_id ON public.goods_received_notes(vendor_id);
CREATE INDEX IF NOT EXISTS idx_purchase_payments_vendor_id ON public.purchase_payments(vendor_id);
