import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, PenLine, Eye, Layout, Palette, Type } from 'lucide-react';
import { useEmailSignatures, generateSignatureHtml, type EmailSignature } from '@/hooks/useEmailBranding';
import { useEmailVariables } from '@/hooks/useEmailVariables';

const FONT_OPTIONS = [
  'Inter', 'Arial', 'Helvetica', 'Georgia', 'Verdana', 'Trebuchet MS', 'Tahoma',
];

const LAYOUT_OPTIONS: { value: EmailSignature['layout_style']; label: string; desc: string }[] = [
  { value: 'modern', label: 'Modern', desc: 'Logo + styled card with icons' },
  { value: 'classic', label: 'Classic', desc: 'Traditional text-based' },
  { value: 'compact', label: 'Compact', desc: 'Single-line minimal' },
];

const EmailSignatureDesigner: React.FC = () => {
  const { signatures, defaultSignature, isLoading, upsertSignature } = useEmailSignatures();
  const { variables } = useEmailVariables();

  const [form, setForm] = useState({
    id: '',
    signature_name: 'Default',
    display_name: '',
    designation: '',
    phone: '',
    email: '',
    website: '',
    logo_url: '',
    photo_url: '',
    brand_color: '#0A66C2',
    font_family: 'Inter',
    layout_style: 'modern' as EmailSignature['layout_style'],
  });

  const initialized = useRef(false);

  // Pre-fill from existing signature or user profile — only once
  useEffect(() => {
    if (initialized.current) return;
    if (defaultSignature) {
      initialized.current = true;
      setForm({
        id: defaultSignature.id,
        signature_name: defaultSignature.signature_name,
        display_name: defaultSignature.display_name || '',
        designation: defaultSignature.designation || '',
        phone: defaultSignature.phone || '',
        email: defaultSignature.email || '',
        website: defaultSignature.website || '',
        logo_url: defaultSignature.logo_url || '',
        photo_url: defaultSignature.photo_url || '',
        brand_color: defaultSignature.brand_color || '#0A66C2',
        font_family: defaultSignature.font_family || 'Inter',
        layout_style: defaultSignature.layout_style || 'modern',
      });
    } else if (variables.user_name) {
      initialized.current = true;
      setForm(prev => ({
        ...prev,
        display_name: prev.display_name || variables.user_name,
        designation: prev.designation || variables.designation,
        phone: prev.phone || variables.phone,
        email: prev.email || variables.user_email,
        website: prev.website || variables.website,
      }));
    }
  }, [defaultSignature, variables]);

  const update = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  const previewHtml = useMemo(() => generateSignatureHtml(form), [form]);

  const handleSave = () => {
    const payload = form.id ? { ...form } : { ...form, id: undefined };
    upsertSignature.mutate(payload as any);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <PenLine className="w-4 h-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base">Email Signature Designer</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Customize your professional email signature</p>
            </div>
          </div>
          {defaultSignature && (
            <Badge variant="secondary" className="text-[10px]">
              {form.layout_style} layout
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* ── Editor Panel ── */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <PenLine className="w-3.5 h-3.5" />
              Signature Editor
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Name</Label>
                <Input value={form.display_name} onChange={e => update('display_name', e.target.value)} className="h-8 text-xs" placeholder="Your name" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Designation</Label>
                <Input value={form.designation} onChange={e => update('designation', e.target.value)} className="h-8 text-xs" placeholder="Sales Manager" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Phone</Label>
                <Input value={form.phone} onChange={e => update('phone', e.target.value)} className="h-8 text-xs" placeholder="+91 XXXXXXXXXX" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Email</Label>
                <Input value={form.email} onChange={e => update('email', e.target.value)} className="h-8 text-xs" placeholder="you@company.com" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Website</Label>
              <Input value={form.website} onChange={e => update('website', e.target.value)} className="h-8 text-xs" placeholder="www.company.com" />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Logo URL</Label>
              <Input value={form.logo_url} onChange={e => update('logo_url', e.target.value)} className="h-8 text-xs" placeholder="https://..." />
            </div>

            <Separator />

            {/* Styling Options */}
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Palette className="w-3.5 h-3.5" />
              Styling
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1"><Palette className="w-3 h-3" /> Color</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.brand_color}
                    onChange={e => update('brand_color', e.target.value)}
                    className="w-8 h-8 rounded border cursor-pointer"
                  />
                  <Input value={form.brand_color} onChange={e => update('brand_color', e.target.value)} className="h-8 text-xs flex-1" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1"><Type className="w-3 h-3" /> Font</Label>
                <Select value={form.font_family} onValueChange={v => update('font_family', v)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FONT_OPTIONS.map(f => (
                      <SelectItem key={f} value={f} className="text-xs">{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1"><Layout className="w-3 h-3" /> Layout</Label>
                <Select value={form.layout_style} onValueChange={v => update('layout_style', v)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LAYOUT_OPTIONS.map(l => (
                      <SelectItem key={l.value} value={l.value} className="text-xs">
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button onClick={handleSave} disabled={upsertSignature.isPending} className="w-full gap-2 mt-2">
              {upsertSignature.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Signature
            </Button>
          </div>

          {/* ── Live Preview Panel ── */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Eye className="w-3.5 h-3.5" />
              Live Preview
            </div>

            <div className="border rounded-lg bg-card p-5 min-h-[200px]">
              <div className="text-xs text-muted-foreground mb-3">Hi John,</div>
              <div className="text-xs text-muted-foreground mb-4">
                Thank you for your interest. I'd love to schedule a call to discuss how we can help your business.
              </div>
              <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </div>

            {/* Layout Examples */}
            <div className="space-y-2">
              <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Layout Options</div>
              <div className="grid grid-cols-3 gap-2">
                {LAYOUT_OPTIONS.map(l => (
                  <button
                    key={l.value}
                    type="button"
                    onClick={() => update('layout_style', l.value)}
                    className={`p-2.5 rounded-lg border text-left transition-all ${
                      form.layout_style === l.value
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                        : 'border-border hover:border-primary/40'
                    }`}
                  >
                    <div className="text-[11px] font-medium">{l.label}</div>
                    <div className="text-[9px] text-muted-foreground mt-0.5">{l.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EmailSignatureDesigner;
