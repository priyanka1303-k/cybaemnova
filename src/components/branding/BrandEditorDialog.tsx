import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { type ClientBrand, useUpsertBrand, uploadBrandAsset } from '@/hooks/useBranding';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { Sparkles, Upload, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { BrandDomainsTab } from './BrandDomainsTab';
import { BrandEmailsTab } from './BrandEmailsTab';
import { BrandPreview } from './BrandPreview';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  brand: ClientBrand | null;
}

const empty: Partial<ClientBrand> = {
  name: '', slug: '',
  primary_color: '#4F46E5', secondary_color: '#7C3AED', accent_color: '#0EA5E9',
  font_family: 'Plus Jakarta Sans', theme_mode: 'light', button_radius: '0.5rem',
  sidebar_style: 'default', is_active: true, is_default: false,
  social_links: {} as any,
};

export function BrandEditorDialog({ open, onOpenChange, brand }: Props) {
  const { tenantId } = useTenantFilter();
  const [form, setForm] = useState<Partial<ClientBrand>>(empty);
  const [aiLoading, setAiLoading] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const upsert = useUpsertBrand();

  useEffect(() => {
    setForm(brand ?? empty);
  }, [brand, open]);

  const set = (k: keyof ClientBrand, v: any) => setForm(p => ({ ...p, [k]: v }));

  const handleAIPalette = async () => {
    if (!form.name) return toast.error('Enter a brand name first');
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-faq', {
        body: {
          prompt: `Generate a modern enterprise color palette as JSON for the brand "${form.name}". Return ONLY: {"primary":"#hex","secondary":"#hex","accent":"#hex"}. Use professional, accessible colors.`,
        },
      });
      if (error) throw error;
      const text = data?.answer || data?.text || JSON.stringify(data);
      const m = text.match(/\{[\s\S]*?\}/);
      if (m) {
        const palette = JSON.parse(m[0]);
        if (palette.primary) set('primary_color', palette.primary);
        if (palette.secondary) set('secondary_color', palette.secondary);
        if (palette.accent) set('accent_color', palette.accent);
        toast.success('AI palette applied');
      } else {
        toast.error('Could not parse palette');
      }
    } catch (e: any) {
      toast.error(e.message || 'AI palette failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleUpload = async (kind: 'logo' | 'favicon' | 'login_bg', file: File) => {
    if (!brand?.id || !tenantId) return toast.error('Save brand first to upload assets');
    setUploading(kind);
    try {
      const url = await uploadBrandAsset(file, brand.id, tenantId, kind);
      const fieldMap: Record<string, keyof ClientBrand> = {
        logo: 'logo_url', favicon: 'favicon_url', login_bg: 'login_bg_url',
      };
      set(fieldMap[kind], url);
      await upsert.mutateAsync({ ...form, [fieldMap[kind]]: url } as any);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setUploading(null);
    }
  };

  const handleSave = async () => {
    if (!form.name || !form.slug) return toast.error('Name and slug required');
    try {
      const saved = await upsert.mutateAsync(form as any);
      setForm(saved);
      if (!brand) onOpenChange(false);
    } catch {}
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{brand ? `Edit Brand: ${brand.name}` : 'Create Client Brand'}</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="identity" className="w-full">
          <TabsList className="grid grid-cols-6 w-full">
            <TabsTrigger value="identity">Identity</TabsTrigger>
            <TabsTrigger value="theme">Theme</TabsTrigger>
            <TabsTrigger value="login">Login Page</TabsTrigger>
            <TabsTrigger value="domains" disabled={!brand}>Domains</TabsTrigger>
            <TabsTrigger value="emails" disabled={!brand}>Emails</TabsTrigger>
            <TabsTrigger value="preview">Preview</TabsTrigger>
          </TabsList>

          <TabsContent value="identity" className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Brand Name *</Label><Input value={form.name || ''} onChange={e => set('name', e.target.value)} /></div>
              <div><Label>Slug *</Label><Input value={form.slug || ''} onChange={e => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} /></div>
              <div><Label>Support Email</Label><Input type="email" value={form.support_email || ''} onChange={e => set('support_email', e.target.value)} /></div>
              <div><Label>Support Phone</Label><Input value={form.support_phone || ''} onChange={e => set('support_phone', e.target.value)} /></div>
              <div className="col-span-2"><Label>Address</Label><Textarea rows={2} value={form.address || ''} onChange={e => set('address', e.target.value)} /></div>
              <div className="col-span-2"><Label>Footer Text</Label><Input value={form.footer_text || ''} onChange={e => set('footer_text', e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-2 border-t">
              <AssetUploader label="Logo" url={form.logo_url} loading={uploading === 'logo'} onUpload={f => handleUpload('logo', f)} />
              <AssetUploader label="Favicon" url={form.favicon_url} loading={uploading === 'favicon'} onUpload={f => handleUpload('favicon', f)} />
              <AssetUploader label="Login Background" url={form.login_bg_url} loading={uploading === 'login_bg'} onUpload={f => handleUpload('login_bg', f)} />
            </div>
            <div className="flex items-center gap-6 pt-2 border-t">
              <div className="flex items-center gap-2"><Switch checked={!!form.is_active} onCheckedChange={v => set('is_active', v)} /><Label>Active</Label></div>
              <div className="flex items-center gap-2"><Switch checked={!!form.is_default} onCheckedChange={v => set('is_default', v)} /><Label>Default for tenant</Label></div>
            </div>
          </TabsContent>

          <TabsContent value="theme" className="space-y-4 pt-4">
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={handleAIPalette} disabled={aiLoading}>
                {aiLoading ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Sparkles className="h-3 w-3 mr-1" />}
                AI Palette
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <ColorField label="Primary" value={form.primary_color!} onChange={v => set('primary_color', v)} />
              <ColorField label="Secondary" value={form.secondary_color!} onChange={v => set('secondary_color', v)} />
              <ColorField label="Accent" value={form.accent_color!} onChange={v => set('accent_color', v)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Font Family</Label>
                <Select value={form.font_family} onValueChange={v => set('font_family', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['Plus Jakarta Sans', 'Inter', 'Roboto', 'Poppins', 'Open Sans', 'Lato', 'Montserrat'].map(f => (
                      <SelectItem key={f} value={f}>{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Theme Mode</Label>
                <Select value={form.theme_mode} onValueChange={v => set('theme_mode', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="auto">Auto</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Button Radius</Label>
                <Select value={form.button_radius} onValueChange={v => set('button_radius', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Sharp</SelectItem>
                    <SelectItem value="0.25rem">Small</SelectItem>
                    <SelectItem value="0.5rem">Medium</SelectItem>
                    <SelectItem value="0.75rem">Large</SelectItem>
                    <SelectItem value="9999px">Pill</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Sidebar Style</Label>
                <Select value={form.sidebar_style} onValueChange={v => set('sidebar_style', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="gradient">Gradient</SelectItem>
                    <SelectItem value="minimal">Minimal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="login" className="space-y-4 pt-4">
            <div><Label>Welcome Text</Label><Textarea rows={3} value={form.welcome_text || ''} placeholder="Welcome to your support portal" onChange={e => set('welcome_text', e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Twitter URL</Label><Input value={(form.social_links as any)?.twitter || ''} onChange={e => set('social_links', { ...(form.social_links as any), twitter: e.target.value })} /></div>
              <div><Label>LinkedIn URL</Label><Input value={(form.social_links as any)?.linkedin || ''} onChange={e => set('social_links', { ...(form.social_links as any), linkedin: e.target.value })} /></div>
              <div><Label>Facebook URL</Label><Input value={(form.social_links as any)?.facebook || ''} onChange={e => set('social_links', { ...(form.social_links as any), facebook: e.target.value })} /></div>
              <div><Label>Website URL</Label><Input value={(form.social_links as any)?.website || ''} onChange={e => set('social_links', { ...(form.social_links as any), website: e.target.value })} /></div>
            </div>
          </TabsContent>

          <TabsContent value="domains" className="pt-4">
            {brand && <BrandDomainsTab brandId={brand.id} />}
          </TabsContent>

          <TabsContent value="emails" className="pt-4">
            {brand && <BrandEmailsTab brandId={brand.id} />}
          </TabsContent>

          <TabsContent value="preview" className="pt-4">
            <BrandPreview brand={form} />
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button onClick={handleSave} disabled={upsert.isPending}>
            {upsert.isPending && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
            Save Brand
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex gap-2">
        <input type="color" value={value} onChange={e => onChange(e.target.value)} className="h-10 w-14 rounded border cursor-pointer" />
        <Input value={value} onChange={e => onChange(e.target.value)} />
      </div>
    </div>
  );
}

function AssetUploader({ label, url, loading, onUpload }: { label: string; url?: string | null; loading: boolean; onUpload: (f: File) => void }) {
  return (
    <div>
      <Label>{label}</Label>
      <label className="mt-1 block border-2 border-dashed rounded-lg p-3 text-center cursor-pointer hover:bg-muted/50 transition-colors">
        {loading ? (
          <Loader2 className="h-6 w-6 mx-auto animate-spin text-muted-foreground" />
        ) : url ? (
          <img src={url} alt={label} className="h-16 mx-auto object-contain" />
        ) : (
          <><Upload className="h-6 w-6 mx-auto text-muted-foreground mb-1" /><p className="text-xs text-muted-foreground">Upload {label}</p></>
        )}
        <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && onUpload(e.target.files[0])} />
      </label>
    </div>
  );
}
