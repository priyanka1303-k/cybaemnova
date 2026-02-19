import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, Receipt, Lock } from 'lucide-react';
import { OrgProfile } from '@/hooks/useOrganizationProfile';

interface Props {
  profile: Partial<OrgProfile>;
  settings: { default_tax_percent?: number | null; invoice_prefix?: string | null; quotation_prefix?: string | null };
  onProfileChange: (data: Partial<OrgProfile>) => void;
  onSettingsChange: (data: Record<string, unknown>) => void;
  onSaveProfile: () => void;
  onSaveSettings: () => void;
  isSaving: boolean;
  isAdmin: boolean;
}

export const OrgTaxSection: React.FC<Props> = ({
  profile, settings, onProfileChange, onSettingsChange,
  onSaveProfile, onSaveSettings, isSaving, isAdmin,
}) => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-primary" />
            Tax & Registration
            {!isAdmin && <Badge variant="secondary" className="ml-auto"><Lock className="h-3 w-3 mr-1" />Admin Only</Badge>}
          </CardTitle>
          <CardDescription>GST, TAN, PAN and other statutory identifiers</CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>GST Number</Label>
            <Input value={profile.gst_number || ''} disabled={!isAdmin}
              onChange={e => onProfileChange({ gst_number: e.target.value })}
              placeholder="22AAAAA0000A1Z5" className={!isAdmin ? 'blur-sm pointer-events-none' : ''} />
          </div>
          <div className="space-y-2">
            <Label>Tax ID / PAN</Label>
            <Input value={profile.tax_id || ''} disabled={!isAdmin}
              onChange={e => onProfileChange({ tax_id: e.target.value })}
              placeholder="AAAAA0000A" className={!isAdmin ? 'blur-sm pointer-events-none' : ''} />
          </div>
          {!isAdmin && (
            <div className="md:col-span-2">
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Tax information is only visible to Tenant Admins for security compliance.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Billing Defaults</CardTitle>
          <CardDescription>Default tax rate and document numbering prefixes</CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Default Tax % (GST)</Label>
            <Input type="number" min={0} max={100} step={0.5}
              value={settings.default_tax_percent ?? 18} disabled={!isAdmin}
              onChange={e => onSettingsChange({ default_tax_percent: parseFloat(e.target.value) })}
              placeholder="18" />
          </div>
          <div className="space-y-2">
            <Label>Invoice Prefix</Label>
            <Input value={settings.invoice_prefix || 'INV'} disabled={!isAdmin}
              onChange={e => onSettingsChange({ invoice_prefix: e.target.value })}
              placeholder="INV" />
          </div>
          <div className="space-y-2">
            <Label>Quotation Prefix</Label>
            <Input value={settings.quotation_prefix || 'QT'} disabled={!isAdmin}
              onChange={e => onSettingsChange({ quotation_prefix: e.target.value })}
              placeholder="QT" />
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <div className="flex justify-end gap-3">
          <Button onClick={onSaveProfile} disabled={isSaving} variant="outline">
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Tax Info
          </Button>
          <Button onClick={onSaveSettings} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Billing Defaults
          </Button>
        </div>
      )}
    </div>
  );
};
