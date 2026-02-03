import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, AlertTriangle, RefreshCw, Globe, FileText } from 'lucide-react';
import { useClientDataContinuity, ClientSnapshot } from '@/hooks/useClientDataContinuity';
import type { Json } from '@/integrations/supabase/types';

interface ClientDataUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  currentData: ClientSnapshot;
  newData: Partial<ClientSnapshot>;
  sourceType: 'lead' | 'deal' | 'quotation' | 'manual';
  sourceEntityId?: string;
  onComplete?: (scope: 'global' | 'local') => void;
}

const COUNTRIES = [
  { value: 'IN', label: 'India' },
  { value: 'US', label: 'United States' },
  { value: 'AE', label: 'UAE' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'SG', label: 'Singapore' },
];

const TAX_TYPES = [
  { value: 'GST', label: 'GST (India)' },
  { value: 'VAT', label: 'VAT' },
  { value: 'NONE', label: 'No Tax ID' },
];

const ClientDataUpdateDialog: React.FC<ClientDataUpdateDialogProps> = ({
  open,
  onOpenChange,
  clientId,
  currentData,
  newData,
  sourceType,
  sourceEntityId,
  onComplete,
}) => {
  const { requestClientUpdate, canApproveUpdates } = useClientDataContinuity();
  const [updateScope, setUpdateScope] = useState<'global' | 'local'>('global');
  const [formData, setFormData] = useState<Partial<ClientSnapshot>>({
    business_name: newData.business_name || currentData.business_name,
    contact_person: newData.contact_person || currentData.contact_person,
    email: newData.email || currentData.email,
    mobile: newData.mobile || currentData.mobile,
    address: newData.address || currentData.address,
    country: newData.country || currentData.country,
    tax_type: newData.tax_type || currentData.tax_type,
    tax_id: newData.tax_id || currentData.tax_id,
  });

  const changedFields = Object.keys(newData).filter(
    key => newData[key as keyof ClientSnapshot] !== currentData[key as keyof ClientSnapshot]
  );

  const handleSubmit = async () => {
    await requestClientUpdate.mutateAsync({
      clientId,
      oldValues: currentData as unknown as Json,
      newValues: formData as unknown as Json,
      sourceType,
      sourceEntityId,
      updateScope,
    });
    
    onComplete?.(updateScope);
    onOpenChange(false);
  };

  const updateField = (field: keyof ClientSnapshot, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5" />
            Update Client Details
          </DialogTitle>
          <DialogDescription>
            You're about to update client information. Choose how to apply this change.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Changed fields highlight */}
          {changedFields.length > 0 && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 mb-2">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm font-medium">Detected Changes</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {changedFields.map(field => (
                  <Badge key={field} variant="outline" className="bg-amber-100 dark:bg-amber-900/30">
                    {field.replace('_', ' ')}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Form fields */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Business Name</Label>
              <Input
                value={formData.business_name || ''}
                onChange={e => updateField('business_name', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Contact Person</Label>
              <Input
                value={formData.contact_person || ''}
                onChange={e => updateField('contact_person', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={formData.email || ''}
                onChange={e => updateField('email', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Mobile</Label>
              <Input
                value={formData.mobile || ''}
                onChange={e => updateField('mobile', e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Address</Label>
            <Input
              value={formData.address || ''}
              onChange={e => updateField('address', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Country</Label>
              <Select
                value={formData.country || ''}
                onValueChange={v => updateField('country', v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRIES.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tax Type</Label>
              <Select
                value={formData.tax_type || ''}
                onValueChange={v => updateField('tax_type', v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  {TAX_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tax ID / GST</Label>
              <Input
                value={formData.tax_id || ''}
                onChange={e => updateField('tax_id', e.target.value)}
              />
            </div>
          </div>

          {/* Update scope selection */}
          <div className="p-4 bg-muted rounded-lg space-y-3">
            <Label className="text-base font-medium">Update Scope</Label>
            <RadioGroup value={updateScope} onValueChange={(v) => setUpdateScope(v as 'global' | 'local')}>
              <div className="flex items-start gap-3 p-3 border rounded-lg hover:bg-background cursor-pointer">
                <RadioGroupItem value="global" id="global" />
                <label htmlFor="global" className="flex-1 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary" />
                    <span className="font-medium">Update everywhere</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Client data will be updated across all leads, deals, and quotations.
                    {!canApproveUpdates && ' Requires approval from Manager/Admin.'}
                  </p>
                </label>
              </div>
              <div className="flex items-start gap-3 p-3 border rounded-lg hover:bg-background cursor-pointer">
                <RadioGroupItem value="local" id="local" />
                <label htmlFor="local" className="flex-1 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">Update only for this record</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Creates a local copy. Master client data remains unchanged.
                  </p>
                </label>
              </div>
            </RadioGroup>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={requestClientUpdate.isPending}
          >
            {requestClientUpdate.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {updateScope === 'global' && !canApproveUpdates ? 'Request Update' : 'Update'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ClientDataUpdateDialog;
