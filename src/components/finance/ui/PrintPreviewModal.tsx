/**
 * PrintPreviewModal — full-screen modal that displays the printable
 * document (children) inside a scrollable viewport with zoom controls,
 * and exposes Print / PDF / Email / WhatsApp actions.
 */
import { ReactNode, useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, FileDown, Mail, MessageCircle, X, ZoomIn, ZoomOut, Maximize } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title?: string;
  children: ReactNode;
  busy?: boolean;
  onPrint?: () => void;
  onDownloadPdf?: () => void;
  onEmail?: () => void;
  onWhatsApp?: () => void;
}

export default function PrintPreviewModal({
  open, onOpenChange, title = 'Print preview', children, busy,
  onPrint, onDownloadPdf, onEmail, onWhatsApp,
}: Props) {
  const [zoom, setZoom] = useState(0.85);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[1100px] w-[96vw] h-[92vh] p-0 gap-0 overflow-hidden flex flex-col">
        <div className="h-12 px-3 flex items-center justify-between border-b bg-muted/30 shrink-0">
          <div className="font-semibold text-sm flex items-center gap-2">
            <Printer className="h-4 w-4" /> {title}
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setZoom(z => Math.max(0.4, +(z - 0.1).toFixed(2)))} className="h-8 w-8 p-0"><ZoomOut className="h-3.5 w-3.5" /></Button>
            <span className="text-xs tabular-nums w-10 text-center">{Math.round(zoom * 100)}%</span>
            <Button variant="ghost" size="sm" onClick={() => setZoom(z => Math.min(2, +(z + 0.1).toFixed(2)))} className="h-8 w-8 p-0"><ZoomIn className="h-3.5 w-3.5" /></Button>
            <Button variant="ghost" size="sm" onClick={() => setZoom(1)} className="h-8 px-2 gap-1 text-xs"><Maximize className="h-3.5 w-3.5" /> Fit</Button>
            <div className="w-px h-5 bg-border mx-1" />
            {onEmail && <Button variant="outline" size="sm" disabled={busy} onClick={onEmail} className="gap-1.5"><Mail className="h-3.5 w-3.5" /> Email</Button>}
            {onWhatsApp && <Button variant="outline" size="sm" disabled={busy} onClick={onWhatsApp} className="gap-1.5"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</Button>}
            {onDownloadPdf && <Button variant="outline" size="sm" disabled={busy} onClick={onDownloadPdf} className="gap-1.5"><FileDown className="h-3.5 w-3.5" /> Download PDF</Button>}
            {onPrint && <Button size="sm" disabled={busy} onClick={onPrint} className="gap-1.5"><Printer className="h-3.5 w-3.5" /> Print</Button>}
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)} className="h-8 w-8 p-0"><X className="h-4 w-4" /></Button>
          </div>
        </div>
        <div className="flex-1 overflow-auto bg-slate-200 dark:bg-slate-800 p-6">
          <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top center', transition: 'transform 0.15s ease' }}>
            <div className="shadow-xl rounded-sm bg-white inline-block">
              {children}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
