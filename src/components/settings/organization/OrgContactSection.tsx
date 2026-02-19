import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, MapPin } from 'lucide-react';
import { OrgProfile } from '@/hooks/useOrganizationProfile';

interface Props {
  profile: Partial<OrgProfile>;
  onChange: (data: Partial<OrgProfile>) => void;
  onSave: () => void;
  isSaving: boolean;
  isAdmin: boolean;
}

export const OrgContactSection: React.FC<Props> = ({ profile, onChange, onSave, isSaving, isAdmin }) => {
  const set = (field: keyof OrgProfile) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ [field]: e.target.value });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            Contact & Address Details
          </CardTitle>
          <CardDescription>Primary contact information and registered business address</CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Primary Email</Label>
            <Input type="email" value={profile.primary_email || ''} disabled={!isAdmin}
              onChange={set('primary_email')} placeholder="hello@company.com" />
          </div>
          <div className="space-y-2">
            <Label>Primary Phone</Label>
            <Input value={profile.primary_phone || ''} disabled={!isAdmin}
              onChange={set('primary_phone')} placeholder="+91 98765 43210" />
          </div>
          <div className="md:col-span-2 space-y-2">
            <Label>Address Line 1</Label>
            <Input value={profile.address_line1 || ''} disabled={!isAdmin}
              onChange={set('address_line1')} placeholder="Building / Street" />
          </div>
          <div className="md:col-span-2 space-y-2">
            <Label>Address Line 2</Label>
            <Input value={profile.address_line2 || ''} disabled={!isAdmin}
              onChange={set('address_line2')} placeholder="Area / Locality" />
          </div>
          <div className="space-y-2">
            <Label>City</Label>
            <Input value={profile.city || ''} disabled={!isAdmin}
              onChange={set('city')} placeholder="Mumbai" />
          </div>
          <div className="space-y-2">
            <Label>State / Province</Label>
            <Input value={profile.state || ''} disabled={!isAdmin}
              onChange={set('state')} placeholder="Maharashtra" />
          </div>
          <div className="space-y-2">
            <Label>Country</Label>
            <Input value={profile.country || ''} disabled={!isAdmin}
              onChange={set('country')} placeholder="India" />
          </div>
          <div className="space-y-2">
            <Label>Postal Code</Label>
            <Input value={profile.postal_code || ''} disabled={!isAdmin}
              onChange={set('postal_code')} placeholder="400001" />
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <div className="flex justify-end">
          <Button onClick={onSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Contact Info
          </Button>
        </div>
      )}
    </div>
  );
};
