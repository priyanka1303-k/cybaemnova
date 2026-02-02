import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Loader2, AlertTriangle, RotateCcw, Shield, Sparkles } from 'lucide-react';
import { useAdvancedDataOperations } from '@/hooks/useAdvancedDataOperations';

interface DemoResetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DemoResetDialog({ open, onOpenChange }: DemoResetDialogProps) {
  const { DEMO_RESET_MODULES, demoReset } = useAdvancedDataOperations();
  
  const [confirmationPhrase, setConfirmationPhrase] = useState('');
  const [createBackupFirst, setCreateBackupFirst] = useState(true);
  const [loadSampleData, setLoadSampleData] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [progress, setProgress] = useState(0);

  const canProceed = confirmationPhrase === 'RESET DEMO DATA' && acknowledged;

  const handleReset = async () => {
    setProgress(10);
    const progressInterval = setInterval(() => {
      setProgress(p => Math.min(p + 10, 90));
    }, 500);

    try {
      await demoReset.mutateAsync({
        confirmationPhrase,
        createBackupFirst,
        loadSampleData,
      });
      setProgress(100);
      setTimeout(() => {
        onOpenChange(false);
        setConfirmationPhrase('');
        setAcknowledged(false);
        setProgress(0);
      }, 1000);
    } finally {
      clearInterval(progressInterval);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5 text-primary" />
            One-Click Demo Reset
          </DialogTitle>
          <DialogDescription>
            Instantly reset the system to a clean, demo-ready state
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Alert>
            <Sparkles className="h-4 w-4" />
            <AlertTitle>Demo Reset Mode</AlertTitle>
            <AlertDescription>
              This will clear all transactional data while preserving users, settings, and configuration.
            </AlertDescription>
          </Alert>

          {/* What will be cleared */}
          <div className="rounded-lg border p-4 space-y-2">
            <h4 className="font-medium text-sm">Data to be Cleared:</h4>
            <div className="grid grid-cols-2 gap-1 text-sm text-muted-foreground">
              {DEMO_RESET_MODULES.map((module) => (
                <div key={module} className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-destructive" />
                  <span className="capitalize">{module.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          </div>

          {/* What will be preserved */}
          <div className="rounded-lg border p-4 space-y-2 bg-muted/50">
            <h4 className="font-medium text-sm text-green-600">Data Preserved:</h4>
            <div className="grid grid-cols-2 gap-1 text-sm text-muted-foreground">
              {['Users & Roles', 'Permissions', 'Services', 'Workflows', 'Integrations', 'Theme'].map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Options */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-lg border">
              <Checkbox
                id="backup-before-reset"
                checked={createBackupFirst}
                onCheckedChange={(checked) => setCreateBackupFirst(!!checked)}
              />
              <div>
                <Label htmlFor="backup-before-reset" className="cursor-pointer flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  Create backup before reset
                </Label>
                <p className="text-xs text-muted-foreground">
                  Recommended: Save current data before clearing
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg border">
              <Checkbox
                id="load-sample"
                checked={loadSampleData}
                onCheckedChange={(checked) => setLoadSampleData(!!checked)}
              />
              <div>
                <Label htmlFor="load-sample" className="cursor-pointer">
                  Load sample demo data after reset
                </Label>
                <p className="text-xs text-muted-foreground">
                  Populate system with demo clients, leads, and deals
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Confirmation */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Checkbox
                id="acknowledge-reset"
                checked={acknowledged}
                onCheckedChange={(checked) => setAcknowledged(!!checked)}
              />
              <Label htmlFor="acknowledge-reset" className="cursor-pointer text-sm">
                I understand this will clear all transactional data
              </Label>
            </div>

            <div className="space-y-2">
              <Label className="text-sm">
                Type <span className="font-mono font-bold text-primary">RESET DEMO DATA</span> to confirm
              </Label>
              <Input
                value={confirmationPhrase}
                onChange={(e) => setConfirmationPhrase(e.target.value)}
                placeholder="Type confirmation phrase..."
                className="font-mono"
              />
            </div>
          </div>

          {/* Progress */}
          {demoReset.isPending && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Resetting...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={demoReset.isPending}>
            Cancel
          </Button>
          <Button 
            onClick={handleReset}
            disabled={!canProceed || demoReset.isPending}
          >
            {demoReset.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Resetting...
              </>
            ) : (
              <>
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset for Demo
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
