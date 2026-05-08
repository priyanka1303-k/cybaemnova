/**
 * BulkActionBar — sticky toolbar that appears at the bottom of any finance
 * table when one or more rows are selected. Renders Export PDF / Print /
 * Email / Archive / Delete buttons plus a per-table action slot.
 */
import { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { FileDown, Printer, Mail, Archive, Trash2, X } from 'lucide-react';

interface Props {
  count: number;
  onClear: () => void;
  onExportPdf?: () => void;
  onPrint?: () => void;
  onEmail?: () => void;
  onArchive?: () => void;
  onDelete?: () => void;
  busy?: boolean;
  extra?: ReactNode;
}

export default function BulkActionBar({
  count, onClear, onExportPdf, onPrint, onEmail, onArchive, onDelete, busy, extra,
}: Props) {
  if (count === 0) return null;
  return (
    <div className="sticky bottom-3 z-30 mx-auto max-w-fit screen-only">
      <div className="flex items-center gap-1.5 rounded-xl border bg-background/95 backdrop-blur shadow-lg px-2.5 py-1.5">
        <div className="flex items-center gap-2 px-2">
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-2 text-[11px] font-bold text-primary-foreground">{count}</span>
          <span className="text-xs text-muted-foreground">selected</span>
        </div>
        <div className="w-px h-5 bg-border mx-1" />
        {onExportPdf && <Button size="sm" variant="ghost" disabled={busy} onClick={onExportPdf} className="gap-1.5 h-8"><FileDown className="h-3.5 w-3.5" /> PDF</Button>}
        {onPrint && <Button size="sm" variant="ghost" disabled={busy} onClick={onPrint} className="gap-1.5 h-8"><Printer className="h-3.5 w-3.5" /> Print</Button>}
        {onEmail && <Button size="sm" variant="ghost" disabled={busy} onClick={onEmail} className="gap-1.5 h-8"><Mail className="h-3.5 w-3.5" /> Email</Button>}
        {onArchive && <Button size="sm" variant="ghost" disabled={busy} onClick={onArchive} className="gap-1.5 h-8"><Archive className="h-3.5 w-3.5" /> Archive</Button>}
        {extra}
        {onDelete && (
          <>
            <div className="w-px h-5 bg-border mx-1" />
            <Button size="sm" variant="ghost" disabled={busy} onClick={onDelete} className="gap-1.5 h-8 text-destructive hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /> Delete</Button>
          </>
        )}
        <div className="w-px h-5 bg-border mx-1" />
        <Button size="sm" variant="ghost" onClick={onClear} className="h-8 w-8 p-0"><X className="h-3.5 w-3.5" /></Button>
      </div>
    </div>
  );
}
