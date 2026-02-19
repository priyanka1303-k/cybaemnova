import React, { useRef, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save, Upload, X, Image as ImageIcon, Building2 } from 'lucide-react';
import { OrgProfile } from '@/hooks/useOrganizationProfile';

const INDUSTRIES = [
  'Technology', 'Finance & Banking', 'Healthcare', 'Manufacturing',
  'Retail & E-Commerce', 'Education', 'Real Estate', 'Logistics',
  'Media & Entertainment', 'Professional Services', 'Other',
];

const COMPANY_SIZES = [
  '1-10', '11-50', '51-200', '201-500', '501-1000', '1000+',
];

const TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'India (IST, UTC+5:30)' },
  { value: 'America/New_York', label: 'New York (EST, UTC-5)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (PST, UTC-8)' },
  { value: 'Europe/London', label: 'London (GMT, UTC+0)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST, UTC+4)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT, UTC+8)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST, UTC+10)' },
];

const CURRENCIES = [
  { value: 'INR', label: '₹ Indian Rupee' },
  { value: 'USD', label: '$ US Dollar' },
  { value: 'EUR', label: '€ Euro' },
  { value: 'GBP', label: '£ British Pound' },
  { value: 'AED', label: 'د.إ UAE Dirham' },
  { value: 'SGD', label: 'S$ Singapore Dollar' },
];

const FISCAL_MONTHS = [
  { value: 1, label: 'January' }, { value: 2, label: 'February' },
  { value: 3, label: 'March' }, { value: 4, label: 'April' },
  { value: 5, label: 'May' }, { value: 6, label: 'June' },
  { value: 7, label: 'July' }, { value: 8, label: 'August' },
  { value: 9, label: 'September' }, { value: 10, label: 'October' },
  { value: 11, label: 'November' }, { value: 12, label: 'December' },
];

interface Props {
  profile: Partial<OrgProfile>;
  onChange: (data: Partial<OrgProfile>) => void;
  onSave: () => void;
  isSaving: boolean;
  onLogoUpload: (file: File) => Promise<string | null>;
  isAdmin: boolean;
}

export const OrgCompanyInfoSection: React.FC<Props> = ({
  profile, onChange, onSave, isSaving, onLogoUpload, isAdmin,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    if (file.size > 2 * 1024 * 1024) return;
    setUploading(true);
    const url = await onLogoUpload(file);
    if (url) onChange({ logo_url: url });
    setUploading(false);
  };

  const set = (field: keyof OrgProfile) => (val: string | number) =>
    onChange({ [field]: val });

  return (
    <div className="space-y-6">
      {/* Company Identity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            Company Identity
          </CardTitle>
          <CardDescription>Core company details used across the CRM, documents, and client portal</CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-6">
          {/* Logo */}
          <div className="space-y-3">
            <Label>Company Logo</Label>
            <div className="border-2 border-dashed rounded-xl p-6 text-center bg-muted/30">
              {profile.logo_url ? (
                <div className="relative inline-block">
                  <img src={profile.logo_url} alt="Logo" className="max-h-28 max-w-full object-contain mx-auto rounded" />
                  {isAdmin && (
                    <Button size="icon" variant="destructive" className="absolute -top-2 -right-2 h-6 w-6"
                      onClick={() => onChange({ logo_url: null })}>
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <ImageIcon className="w-10 h-10 mx-auto text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">PNG, JPG, SVG · Max 2MB</p>
                </div>
              )}
              {isAdmin && (
                <>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  <Button type="button" variant="outline" size="sm" className="mt-3"
                    onClick={() => fileRef.current?.click()} disabled={uploading}>
                    {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
                    {profile.logo_url ? 'Replace Logo' : 'Upload Logo'}
                  </Button>
                </>
              )}
            </div>
            <p className="text-xs text-muted-foreground">Appears on quotations, invoices, proposals & portal</p>
          </div>

          {/* Basic Info */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="company_name">Company Name *</Label>
              <Input id="company_name" value={profile.company_name || ''} disabled={!isAdmin}
                onChange={e => set('company_name')(e.target.value)} placeholder="Acme Technologies Pvt Ltd" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="legal_name">Legal / Registered Name</Label>
              <Input id="legal_name" value={profile.legal_name || ''} disabled={!isAdmin}
                onChange={e => set('legal_name')(e.target.value)} placeholder="Acme Technologies Private Limited" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="website">Website</Label>
              <Input id="website" value={profile.website || ''} disabled={!isAdmin}
                onChange={e => set('website')(e.target.value)} placeholder="https://acme.com" />
            </div>
          </div>

          {/* Industry & Size */}
          <div className="space-y-2">
            <Label>Industry</Label>
            <Select value={profile.industry || ''} onValueChange={v => set('industry')(v)} disabled={!isAdmin}>
              <SelectTrigger><SelectValue placeholder="Select industry" /></SelectTrigger>
              <SelectContent>
                {INDUSTRIES.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Company Size</Label>
            <Select value={profile.company_size || ''} onValueChange={v => set('company_size')(v)} disabled={!isAdmin}>
              <SelectTrigger><SelectValue placeholder="Select size" /></SelectTrigger>
              <SelectContent>
                {COMPANY_SIZES.map(s => <SelectItem key={s} value={s}>{s} employees</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Regional */}
          <div className="space-y-2">
            <Label>Timezone</Label>
            <Select value={profile.time_zone || 'Asia/Kolkata'} onValueChange={v => set('time_zone')(v)} disabled={!isAdmin}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {TIMEZONES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Base Currency</Label>
            <Select value={profile.currency || 'INR'} onValueChange={v => set('currency')(v)} disabled={!isAdmin}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CURRENCIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Fiscal Year Starts</Label>
            <Select value={String(profile.fiscal_year_start_month || 4)} onValueChange={v => set('fiscal_year_start_month')(Number(v))} disabled={!isAdmin}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {FISCAL_MONTHS.map(m => <SelectItem key={m.value} value={String(m.value)}>{m.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <div className="flex justify-end">
          <Button onClick={onSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Company Info
          </Button>
        </div>
      )}
    </div>
  );
};
