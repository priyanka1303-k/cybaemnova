import React, { useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, Scale, Lock, Upload, X, FileSignature, Stamp } from 'lucide-react';
import { OrgProfile } from '@/hooks/useOrganizationProfile';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Props {
  profile: Partial<OrgProfile>;
  onChange: (data: Partial<OrgProfile>) => void;
  onSave: () => void;
  isSaving: boolean;
  isAdmin: boolean;
  tenantId?: string;
}

export const OrgLegalSignatorySection: React.FC<Props> = ({
  profile, onChange, onSave, isSaving, isAdmin, tenantId,
}) => {
  const { toast } = useToast();
  const sigInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File, kind: 'signature' | 'stamp') => {
    if (!tenantId) {
      toast({ title: 'No tenant context', variant: 'destructive' });
      return;
    }
    const ext = file.name.split('.').pop() || 'png';
    const path = `${tenantId}/${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from('tenant-assets')
      .upload(path, file, { upsert: true, contentType: file.type });
    if (error) {
      toast({ title: 'Upload failed', description: error.message, variant: 'destructive' });
      return;
    }
    const { data } = supabase.storage.from('tenant-assets').getPublicUrl(path);
    if (kind === 'signature') onChange({ signature_image_url: data.publicUrl });
    else onChange({ company_stamp_url: data.publicUrl });
    toast({ title: `${kind === 'signature' ? 'Signature' : 'Stamp'} uploaded` });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-primary" />
            Legal Identity
            {!isAdmin && <Badge variant="secondary" className="ml-auto"><Lock className="h-3 w-3 mr-1" />Admin Only</Badge>}
          </CardTitle>
          <CardDescription>
            CIN, PAN and registered/corporate addresses used in agreements, invoices and proposals.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>CIN Number</Label>
            <Input value={profile.cin_number || ''} disabled={!isAdmin}
              onChange={e => onChange({ cin_number: e.target.value })}
              placeholder="U72200KA2019PTC123456" />
          </div>
          <div className="space-y-2">
            <Label>PAN Number</Label>
            <Input value={profile.pan_number || ''} disabled={!isAdmin}
              onChange={e => onChange({ pan_number: e.target.value })}
              placeholder="AAAAA0000A" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Registered Address</Label>
            <Textarea rows={2} value={profile.registered_address || ''} disabled={!isAdmin}
              onChange={e => onChange({ registered_address: e.target.value })}
              placeholder="Full registered office address used on legal documents" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Corporate / Operations Address (optional)</Label>
            <Textarea rows={2} value={profile.corporate_address || ''} disabled={!isAdmin}
              onChange={e => onChange({ corporate_address: e.target.value })}
              placeholder="Optional. Falls back to registered address." />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSignature className="h-5 w-5 text-primary" />
            Authorized Signatory
          </CardTitle>
          <CardDescription>
            The default signatory printed on every generated agreement.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Signatory Name</Label>
            <Input value={profile.authorized_signatory_name || ''} disabled={!isAdmin}
              onChange={e => onChange({ authorized_signatory_name: e.target.value })}
              placeholder="Jane Doe" />
          </div>
          <div className="space-y-2">
            <Label>Designation</Label>
            <Input value={profile.authorized_signatory_designation || ''} disabled={!isAdmin}
              onChange={e => onChange({ authorized_signatory_designation: e.target.value })}
              placeholder="Director / CEO" />
          </div>

          <div className="space-y-2">
            <Label>Signature Image (PNG, transparent)</Label>
            <div className="flex items-center gap-3">
              {profile.signature_image_url ? (
                <div className="relative h-16 w-32 border rounded bg-white flex items-center justify-center overflow-hidden">
                  <img src={profile.signature_image_url} alt="signature" className="max-h-full max-w-full" />
                  {isAdmin && (
                    <button onClick={() => onChange({ signature_image_url: null })}
                      className="absolute top-0.5 right-0.5 bg-background/80 rounded-full p-0.5 hover:bg-destructive hover:text-destructive-foreground">
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="h-16 w-32 border-2 border-dashed rounded flex items-center justify-center text-xs text-muted-foreground">
                  No signature
                </div>
              )}
              {isAdmin && (
                <>
                  <input ref={sigInputRef} type="file" accept="image/png,image/jpeg" className="hidden"
                    onChange={e => e.target.files?.[0] && upload(e.target.files[0], 'signature')} />
                  <Button variant="outline" size="sm" onClick={() => sigInputRef.current?.click()}>
                    <Upload className="h-3 w-3 mr-1" /> Upload
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-1"><Stamp className="h-3.5 w-3.5" /> Company Stamp (optional)</Label>
            <div className="flex items-center gap-3">
              {profile.company_stamp_url ? (
                <div className="relative h-16 w-16 border rounded bg-white flex items-center justify-center overflow-hidden">
                  <img src={profile.company_stamp_url} alt="stamp" className="max-h-full max-w-full" />
                  {isAdmin && (
                    <button onClick={() => onChange({ company_stamp_url: null })}
                      className="absolute top-0.5 right-0.5 bg-background/80 rounded-full p-0.5 hover:bg-destructive hover:text-destructive-foreground">
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="h-16 w-16 border-2 border-dashed rounded flex items-center justify-center text-xs text-muted-foreground">
                  None
                </div>
              )}
              {isAdmin && (
                <>
                  <input ref={stampInputRef} type="file" accept="image/png,image/jpeg" className="hidden"
                    onChange={e => e.target.files?.[0] && upload(e.target.files[0], 'stamp')} />
                  <Button variant="outline" size="sm" onClick={() => stampInputRef.current?.click()}>
                    <Upload className="h-3 w-3 mr-1" /> Upload
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <div className="flex justify-end">
          <Button onClick={onSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Legal & Signatory
          </Button>
        </div>
      )}
    </div>
  );
};
