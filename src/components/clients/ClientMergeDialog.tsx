import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Merge, AlertTriangle, ArrowRight, Building2, Phone, Mail, DollarSign } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import { type Client } from '@/hooks/useClients';

interface ClientMergeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientA: Client | null;
  clientB: Client | null;
  matchReason: string;
  onMerge: (primaryId: string, secondaryId: string, reason: string) => void;
  isLoading?: boolean;
}

export const ClientMergeDialog: React.FC<ClientMergeDialogProps> = ({
  open,
  onOpenChange,
  clientA,
  clientB,
  matchReason,
  onMerge,
  isLoading = false,
}) => {
  const [primaryClient, setPrimaryClient] = useState<'a' | 'b'>('a');
  const [mergeReason, setMergeReason] = useState('');

  if (!clientA || !clientB) return null;

  const handleMerge = () => {
    const primary = primaryClient === 'a' ? clientA.id : clientB.id;
    const secondary = primaryClient === 'a' ? clientB.id : clientA.id;
    onMerge(primary, secondary, mergeReason);
  };

  const ClientCard = ({ client, label, isSelected }: { client: Client; label: string; isSelected: boolean }) => (
    <div
      className={`p-4 rounded-lg border-2 transition-colors ${
        isSelected ? 'border-primary bg-primary/5' : 'border-muted'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <Badge variant={isSelected ? 'default' : 'secondary'}>{label}</Badge>
        {isSelected && <Badge variant="outline" className="text-xs">Primary</Badge>}
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-muted-foreground" />
          <span className="font-medium">{client.business_name}</span>
        </div>
        
        <div className="flex items-center gap-2 text-sm">
          <Phone className="w-3 h-3 text-muted-foreground" />
          <span>{client.mobile}</span>
        </div>

        {client.email && (
          <div className="flex items-center gap-2 text-sm">
            <Mail className="w-3 h-3 text-muted-foreground" />
            <span>{client.email}</span>
          </div>
        )}

        <div className="pt-2 border-t mt-2">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <p className="text-muted-foreground">Total Revenue</p>
              <p className="font-medium">{formatCurrency(client.total_revenue_collected)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Deals</p>
              <p className="font-medium">{client.total_deals_count}</p>
            </div>
            <div>
              <p className="text-muted-foreground">CLV</p>
              <p className="font-medium">{formatCurrency(client.clv_actual)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Age</p>
              <p className="font-medium">{client.client_age_months} months</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Merge className="w-5 h-5" />
            Merge Duplicate Clients
          </DialogTitle>
          <DialogDescription>
            These clients appear to be duplicates. Select the primary record to keep.
          </DialogDescription>
        </DialogHeader>

        <Alert variant="destructive" className="my-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Match Reason:</strong> {matchReason}. 
            This action will merge all data (leads, deals, calls, payments) into the primary client.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Select which client should be the primary record:</p>

          <RadioGroup
            value={primaryClient}
            onValueChange={(value) => setPrimaryClient(value as 'a' | 'b')}
            className="grid grid-cols-2 gap-4"
          >
            <div>
              <RadioGroupItem value="a" id="client-a" className="sr-only" />
              <Label htmlFor="client-a" className="cursor-pointer block">
                <ClientCard client={clientA} label="Client A" isSelected={primaryClient === 'a'} />
              </Label>
            </div>
            <div>
              <RadioGroupItem value="b" id="client-b" className="sr-only" />
              <Label htmlFor="client-b" className="cursor-pointer block">
                <ClientCard client={clientB} label="Client B" isSelected={primaryClient === 'b'} />
              </Label>
            </div>
          </RadioGroup>

          <div className="flex items-center justify-center text-muted-foreground">
            <span className="text-sm">
              {primaryClient === 'a' ? clientB.business_name : clientA.business_name}
            </span>
            <ArrowRight className="w-4 h-4 mx-2" />
            <span className="text-sm font-medium">
              {primaryClient === 'a' ? clientA.business_name : clientB.business_name}
            </span>
          </div>

          <div>
            <Label>Merge Reason (optional)</Label>
            <Textarea
              value={mergeReason}
              onChange={(e) => setMergeReason(e.target.value)}
              placeholder="Why are these clients being merged?"
              className="mt-1"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleMerge} disabled={isLoading}>
            {isLoading ? 'Merging...' : 'Confirm Merge'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
