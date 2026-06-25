import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SignaturePad } from '@/components/ui/signature-pad';
import { Button } from '@/components/ui/button';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  onSigned: (dataUrl: string) => Promise<void> | void;
}

const SignatureCaptureDialog: React.FC<Props> = ({ open, onOpenChange, title, onSigned }) => {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <p className="text-xs text-muted-foreground">
          Draw your signature below. By signing you confirm the information in this appraisal stage is accurate.
        </p>
        <SignaturePad
          onSave={async (dataUrl) => {
            if (busy) return;
            setBusy(true);
            try { await onSigned(dataUrl); onOpenChange(false); } finally { setBusy(false); }
          }}
          width={520} height={200}
        />
        <div className="flex justify-end pt-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SignatureCaptureDialog;
