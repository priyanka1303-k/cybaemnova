import { useState } from 'react';
import { Plus, Palette, Trash2, Star, Building2 } from 'lucide-react';
import PageHeader from '@/components/finance/ui/PageHeader';
import FinanceCard from '@/components/finance/ui/FinanceCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useBrands, useUpsertBrand, useDeleteBrand, type DocumentBrand } from '@/hooks/useDocumentTemplates';

const EMPTY: Partial<DocumentBrand> = {
  name: '',
  legal_name: '',
  color_primary: '#4F46E5',
  color_accent: '#7C3AED',
  font_family: 'Plus Jakarta Sans',
  region: 'IN',
  currency: 'INR',
  gst_number: '',
  pan_number: '',
  upi_id: '',
  footer_text: '',
};

export default function BrandManager() {
  const { data: brands = [], isLoading } = useBrands();
  const upsert = useUpsertBrand();
  const del = useDeleteBrand();
  const [editing, setEditing] = useState<Partial<DocumentBrand> | null>(null);

  return (
    <div className="px-4 md:px-6 py-6 space-y-6">
      <PageHeader
        title="Brands & White-Label"
        subtitle="Manage logos, colors, and legal details for every entity you bill from"
        actions={
          <Button onClick={() => setEditing(EMPTY)} className="gap-2">
            <Plus className="h-4 w-4" /> New Brand
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="h-44 rounded-xl bg-muted/40 animate-pulse" />
          ))}
        </div>
      ) : brands.length === 0 ? (
        <FinanceCard className="p-12 text-center">
          <Palette className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="text-lg font-semibold">No brands yet</h3>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            Add your first brand to start sending fully white-labeled documents.
          </p>
          <Button onClick={() => setEditing(EMPTY)} className="gap-2">
            <Plus className="h-4 w-4" /> Add brand
          </Button>
        </FinanceCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {brands.map((b) => (
            <FinanceCard key={b.id} className="p-0 overflow-hidden">
              <div
                className="h-20 flex items-center px-5 gap-3"
                style={{
                  background: `linear-gradient(120deg, ${b.color_primary}, ${b.color_accent})`,
                }}
              >
                {b.logo_url ? (
                  <img src={b.logo_url} alt={b.name} className="h-10 w-10 rounded bg-white/90 object-contain p-1" />
                ) : (
                  <div className="h-10 w-10 rounded bg-white/20 flex items-center justify-center">
                    <Building2 className="h-5 w-5 text-white" />
                  </div>
                )}
                <div className="text-white">
                  <div className="font-semibold leading-tight flex items-center gap-1.5">
                    {b.name}
                    {b.is_default && <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />}
                  </div>
                  <div className="text-[11px] opacity-80">{b.region} · {b.currency}</div>
                </div>
              </div>
              <div className="p-4 space-y-2 text-sm">
                {b.legal_name && <p className="text-muted-foreground text-xs">{b.legal_name}</p>}
                {b.gst_number && (
                  <p className="text-xs"><span className="text-muted-foreground">GST:</span> {b.gst_number}</p>
                )}
                <div className="flex gap-1 pt-2">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => setEditing(b)}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      if (confirm(`Delete brand "${b.name}"?`)) del.mutate(b.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            </FinanceCard>
          ))}
        </div>
      )}

      <BrandDialog
        open={!!editing}
        brand={editing}
        onOpenChange={(v) => !v && setEditing(null)}
        onSave={(b) => {
          upsert.mutate(b as DocumentBrand & { name: string }, {
            onSuccess: () => setEditing(null),
          });
        }}
      />
    </div>
  );
}

function BrandDialog({
  open,
  brand,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  brand: Partial<DocumentBrand> | null;
  onOpenChange: (v: boolean) => void;
  onSave: (b: Partial<DocumentBrand>) => void;
}) {
  const [form, setForm] = useState<Partial<DocumentBrand>>(brand ?? {});
  // sync when brand changes
  if (brand && form !== brand && form.id !== brand.id) {
    setForm(brand);
  }
  const update = <K extends keyof DocumentBrand>(k: K, v: DocumentBrand[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{brand?.id ? 'Edit brand' : 'New brand'}</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="identity" className="mt-2">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="identity">Identity</TabsTrigger>
            <TabsTrigger value="legal">Legal & Tax</TabsTrigger>
            <TabsTrigger value="payment">Payment</TabsTrigger>
          </TabsList>

          <TabsContent value="identity" className="space-y-4 pt-4">
            <Field label="Brand name *">
              <Input value={form.name ?? ''} onChange={(e) => update('name', e.target.value)} />
            </Field>
            <Field label="Legal entity name">
              <Input value={form.legal_name ?? ''} onChange={(e) => update('legal_name', e.target.value)} />
            </Field>
            <Field label="Logo URL">
              <Input value={form.logo_url ?? ''} onChange={(e) => update('logo_url', e.target.value)} placeholder="https://…" />
            </Field>
            <Field label="Authorized signature URL">
              <Input value={form.signature_url ?? ''} onChange={(e) => update('signature_url', e.target.value)} placeholder="https://…" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Primary color">
                <div className="flex gap-2">
                  <Input type="color" value={form.color_primary ?? '#4F46E5'} onChange={(e) => update('color_primary', e.target.value)} className="w-14 p-1" />
                  <Input value={form.color_primary ?? ''} onChange={(e) => update('color_primary', e.target.value)} />
                </div>
              </Field>
              <Field label="Accent color">
                <div className="flex gap-2">
                  <Input type="color" value={form.color_accent ?? '#7C3AED'} onChange={(e) => update('color_accent', e.target.value)} className="w-14 p-1" />
                  <Input value={form.color_accent ?? ''} onChange={(e) => update('color_accent', e.target.value)} />
                </div>
              </Field>
            </div>
            <Field label="Font family">
              <Input value={form.font_family ?? ''} onChange={(e) => update('font_family', e.target.value)} />
            </Field>
            <Field label="Footer text">
              <Textarea rows={2} value={form.footer_text ?? ''} onChange={(e) => update('footer_text', e.target.value)} placeholder="Thank you for your business…" />
            </Field>
          </TabsContent>

          <TabsContent value="legal" className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Region">
                <Input value={form.region ?? 'IN'} onChange={(e) => update('region', e.target.value)} />
              </Field>
              <Field label="Currency">
                <Input value={form.currency ?? 'INR'} onChange={(e) => update('currency', e.target.value)} />
              </Field>
            </div>
            <Field label="GST number">
              <Input value={form.gst_number ?? ''} onChange={(e) => update('gst_number', e.target.value)} placeholder="29ABCDE1234F1Z5" />
            </Field>
            <Field label="PAN number">
              <Input value={form.pan_number ?? ''} onChange={(e) => update('pan_number', e.target.value)} placeholder="ABCDE1234F" />
            </Field>
          </TabsContent>

          <TabsContent value="payment" className="space-y-4 pt-4">
            <Field label="UPI ID">
              <Input value={form.upi_id ?? ''} onChange={(e) => update('upi_id', e.target.value)} placeholder="company@hdfcbank" />
            </Field>
            <p className="text-xs text-muted-foreground">
              Bank account details can be added per template. UPI ID powers QR payment generation.
            </p>
          </TabsContent>
        </Tabs>
        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!form.name?.trim()} onClick={() => onSave(form)}>Save brand</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
