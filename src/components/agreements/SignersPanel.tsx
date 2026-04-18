import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAgreementSigners } from '@/hooks/useAgreementSharing';
import { Plus, Trash2, CheckCircle2, Loader2, PenLine } from 'lucide-react';
import { format } from 'date-fns';

const ROLES = [
  { value: 'company', label: 'Company (Cybaem Tech)' },
  { value: 'client', label: 'Client' },
  { value: 'vendor', label: 'Vendor' },
  { value: 'partner', label: 'Partner' },
  { value: 'investor', label: 'Investor' },
  { value: 'witness', label: 'Witness' },
];

interface Props {
  agreementId: string;
}

export const SignersPanel: React.FC<Props> = ({ agreementId }) => {
  const { parties, addParty, removeParty, markSigned } = useAgreementSigners(agreementId);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('client');
  const [designation, setDesignation] = useState('');
  const [signingFor, setSigningFor] = useState<string | null>(null);
  const [signatureName, setSignatureName] = useState('');

  const handleAdd = async () => {
    if (!name.trim()) return;
    await addParty.mutateAsync({
      party_name: name.trim(),
      email: email.trim() || undefined,
      role,
      designation: designation.trim() || undefined,
      signing_order: parties.length + 1,
    });
    setName(''); setEmail(''); setDesignation('');
  };

  const handleSign = async () => {
    if (!signingFor || !signatureName.trim()) return;
    await markSigned.mutateAsync({
      partyId: signingFor,
      signatureData: signatureName.trim(),
      method: 'typed',
    });
    setSigningFor(null);
    setSignatureName('');
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="text-sm font-medium">Add Signer</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Name *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <Label>Role</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROLES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Designation</Label>
              <Input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Director, CEO..." />
            </div>
          </div>
          <Button onClick={handleAdd} disabled={!name.trim() || addParty.isPending} size="sm">
            {addParty.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
            Add Signer
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {parties.length === 0 ? (
          <div className="text-sm text-muted-foreground border rounded-lg p-6 text-center">
            No signers added yet. Add at least one party from each side.
          </div>
        ) : (
          parties.map(p => (
            <Card key={p.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{p.party_name}</span>
                      <Badge variant="outline" className="text-xs capitalize">{p.role}</Badge>
                      {p.signed && (
                        <Badge className="text-xs gap-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Signed
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {p.designation && <>{p.designation} · </>}
                      {p.email || 'No email'}
                      {p.signed && p.signed_at && (
                        <> · Signed {format(new Date(p.signed_at), 'dd MMM yyyy HH:mm')}</>
                      )}
                    </div>
                    {p.signed && p.signature_data && (
                      <div className="mt-2 italic text-sm font-serif border-l-2 border-primary pl-3">
                        /s/ {p.signature_data}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {!p.signed && (
                      <Button size="sm" variant="outline" onClick={() => setSigningFor(p.id)}>
                        <PenLine className="h-3 w-3 mr-1" /> Sign
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" onClick={() => removeParty.mutate(p.id)}>
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
                {signingFor === p.id && (
                  <div className="mt-3 pt-3 border-t space-y-2">
                    <Label className="text-xs">Type your full legal name to sign</Label>
                    <div className="flex gap-2">
                      <Input
                        value={signatureName}
                        onChange={(e) => setSignatureName(e.target.value)}
                        placeholder={p.party_name}
                        className="font-serif italic"
                      />
                      <Button size="sm" onClick={handleSign} disabled={!signatureName.trim() || markSigned.isPending}>
                        {markSigned.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirm'}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => { setSigningFor(null); setSignatureName(''); }}>
                        Cancel
                      </Button>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      By typing your name and clicking Confirm, you agree this constitutes your legal electronic signature under the IT Act, 2000.
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
