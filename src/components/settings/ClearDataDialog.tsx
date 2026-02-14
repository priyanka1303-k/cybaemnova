import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Loader2, AlertTriangle, Trash2, Shield } from 'lucide-react';
import { useBackupManagement } from '@/hooks/useBackupManagement';

interface ClearDataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TRANSACTIONAL_MODULES = [
  'leads',
  'closures',
  'ai_prospects',
  'prospects',
  'tasks',
  'service_work_items',
  'chat_messages',
];

const FULL_RESET_MODULES = [
  ...TRANSACTIONAL_MODULES,
  'clients',
  'incentives',
  'automations',
];

const PRESERVED_DATA = [
  'Users & Profiles',
  'Subscription & Billing',
  'Audit Logs',
  'System Configuration',
  'Role Permissions',
  'Services & Categories',
];

export default function ClearDataDialog({ open, onOpenChange }: ClearDataDialogProps) {
  const { BACKUP_MODULES, dataCounts, clearData } = useBackupManagement();
  
  const [scope, setScope] = useState<'transactional' | 'full_reset'>('transactional');
  const [selectedModules, setSelectedModules] = useState<string[]>(TRANSACTIONAL_MODULES);
  const [confirmationPhrase, setConfirmationPhrase] = useState('');
  const [companyNameConfirm, setCompanyNameConfirm] = useState('');
  const [createBackupFirst, setCreateBackupFirst] = useState(true);
  const [acknowledged, setAcknowledged] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);

  const handleScopeChange = (newScope: 'transactional' | 'full_reset') => {
    setScope(newScope);
    setSelectedModules(newScope === 'transactional' ? TRANSACTIONAL_MODULES : FULL_RESET_MODULES);
  };

  const toggleModule = (key: string) => {
    setSelectedModules(prev => 
      prev.includes(key) 
        ? prev.filter(k => k !== key)
        : [...prev, key]
    );
  };

  const canProceedStep1 = selectedModules.length > 0;
  
  const canProceedStep2 = 
    confirmationPhrase === 'DELETE ALL DATA' && 
    acknowledged;

  const handleClear = () => {
    clearData.mutate({
      scope,
      modules: selectedModules,
      confirmationPhrase,
      createBackupFirst,
    }, {
      onSuccess: () => {
        onOpenChange(false);
        setConfirmationPhrase('');
        setCompanyNameConfirm('');
        setAcknowledged(false);
        setStep(1);
      },
    });
  };

  const totalRecords = selectedModules.reduce((sum, mod) => {
    const module = BACKUP_MODULES.find(m => m.key === mod);
    return sum + (module ? (dataCounts[module.table] || 0) : 0);
  }, 0);

  const handleClose = (open: boolean) => {
    if (!open) {
      setStep(1);
      setConfirmationPhrase('');
      setCompanyNameConfirm('');
      setAcknowledged(false);
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <Trash2 className="h-5 w-5" />
            Clear All Business Data
          </DialogTitle>
          <DialogDescription>
            {step === 1 
              ? 'Select the scope and modules to clear. This will remove business data while preserving system configuration.'
              : 'Final confirmation required. This action cannot be undone.'}
          </DialogDescription>
        </DialogHeader>

        {step === 1 ? (
          <div className="space-y-4">
            {/* What's preserved */}
            <div className="rounded-lg border bg-muted/30 p-3">
              <p className="text-sm font-medium mb-2 flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                Data that will NOT be deleted:
              </p>
              <div className="grid grid-cols-2 gap-1">
                {PRESERVED_DATA.map(item => (
                  <span key={item} className="text-xs text-muted-foreground">✓ {item}</span>
                ))}
              </div>
            </div>

            {/* Scope Selection */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Clear Scope</Label>
              <RadioGroup value={scope} onValueChange={(v) => handleScopeChange(v as any)}>
                <div className="flex items-start gap-3 p-3 rounded-lg border">
                  <RadioGroupItem value="transactional" id="transactional" className="mt-1" />
                  <div>
                    <Label htmlFor="transactional" className="cursor-pointer font-medium">
                      Transactional Data Only
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Clear prospects, leads, deals, tasks, support items, and chat history.
                      Keep clients, users, and settings.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg border border-destructive/50">
                  <RadioGroupItem value="full_reset" id="full_reset" className="mt-1" />
                  <div>
                    <Label htmlFor="full_reset" className="cursor-pointer font-medium text-destructive">
                      Full Tenant Reset
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Clear all business data including clients, incentives, and automations.
                      Keep users, roles, and system settings.
                    </p>
                  </div>
                </div>
              </RadioGroup>
            </div>

            <Separator />

            {/* Module Selection */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Data to Clear</Label>
              <ScrollArea className="h-[150px] rounded-lg border p-3">
                <div className="space-y-2">
                  {BACKUP_MODULES.filter(m => 
                    scope === 'full_reset' || TRANSACTIONAL_MODULES.includes(m.key)
                  ).map((module) => {
                    const count = dataCounts[module.table] || 0;
                    return (
                      <div key={module.key} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Checkbox
                            id={`clear-${module.key}`}
                            checked={selectedModules.includes(module.key)}
                            onCheckedChange={() => toggleModule(module.key)}
                          />
                          <Label htmlFor={`clear-${module.key}`} className="cursor-pointer text-sm">
                            {module.label}
                          </Label>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {count} records
                        </span>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>

            {/* Backup Option */}
            <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/50">
              <Checkbox
                id="backup-first"
                checked={createBackupFirst}
                onCheckedChange={(checked) => setCreateBackupFirst(!!checked)}
              />
              <div>
                <Label htmlFor="backup-first" className="cursor-pointer flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  Create backup before clearing
                </Label>
                <p className="text-xs text-muted-foreground">
                  Recommended: Save a backup before deleting data
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Warning: Destructive Action</AlertTitle>
              <AlertDescription>
                You are about to permanently delete <strong>{totalRecords.toLocaleString()}</strong> records 
                across {selectedModules.length} modules. This cannot be undone.
              </AlertDescription>
            </Alert>

            {/* Confirmation */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Checkbox
                  id="acknowledge"
                  checked={acknowledged}
                  onCheckedChange={(checked) => setAcknowledged(!!checked)}
                />
                <Label htmlFor="acknowledge" className="cursor-pointer text-sm">
                  I understand this action is permanent and cannot be undone
                </Label>
              </div>

              <div className="space-y-2">
                <Label className="text-sm">
                  Type <span className="font-mono font-bold text-destructive">DELETE ALL DATA</span> to confirm
                </Label>
                <Input
                  value={confirmationPhrase}
                  onChange={(e) => setConfirmationPhrase(e.target.value)}
                  placeholder="Type confirmation phrase..."
                  className="font-mono"
                />
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          {step === 1 ? (
            <>
              <Button variant="outline" onClick={() => handleClose(false)}>
                Cancel
              </Button>
              <Button 
                variant="destructive"
                onClick={() => setStep(2)}
                disabled={!canProceedStep1}
              >
                Continue ({totalRecords.toLocaleString()} records)
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button 
                variant="destructive"
                onClick={handleClear}
                disabled={!canProceedStep2 || clearData.isPending}
              >
                {clearData.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Clearing...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear Data Permanently
                  </>
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
