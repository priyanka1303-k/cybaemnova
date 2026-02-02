import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Loader2, EyeOff, Shield, Building2, User, FileText } from 'lucide-react';
import { useAdvancedDataOperations } from '@/hooks/useAdvancedDataOperations';

interface AnonymizeDataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function AnonymizeDataDialog({ open, onOpenChange }: AnonymizeDataDialogProps) {
  const { anonymizeData } = useAdvancedDataOperations();
  
  const [scope, setScope] = useState<'clients' | 'contacts' | 'full'>('full');
  const [preserveStructure, setPreserveStructure] = useState(true);
  const [maskFinancials, setMaskFinancials] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  const handleAnonymize = async () => {
    await anonymizeData.mutateAsync({
      scope,
      preserveStructure,
      maskFinancials,
    });
    onOpenChange(false);
    setAcknowledged(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <EyeOff className="h-5 w-5 text-primary" />
            Data Anonymization
          </DialogTitle>
          <DialogDescription>
            Replace real PII with safe demo placeholders for training and demos
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertTitle>Safe Demo Data</AlertTitle>
            <AlertDescription>
              Real names, emails, and phone numbers will be replaced with demo placeholders 
              like "Demo Company 01" and "user01@demo.com".
            </AlertDescription>
          </Alert>

          {/* Scope Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Anonymization Scope</Label>
            <RadioGroup value={scope} onValueChange={(v) => setScope(v as typeof scope)}>
              <div className="flex items-start gap-3 p-3 rounded-lg border">
                <RadioGroupItem value="clients" id="clients" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="clients" className="cursor-pointer font-medium flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Clients Only
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Anonymize company names, addresses, and business details
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg border">
                <RadioGroupItem value="contacts" id="contacts" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="contacts" className="cursor-pointer font-medium flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Contacts Only
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Anonymize contact names, emails, and phone numbers
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg border bg-primary/5">
                <RadioGroupItem value="full" id="full" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="full" className="cursor-pointer font-medium flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Full Anonymization
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Anonymize all PII including clients, contacts, notes, and chat messages
                  </p>
                </div>
              </div>
            </RadioGroup>
          </div>

          <Separator />

          {/* Options */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-lg border">
              <Checkbox
                id="preserve-structure"
                checked={preserveStructure}
                onCheckedChange={(checked) => setPreserveStructure(!!checked)}
              />
              <div>
                <Label htmlFor="preserve-structure" className="cursor-pointer">
                  Preserve data structure & relationships
                </Label>
                <p className="text-xs text-muted-foreground">
                  Keep record counts, relationships, and workflow intact
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg border">
              <Checkbox
                id="mask-financials"
                checked={maskFinancials}
                onCheckedChange={(checked) => setMaskFinancials(!!checked)}
              />
              <div>
                <Label htmlFor="mask-financials" className="cursor-pointer">
                  Mask financial amounts
                </Label>
                <p className="text-xs text-muted-foreground">
                  Replace real amounts with randomized demo values
                </p>
              </div>
            </div>
          </div>

          {/* What gets anonymized */}
          <div className="rounded-lg border p-4 space-y-2">
            <h4 className="font-medium text-sm">Fields to be Anonymized:</h4>
            <div className="grid grid-cols-2 gap-1 text-sm text-muted-foreground">
              {[
                'Company names',
                'Contact names',
                'Email addresses',
                'Phone numbers',
                'Addresses',
                'Notes & remarks',
                scope === 'full' ? 'Chat messages' : null,
                maskFinancials ? 'Deal amounts' : null,
              ].filter(Boolean).map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <EyeOff className="h-3 w-3" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Confirmation */}
          <div className="flex items-center gap-3">
            <Checkbox
              id="acknowledge-anonymize"
              checked={acknowledged}
              onCheckedChange={(checked) => setAcknowledged(!!checked)}
            />
            <Label htmlFor="acknowledge-anonymize" className="cursor-pointer text-sm">
              I understand this will permanently replace real data with demo placeholders
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={anonymizeData.isPending}>
            Cancel
          </Button>
          <Button 
            onClick={handleAnonymize}
            disabled={!acknowledged || anonymizeData.isPending}
          >
            {anonymizeData.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Anonymizing...
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4 mr-2" />
                Anonymize Data
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
