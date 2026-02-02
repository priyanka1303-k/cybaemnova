import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Loader2, AlertTriangle, RefreshCw, Database, Calendar } from 'lucide-react';
import { useBackupManagement, BackupJob } from '@/hooks/useBackupManagement';
import { format } from 'date-fns';

interface RestoreDataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  backup: BackupJob | null;
}

export default function RestoreDataDialog({ open, onOpenChange, backup }: RestoreDataDialogProps) {
  const { BACKUP_MODULES, restoreBackup } = useBackupManagement();
  
  const [mode, setMode] = useState<'full' | 'partial'>('full');
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [acknowledged, setAcknowledged] = useState(false);

  const toggleModule = (key: string) => {
    setSelectedModules(prev => 
      prev.includes(key) 
        ? prev.filter(k => k !== key)
        : [...prev, key]
    );
  };

  const canProceed = 
    acknowledged && 
    (mode === 'full' || selectedModules.length > 0);

  const handleRestore = () => {
    if (!backup) return;
    
    restoreBackup.mutate({
      backupId: backup.id,
      mode,
      modules: mode === 'partial' ? selectedModules : undefined,
    }, {
      onSuccess: () => {
        onOpenChange(false);
        setAcknowledged(false);
        setSelectedModules([]);
      },
    });
  };

  if (!backup) return null;

  const backupModules = (backup.modules_included || []) as string[];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Restore from Backup
          </DialogTitle>
          <DialogDescription>
            Restore your data from a previous backup point
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Backup Info */}
          <div className="rounded-lg border p-4 bg-muted/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Selected Backup</span>
              <Badge variant="outline">{backup.backup_type}</Badge>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              {format(new Date(backup.created_at), 'MMMM d, yyyy \'at\' h:mm a')}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Database className="h-4 w-4" />
              {backupModules.length} modules included
            </div>
          </div>

          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Overwrite Warning</AlertTitle>
            <AlertDescription>
              Restoring will replace current data with backup data. 
              Existing records in selected modules will be overwritten.
            </AlertDescription>
          </Alert>

          {/* Restore Mode */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Restore Mode</Label>
            <RadioGroup value={mode} onValueChange={(v) => setMode(v as 'full' | 'partial')}>
              <div className="flex items-start gap-3 p-3 rounded-lg border">
                <RadioGroupItem value="full" id="full" className="mt-1" />
                <div>
                  <Label htmlFor="full" className="cursor-pointer font-medium">
                    Full Restore
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Restore all modules from the backup. Best for disaster recovery.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg border">
                <RadioGroupItem value="partial" id="partial" className="mt-1" />
                <div>
                  <Label htmlFor="partial" className="cursor-pointer font-medium">
                    Partial Restore
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Select specific modules to restore. Keep other data untouched.
                  </p>
                </div>
              </div>
            </RadioGroup>
          </div>

          {/* Module Selection (Partial Mode) */}
          {mode === 'partial' && (
            <>
              <Separator />
              <div className="space-y-2">
                <Label className="text-sm font-medium">Modules to Restore</Label>
                <ScrollArea className="h-[180px] rounded-lg border p-3">
                  <div className="space-y-2">
                    {BACKUP_MODULES.filter(m => backupModules.includes(m.key)).map((module) => (
                      <div key={module.key} className="flex items-center gap-3">
                        <Checkbox
                          id={`restore-${module.key}`}
                          checked={selectedModules.includes(module.key)}
                          onCheckedChange={() => toggleModule(module.key)}
                        />
                        <Label htmlFor={`restore-${module.key}`} className="cursor-pointer text-sm">
                          {module.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </>
          )}

          <Separator />

          {/* Confirmation */}
          <div className="flex items-center gap-3">
            <Checkbox
              id="acknowledge-restore"
              checked={acknowledged}
              onCheckedChange={(checked) => setAcknowledged(!!checked)}
            />
            <Label htmlFor="acknowledge-restore" className="cursor-pointer text-sm">
              I understand that current data will be overwritten and this may affect active operations
            </Label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleRestore}
            disabled={!canProceed || restoreBackup.isPending}
          >
            {restoreBackup.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Restoring...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Restore Data
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
