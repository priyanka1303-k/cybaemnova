import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Palette, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useBrandKits } from './useStudioData';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

const StudioBrandKits: React.FC = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  const { data: kits = [] } = useBrandKits();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', primary_color: '#2383E2', secondary_color: '#37352F', accent_color: '#F0A93B', website: '', guidelines: '', logo_url: '' });

  const save = async () => {
    if (!tenantId || !form.name) { toast.error('Name required'); return; }
    const { error } = await (supabase as any).from('marketing_brand_kits').insert({ ...form, tenant_id: tenantId });
    if (error) { toast.error(error.message); return; }
    toast.success('Brand kit created');
    setOpen(false);
    setForm({ name: '', primary_color: '#2383E2', secondary_color: '#37352F', accent_color: '#F0A93B', website: '', guidelines: '', logo_url: '' });
    qc.invalidateQueries({ queryKey: ['marketing-brand-kits'] });
  };

  const del = async (id: string) => {
    if (!confirm('Delete this brand kit?')) return;
    await (supabase as any).from('marketing_brand_kits').delete().eq('id', id);
    qc.invalidateQueries({ queryKey: ['marketing-brand-kits'] });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Brand Kits</h2>
          <p className="text-sm text-muted-foreground">Logos, colors & guidelines applied automatically when generating creatives.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-1.5" />New Brand Kit</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Brand Kit</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Brand Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label>Logo URL</Label><Input value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} placeholder="https://..." /></div>
              <div className="grid grid-cols-3 gap-2">
                <div><Label className="text-xs">Primary</Label><Input type="color" value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} /></div>
                <div><Label className="text-xs">Secondary</Label><Input type="color" value={form.secondary_color} onChange={(e) => setForm({ ...form, secondary_color: e.target.value })} /></div>
                <div><Label className="text-xs">Accent</Label><Input type="color" value={form.accent_color} onChange={(e) => setForm({ ...form, accent_color: e.target.value })} /></div>
              </div>
              <div><Label>Website</Label><Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></div>
              <div><Label>Brand Guidelines</Label><Textarea rows={3} value={form.guidelines} onChange={(e) => setForm({ ...form, guidelines: e.target.value })} placeholder="Tone, fonts, do's and don'ts…" /></div>
              <Button onClick={save} className="w-full">Save Brand Kit</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {kits.length === 0 ? (
        <Card className="py-16 flex flex-col items-center text-muted-foreground">
          <Palette className="h-10 w-10 mb-3" />
          <p className="text-sm">No brand kits yet.</p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {kits.map((k) => (
            <Card key={k.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  {k.logo_url ? <img src={k.logo_url} alt={k.name} className="h-10 w-10 rounded object-contain bg-muted/40" /> : <div className="h-10 w-10 rounded bg-muted/40 flex items-center justify-center"><Palette className="h-4 w-4" /></div>}
                  <div>
                    <div className="font-medium text-sm">{k.name}</div>
                    {k.is_default && <Badge variant="secondary" className="text-[10px] mt-0.5">Default</Badge>}
                  </div>
                </div>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => del(k.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
              <div className="flex gap-1.5">
                {[k.primary_color, k.secondary_color, k.accent_color].filter(Boolean).map((c, i) => (
                  <div key={i} className="h-7 flex-1 rounded" style={{ background: c as string }} />
                ))}
              </div>
              {k.website && <div className="text-xs text-muted-foreground truncate">{k.website}</div>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudioBrandKits;
