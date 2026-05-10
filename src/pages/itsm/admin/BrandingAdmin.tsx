import { useState } from 'react';
import { useClientBrands, useDeleteBrand, type ClientBrand } from '@/hooks/useBranding';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Pencil, Trash2, Globe, Palette } from 'lucide-react';
import { BrandEditorDialog } from '@/components/branding/BrandEditorDialog';
import { ItsmPageShell } from '@/components/itsm/ItsmPageShell';

export default function BrandingAdmin() {
  const { data: brands = [], isLoading } = useClientBrands();
  const del = useDeleteBrand();
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<ClientBrand | null>(null);
  const [open, setOpen] = useState(false);

  const filtered = brands.filter(b => b.name.toLowerCase().includes(q.toLowerCase()) || b.slug.includes(q.toLowerCase()));

  return (
    <ItsmPageShell title="White-Label Branding" description="Manage per-client branding, domains, themes, and email templates">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search brands..." value={q} onChange={e => setQ(e.target.value)} className="pl-9" />
        </div>
        <Button onClick={() => { setEditing(null); setOpen(true); }}>
          <Plus className="h-4 w-4 mr-1" /> New Brand
        </Button>
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center">
          <Palette className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
          <h3 className="font-semibold mb-1">No brands yet</h3>
          <p className="text-sm text-muted-foreground mb-4">Create your first client brand to get started</p>
          <Button onClick={() => { setEditing(null); setOpen(true); }}>
            <Plus className="h-4 w-4 mr-1" /> Create Brand
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(b => (
            <Card key={b.id} className="p-4 flex flex-col gap-3 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold shrink-0"
                  style={{ background: `linear-gradient(135deg, ${b.primary_color}, ${b.secondary_color})` }}
                >
                  {b.logo_url ? <img src={b.logo_url} alt="" className="w-full h-full object-contain rounded-lg" /> : b.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold truncate">{b.name}</h4>
                    {b.is_default && <Badge variant="secondary" className="text-xs">Default</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">/{b.slug}</p>
                </div>
                <Badge variant={b.is_active ? 'default' : 'outline'} className="text-xs">
                  {b.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </div>

              <div className="flex gap-1">
                {[b.primary_color, b.secondary_color, b.accent_color].map((c, i) => (
                  <div key={i} className="h-6 flex-1 rounded" style={{ background: c }} title={c} />
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Globe className="h-3 w-3" />
                <span className="truncate">{b.support_email || 'No support contact'}</span>
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => { setEditing(b); setOpen(true); }}>
                  <Pencil className="h-3 w-3 mr-1" /> Edit
                </Button>
                <Button size="sm" variant="ghost" onClick={() => { if (confirm(`Delete brand "${b.name}"?`)) del.mutate(b.id); }}>
                  <Trash2 className="h-3 w-3 text-destructive" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <BrandEditorDialog open={open} onOpenChange={setOpen} brand={editing} />
    </ItsmPageShell>
  );
}
