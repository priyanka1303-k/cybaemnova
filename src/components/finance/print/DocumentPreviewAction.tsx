/**
 * DocumentPreviewAction — drop-in per-row action that opens a print
 * preview for any list-style finance document (proforma, subscription,
 * recurring schedule). Provides Preview button + PrintPreviewModal +
 * DocumentPrintFrame wired to useDocumentPrint handlers.
 *
 * Use inside SmartTable action cells where the record lives in a list
 * dialog rather than a dedicated detail page.
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Eye, Printer, FileDown, MoreHorizontal, Mail, MessageCircle } from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import PrintPreviewModal from '@/components/finance/ui/PrintPreviewModal';
import DocumentPrintFrame, { type PrintHeader, type PrintLine, type PrintTotals } from './DocumentPrintFrame';
import { useDocumentPrint, useBrandForPrint } from '@/hooks/useDocumentPrint';

interface Props {
  docType: string;
  docId?: string;
  docNumber?: string;
  recipientEmail?: string;
  totalLabel?: string;
  header: PrintHeader;
  items: PrintLine[];
  totals: PrintTotals;
}

export default function DocumentPreviewAction(props: Props) {
  const [open, setOpen] = useState(false);
  const brand = useBrandForPrint();
  const { printRef, busy, handlers } = useDocumentPrint({
    docType: props.docType,
    docId: props.docId,
    docNumber: props.docNumber,
    recipientEmail: props.recipientEmail,
    totalLabel: props.totalLabel,
  });

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        title="Preview / Print / PDF"
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
      >
        <Eye className="h-4 w-4" />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()} title="More actions">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
          <DropdownMenuItem onClick={() => { setOpen(true); setTimeout(handlers.onPrint, 100); }}>
            <Printer className="h-3.5 w-3.5 mr-2" /> Print
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => { setOpen(true); setTimeout(handlers.onDownloadPdf, 200); }}>
            <FileDown className="h-3.5 w-3.5 mr-2" /> Download PDF
          </DropdownMenuItem>
          {props.recipientEmail && (
            <DropdownMenuItem onClick={() => { setOpen(true); setTimeout(handlers.onEmail, 200); }}>
              <Mail className="h-3.5 w-3.5 mr-2" /> Email
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={handlers.onWhatsApp}>
            <MessageCircle className="h-3.5 w-3.5 mr-2" /> WhatsApp
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {open && (
        <PrintPreviewModal
          open={open}
          onOpenChange={setOpen}
          title={`${props.header.doc_label} ${props.docNumber ?? ''}`.trim()}
          busy={busy}
          onPrint={handlers.onPrint}
          onDownloadPdf={handlers.onDownloadPdf}
          onEmail={props.recipientEmail ? handlers.onEmail : undefined}
          onWhatsApp={handlers.onWhatsApp}
        >
          <DocumentPrintFrame
            innerRef={printRef}
            header={props.header}
            items={props.items}
            totals={props.totals}
            brand={brand}
          />
        </PrintPreviewModal>
      )}
    </>
  );
}
