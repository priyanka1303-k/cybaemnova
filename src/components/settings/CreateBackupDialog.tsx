import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Database, Info } from 'lucide-react';
import { useBackupManagement } from '@/hooks/useBackupManagement';

interface CreateBackupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreateBackupDialog({ open, onOpenChange }: CreateBackupDialogProps) {
  const { BACKUP_MODULES, dataCounts, createBackup } = useBackupManagement();
  
  const [selectedModules, setSelectedModules] = useState<string[]>(
    BACKUP_MODULES.map(m => m.key)
  );
  const [includeAuditLogs, setIncludeAuditLogs] = useState(false);

  const toggleModule = (key: string) => {
    setSelectedModules(prev => 
      prev.includes(key) 
        ? prev.filter(k => k !== key)
        : [...prev, key]
    );
  };

  const selectAll = () => setSelectedModules(BACKUP_MODULES.map(m => m.key));
  const deselectAll = () => setSelectedModules([]);

  const handleCreate = () => {
    createBackup.mutate({
      modules: selectedModules,
      includeAuditLogs,
    }, {
      onSuccess: () => onOpenChange(false),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Create Backup
          </DialogTitle>
          <DialogDescription>
            Select which modules to include in your backup
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Backups are encrypted and will be available for download once complete.
            </AlertDescription>
          </Alert>

          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">Modules to Backup</Label>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={selectAll}>
                Select All
              </Button>
              <Button variant="ghost" size="sm" onClick={deselectAll}>
                Deselect All
              </Button>
            </div>
          </div>

          <ScrollArea className="h-[250px] rounded-lg border p-4">
            <div className="space-y-3">
              {BACKUP_MODULES.map((module) => {
                const count = dataCounts[module.table] || 0;
                return (
                  <div key={module.key} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        id={module.key}
                        checked={selectedModules.includes(module.key)}
                        onCheckedChange={() => toggleModule(module.key)}
                      />
                      <Label htmlFor={module.key} className="cursor-pointer">
                        {module.label}
                      </Label>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {count} records
                    </span>
                  </div>
                );
              })}
            </div>
          </ScrollArea>

          <div className="flex items-center gap-3 p-3 rounded-lg border">
            <Checkbox
              id="audit-logs"
              checked={includeAuditLogs}
              onCheckedChange={(checked) => setIncludeAuditLogs(!!checked)}
            />
            <div>
              <Label htmlFor="audit-logs" className="cursor-pointer">
                Include Audit Logs
              </Label>
              <p className="text-xs text-muted-foreground">
                Include complete audit trail (may increase backup size significantly)
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleCreate}
            disabled={selectedModules.length === 0 || createBackup.isPending}
          >
            {createBackup.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              'Create Backup'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
