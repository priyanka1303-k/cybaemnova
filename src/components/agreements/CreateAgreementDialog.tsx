import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { useAgreements, type AgreementTemplate } from '@/hooks/useAgreements';
import { AGREEMENT_CATEGORIES } from '@/lib/agreements/seedTemplates';
import { Loader2, ChevronLeft, FilePlus2 } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templates: AgreementTemplate[];
}

export const CreateAgreementDialog: React.FC<Props> = ({ open, onOpenChange, templates }) => {
  const navigate = useNavigate();
  const { createAgreement } = useAgreements();
  const [step, setStep] = useState<'template' | 'details'>('template');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<AgreementTemplate | null>(null);
  const [isBlank, setIsBlank] = useState(false);

  // form state
  const [title, setTitle] = useState('');
  const [counterpartyName, setCounterpartyName] = useState('');
  const [counterpartyLegalName, setCounterpartyLegalName] = useState('');
  const [counterpartyEmail, setCounterpartyEmail] = useState('');
  const [counterpartyAddress, setCounterpartyAddress] = useState('');
  const [contractValue, setContractValue] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');

  const filteredTemplates = useMemo(() => {
    if (selectedCategory === 'all') return templates;
    return templates.filter(t => t.category === selectedCategory);
  }, [templates, selectedCategory]);

  const reset = () => {
    setStep('template');
    setSelectedTemplate(null);
    setIsBlank(false);
    setTitle('');
    setCounterpartyName('');
    setCounterpartyLegalName('');
    setCounterpartyEmail('');
    setCounterpartyAddress('');
    setContractValue('');
    setEndDate('');
  };

  const handleClose = (val: boolean) => {
    if (!val) reset();
    onOpenChange(val);
  };

  const handleSelectTemplate = (tpl: AgreementTemplate) => {
    setSelectedTemplate(tpl);
    setIsBlank(false);
    setTitle(`${tpl.template_name} — ${new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`);
    setStep('details');
  };

  const handleSelectBlank = () => {
    setSelectedTemplate(null);
    setIsBlank(true);
    setTitle(`Custom Agreement — ${new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`);
    setStep('details');
  };

  const handleCreate = async () => {
    if (!isBlank && !selectedTemplate) return;
    const counterparty_type = isBlank
      ? 'client'
      : (selectedTemplate!.category === 'Vendor' ? 'vendor' :
         selectedTemplate!.category === 'Partnership' ? 'partner' :
         selectedTemplate!.category === 'Investor' ? 'investor' : 'client');

    const result = await createAgreement.mutateAsync({
      template_id: isBlank ? null : selectedTemplate!.id,
      blank: isBlank,
      agreement_type: isBlank ? 'custom' : undefined,
      title: title.trim() || (isBlank ? 'Custom Agreement' : selectedTemplate!.template_name),
      counterparty_type,
      counterparty_name: counterpartyName.trim() || null,
      counterparty_legal_name: counterpartyLegalName.trim() || counterpartyName.trim() || null,
      counterparty_email: counterpartyEmail.trim() || null,
      counterparty_address: counterpartyAddress.trim() || null,
      contract_value: contractValue ? Number(contractValue) : null,
      effective_date: effectiveDate || null,
      start_date: effectiveDate || null,
      end_date: endDate || null,
    });
    handleClose(false);
    if (result?.id) navigate(`/agreements/${result.id}`);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] p-0 flex flex-col gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-3 border-b shrink-0">
          <DialogTitle className="flex items-center gap-2">
            {step === 'details' && (
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setStep('template')}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
            )}
            {step === 'template' ? 'Choose Template' : `New: ${isBlank ? 'Blank / Freeform Agreement' : selectedTemplate?.template_name}`}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">

        {step === 'template' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge
                variant={selectedCategory === 'all' ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => setSelectedCategory('all')}
              >
                All
              </Badge>
              {AGREEMENT_CATEGORIES.map(cat => (
                <Badge
                  key={cat}
                  variant={selectedCategory === cat ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </Badge>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Blank / Freeform option — always first */}
              <Card
                className="p-4 cursor-pointer border-dashed border-2 hover:border-primary hover:shadow-md transition bg-muted/30"
                onClick={handleSelectBlank}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 font-semibold">
                    <FilePlus2 className="h-4 w-4 text-primary" />
                    Blank / Freeform
                  </div>
                  <Badge variant="outline" className="text-xs shrink-0">Custom</Badge>
                </div>
                <div className="text-xs text-muted-foreground line-clamp-2">
                  Start from scratch — write your own legal & compliance agreement without a template.
                </div>
              </Card>

              {filteredTemplates.map(tpl => (
                <Card
                  key={tpl.id}
                  className="p-4 cursor-pointer hover:border-primary hover:shadow-md transition"
                  onClick={() => handleSelectTemplate(tpl)}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="font-semibold">{tpl.template_name}</div>
                    <Badge variant="secondary" className="text-xs shrink-0">{tpl.category}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground line-clamp-2">{tpl.description}</div>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Agreement Title *</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="cp_name">Counterparty Name *</Label>
                <Input id="cp_name" value={counterpartyName} onChange={(e) => setCounterpartyName(e.target.value)} placeholder="Acme Corp" />
              </div>
              <div>
                <Label htmlFor="cp_legal">Legal Name</Label>
                <Input id="cp_legal" value={counterpartyLegalName} onChange={(e) => setCounterpartyLegalName(e.target.value)} placeholder="Acme Corporation Pvt. Ltd." />
              </div>
              <div>
                <Label htmlFor="cp_email">Email</Label>
                <Input id="cp_email" type="email" value={counterpartyEmail} onChange={(e) => setCounterpartyEmail(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="cv">Contract Value (₹)</Label>
                <Input id="cv" type="number" value={contractValue} onChange={(e) => setContractValue(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="ed">Effective Date</Label>
                <Input id="ed" type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="end">End Date</Label>
                <Input id="end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </div>
            <div>
              <Label htmlFor="addr">Counterparty Address</Label>
              <Textarea id="addr" rows={2} value={counterpartyAddress} onChange={(e) => setCounterpartyAddress(e.target.value)} />
            </div>
          </div>
        )}
        </div>

        {step === 'details' && (
          <DialogFooter className="px-6 py-3 border-t shrink-0 bg-background">
            <Button variant="outline" onClick={() => handleClose(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createAgreement.isPending || !counterpartyName.trim()}>
              {createAgreement.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Draft
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
};
