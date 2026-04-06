import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, Building2, Eye, Palette } from 'lucide-react';
import {
  useEmailBranding,
  generateBrandingHeaderHtml,
  generateBrandingFooterHtml,
  generateSignatureHtml,
  type EmailBranding,
} from '@/hooks/useEmailBranding';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';

const FONT_OPTIONS = [
  'Inter', 'Arial', 'Helvetica', 'Georgia', 'Verdana', 'Trebuchet MS', 'Tahoma',
];

const HEADER_STYLES = [
  { value: 'logo_name', label: 'Logo + Company Name' },
  { value: 'logo_only', label: 'Logo Only' },
  { value: 'name_only', label: 'Company Name Only' },
];

const FOOTER_STYLES = [
  { value: 'signature_address', label: 'Signature + Address' },
  { value: 'signature_only', label: 'Signature Only' },
  { value: 'address_only', label: 'Address Only' },
  { value: 'minimal', label: 'Minimal' },
];

const EmailBrandingSettings: React.FC = () => {
  const { branding, isLoading, upsertBranding } = useEmailBranding();
  const { companyInfo } = useOrganizationSettings();

  const [form, setForm] = useState({
    company_name: '',
    logo_url: '',
    primary_color: '#0A66C2',
    secondary_color: '#F5F5F5',
    font_family: 'Inter',
    header_style: 'logo_name' as EmailBranding['header_style'],
    footer_style: 'signature_address' as EmailBranding['footer_style'],
    email_width: 600,
    footer_text: '',
  });

  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    if (branding) {
      initialized.current = true;
      setForm({
        company_name: branding.company_name || '',
        logo_url: branding.logo_url || '',
        primary_color: branding.primary_color || '#0A66C2',
        secondary_color: branding.secondary_color || '#F5F5F5',
        font_family: branding.font_family || 'Inter',
        header_style: branding.header_style || 'logo_name',
        footer_style: branding.footer_style || 'signature_address',
        email_width: branding.email_width || 600,
        footer_text: branding.footer_text || '',
      });
    } else if (companyInfo) {
      initialized.current = true;
      setForm(prev => ({
        ...prev,
        company_name: prev.company_name || companyInfo.name,
        logo_url: prev.logo_url || companyInfo.logo_url || '',
        primary_color: prev.primary_color || companyInfo.brand_color || '#0A66C2',
      }));
    }
  }, [branding, companyInfo]);

  const update = (key: string, value: string | number) => setForm(prev => ({ ...prev, [key]: value }));

  const headerHtml = useMemo(() => generateBrandingHeaderHtml(form), [form]);
  const footerHtml = useMemo(() => generateBrandingFooterHtml(form), [form]);
  const sampleSignature = useMemo(() => generateSignatureHtml({
    display_name: 'Rohan Bhosale',
    designation: 'Sales Manager',
    phone: '+91 9876543210',
    email: 'rohan@company.com',
    website: form.company_name ? `www.${form.company_name.toLowerCase().replace(/\s+/g, '')}.com` : 'www.company.com',
    brand_color: form.primary_color,
    font_family: form.font_family,
    layout_style: 'modern',
  }), [form]);

  const handleSave = () => {
    upsertBranding.mutate(form);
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
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <Building2 className="w-4 h-4 text-primary" />
          </div>
          <div>
            <CardTitle className="text-base">Email Branding</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Company-level email branding applied to all outgoing emails</p>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* ── Settings Panel ── */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Palette className="w-3.5 h-3.5" />
              Branding Settings
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Company Name</Label>
              <Input value={form.company_name} onChange={e => update('company_name', e.target.value)} className="h-8 text-xs" placeholder="Company Name" />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Logo URL</Label>
              <Input value={form.logo_url} onChange={e => update('logo_url', e.target.value)} className="h-8 text-xs" placeholder="https://..." />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Primary Color</Label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.primary_color} onChange={e => update('primary_color', e.target.value)} className="w-8 h-8 rounded border cursor-pointer" />
                  <Input value={form.primary_color} onChange={e => update('primary_color', e.target.value)} className="h-8 text-xs flex-1" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Secondary Color</Label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.secondary_color} onChange={e => update('secondary_color', e.target.value)} className="w-8 h-8 rounded border cursor-pointer" />
                  <Input value={form.secondary_color} onChange={e => update('secondary_color', e.target.value)} className="h-8 text-xs flex-1" />
                </div>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Font Family</Label>
                <Select value={form.font_family} onValueChange={v => update('font_family', v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FONT_OPTIONS.map(f => <SelectItem key={f} value={f} className="text-xs">{f}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Email Width (px)</Label>
                <Input type="number" value={form.email_width} onChange={e => update('email_width', parseInt(e.target.value) || 600)} className="h-8 text-xs" min={400} max={800} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Header Style</Label>
                <Select value={form.header_style} onValueChange={v => update('header_style', v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {HEADER_STYLES.map(s => <SelectItem key={s.value} value={s.value} className="text-xs">{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Footer Style</Label>
                <Select value={form.footer_style} onValueChange={v => update('footer_style', v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FOOTER_STYLES.map(s => <SelectItem key={s.value} value={s.value} className="text-xs">{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Footer Text (optional)</Label>
              <Textarea value={form.footer_text} onChange={e => update('footer_text', e.target.value)} rows={2} className="text-xs" placeholder="Company address, tagline, etc." />
            </div>

            <Button onClick={handleSave} disabled={upsertBranding.isPending} className="w-full gap-2 mt-2">
              {upsertBranding.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Branding
            </Button>
          </div>

          {/* ── Preview Panel ── */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Eye className="w-3.5 h-3.5" />
              Email Preview
            </div>

            <div className="border rounded-lg bg-background overflow-hidden" style={{ maxWidth: form.email_width }}>
              {/* Header */}
              <div dangerouslySetInnerHTML={{ __html: headerHtml }} />

              {/* Body */}
              <div style={{ padding: '24px', fontFamily: `${form.font_family}, Arial, sans-serif`, fontSize: '13px', color: '#333' }}>
                <p style={{ marginBottom: 8 }}>Hi Amit,</p>
                <p style={{ marginBottom: 8, color: '#555' }}>
                  Thank you for your interest in our services. I'd like to schedule a quick call to discuss your requirements and share how we can help your business grow.
                </p>
                <p style={{ marginBottom: 8, color: '#555' }}>
                  Please let me know a convenient time for the meeting.
                </p>

                {/* Signature */}
                <div dangerouslySetInnerHTML={{ __html: sampleSignature }} />
              </div>

              {/* Footer */}
              <div dangerouslySetInnerHTML={{ __html: footerHtml }} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EmailBrandingSettings;
