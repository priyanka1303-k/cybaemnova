import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { LandingPage, LP_TEMPLATES, DEFAULT_FORM_FIELDS, useLandingPages } from '@/hooks/useLandingPages';
import LandingPageRenderer from './LandingPageRenderer';
import { Plus, X } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  page: LandingPage | null;
}

const empty: Partial<LandingPage> = {
  name: '',
  slug: '',
  status: 'draft',
  template: 'hero-form',
  headline: '',
  subheadline: '',
  hero_image_url: '',
  cta_label: 'Get Started',
  cta_url: '',
  form_fields: DEFAULT_FORM_FIELDS,
  theme: { primary: '#2563eb', background: '#ffffff', text: '#0f172a' },
  meta_title: '',
  meta_description: '',
  og_image_url: '',
  tracking_pixels: {},
};

const LandingPageEditor: React.FC<Props> = ({ open, onOpenChange, page }) => {
  const { upsert } = useLandingPages();
  const [form, setForm] = useState<Partial<LandingPage>>(empty);

  useEffect(() => {
    setForm(page ? { ...page } : { ...empty });
  }, [page, open]);

  const patch = (p: Partial<LandingPage>) => setForm((f) => ({ ...f, ...p }));
  const patchTheme = (p: any) => setForm((f) => ({ ...f, theme: { ...(f.theme || {}), ...p } }));
  const patchPixels = (p: any) => setForm((f) => ({ ...f, tracking_pixels: { ...(f.tracking_pixels || {}), ...p } }));

  const addField = () =>
    patch({ form_fields: [...(form.form_fields || []), { name: `field_${Date.now()}`, label: 'New Field', type: 'text' }] });

  const updField = (i: number, k: string, v: any) => {
    const arr = [...(form.form_fields || [])];
    arr[i] = { ...arr[i], [k]: v };
    patch({ form_fields: arr });
  };

  const rmField = (i: number) => {
    const arr = [...(form.form_fields || [])];
    arr.splice(i, 1);
    patch({ form_fields: arr });
  };

  const save = async (publish?: boolean) => {
    await upsert.mutateAsync({ ...form, status: publish ? 'published' : form.status || 'draft' });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[92vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>{page ? 'Edit Landing Page' : 'New Landing Page'}</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="content" className="flex-1 overflow-hidden flex flex-col">
          <TabsList>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="form">Form</TabsTrigger>
            <TabsTrigger value="design">Design</TabsTrigger>
            <TabsTrigger value="seo">SEO & Tracking</TabsTrigger>
            <TabsTrigger value="preview">Preview</TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto pr-2 pt-3">
            <TabsContent value="content" className="space-y-3 mt-0">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Name (internal)</Label>
                  <Input value={form.name || ''} onChange={(e) => patch({ name: e.target.value })} />
                </div>
                <div>
                  <Label>Slug (URL)</Label>
                  <Input value={form.slug || ''} onChange={(e) => patch({ slug: e.target.value })} placeholder="auto-generated" />
                </div>
              </div>
              <div>
                <Label>Template</Label>
                <Select value={form.template} onValueChange={(v) => patch({ template: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LP_TEMPLATES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Headline</Label>
                <Input value={form.headline || ''} onChange={(e) => patch({ headline: e.target.value })} />
              </div>
              <div>
                <Label>Subheadline</Label>
                <Textarea value={form.subheadline || ''} onChange={(e) => patch({ subheadline: e.target.value })} rows={2} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>CTA Label</Label>
                  <Input value={form.cta_label || ''} onChange={(e) => patch({ cta_label: e.target.value })} />
                </div>
                <div>
                  <Label>Hero Image URL</Label>
                  <Input value={form.hero_image_url || ''} onChange={(e) => patch({ hero_image_url: e.target.value })} />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="form" className="space-y-2 mt-0">
              <div className="flex justify-between items-center">
                <p className="text-sm text-muted-foreground">Configure fields that capture leads.</p>
                <Button size="sm" variant="outline" onClick={addField}><Plus className="h-3 w-3 mr-1" />Add Field</Button>
              </div>
              {(form.form_fields || []).map((f: any, i: number) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-end p-2 rounded-lg border">
                  <div className="col-span-3">
                    <Label className="text-xs">Name</Label>
                    <Input value={f.name} onChange={(e) => updField(i, 'name', e.target.value)} className="h-8" />
                  </div>
                  <div className="col-span-4">
                    <Label className="text-xs">Label</Label>
                    <Input value={f.label} onChange={(e) => updField(i, 'label', e.target.value)} className="h-8" />
                  </div>
                  <div className="col-span-3">
                    <Label className="text-xs">Type</Label>
                    <Select value={f.type} onValueChange={(v) => updField(i, 'type', v)}>
                      <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="text">Text</SelectItem>
                        <SelectItem value="email">Email</SelectItem>
                        <SelectItem value="tel">Phone</SelectItem>
                        <SelectItem value="number">Number</SelectItem>
                        <SelectItem value="textarea">Textarea</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-1 flex items-center gap-1">
                    <input type="checkbox" checked={!!f.required} onChange={(e) => updField(i, 'required', e.target.checked)} />
                    <span className="text-xs">Req</span>
                  </div>
                  <div className="col-span-1">
                    <Button size="icon" variant="ghost" onClick={() => rmField(i)}><X className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="design" className="space-y-3 mt-0">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Primary Color</Label>
                  <Input type="color" value={form.theme?.primary || '#2563eb'} onChange={(e) => patchTheme({ primary: e.target.value })} />
                </div>
                <div>
                  <Label>Background</Label>
                  <Input type="color" value={form.theme?.background || '#ffffff'} onChange={(e) => patchTheme({ background: e.target.value })} />
                </div>
                <div>
                  <Label>Text Color</Label>
                  <Input type="color" value={form.theme?.text || '#0f172a'} onChange={(e) => patchTheme({ text: e.target.value })} />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="seo" className="space-y-3 mt-0">
              <div>
                <Label>Meta Title</Label>
                <Input value={form.meta_title || ''} onChange={(e) => patch({ meta_title: e.target.value })} />
              </div>
              <div>
                <Label>Meta Description</Label>
                <Textarea value={form.meta_description || ''} onChange={(e) => patch({ meta_description: e.target.value })} rows={2} />
              </div>
              <div>
                <Label>OG Image URL</Label>
                <Input value={form.og_image_url || ''} onChange={(e) => patch({ og_image_url: e.target.value })} />
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2 border-t">
                <div>
                  <Label>Google Analytics ID</Label>
                  <Input placeholder="G-XXXXXXX" value={form.tracking_pixels?.ga || ''} onChange={(e) => patchPixels({ ga: e.target.value })} />
                </div>
                <div>
                  <Label>Meta Pixel ID</Label>
                  <Input value={form.tracking_pixels?.meta || ''} onChange={(e) => patchPixels({ meta: e.target.value })} />
                </div>
                <div>
                  <Label>LinkedIn Insight ID</Label>
                  <Input value={form.tracking_pixels?.linkedin || ''} onChange={(e) => patchPixels({ linkedin: e.target.value })} />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="preview" className="mt-0">
              <div className="border rounded-lg overflow-hidden">
                <LandingPageRenderer page={form} preview />
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <DialogFooter className="border-t pt-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="secondary" onClick={() => save(false)} disabled={upsert.isPending || !form.name}>Save Draft</Button>
          <Button onClick={() => save(true)} disabled={upsert.isPending || !form.name}>Save & Publish</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default LandingPageEditor;
