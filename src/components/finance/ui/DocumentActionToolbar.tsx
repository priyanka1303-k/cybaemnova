/**
 * DocumentActionToolbar — unified, context-aware action bar for any
 * finance document detail page (invoice, quotation, sales order, etc.).
 *
 * Renders a primary cluster of actions (Print/PDF/Email/WhatsApp/Share)
 * and a secondary overflow menu (Duplicate/Archive/Delete/Restore).
 *
 * Actions are gated by the `permissions` prop so the same toolbar can be
 * reused across roles (Admin, Finance, Accountant, Sales, read-only).
 */
import { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Printer, FileDown, Mail, MessageCircle, Share2, MoreHorizontal,
  Copy, Archive, Trash2, RotateCcw, Pencil, Eye, Send,
} from 'lucide-react';

export interface DocumentPermissions {
  canEdit?: boolean;
  canDelete?: boolean;
  canHardDelete?: boolean;
  canDuplicate?: boolean;
  canSend?: boolean;
  canExport?: boolean;
  canRestore?: boolean;
}

export interface DocumentActionHandlers {
  onPreview?: () => void;
  onPrint?: () => void;
  onDownloadPdf?: () => void;
  onEmail?: () => void;
  onWhatsApp?: () => void;
  onShare?: () => void;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onArchive?: () => void;
  onSoftDelete?: () => void;
  onRestore?: () => void;
  onHardDelete?: () => void;
  onSend?: () => void;
}

interface Props extends DocumentActionHandlers {
  permissions?: DocumentPermissions;
  isDeleted?: boolean;       // when true, swap delete for restore + hard-delete
  isBusy?: boolean;
  prefix?: ReactNode;        // extra status pills, etc.
  size?: 'sm' | 'default';
}

const DEFAULT_PERMS: Required<DocumentPermissions> = {
  canEdit: true, canDelete: true, canHardDelete: false, canDuplicate: true,
  canSend: true, canExport: true, canRestore: true,
};

export default function DocumentActionToolbar({
  permissions, isDeleted, isBusy, prefix, size = 'sm',
  onPreview, onPrint, onDownloadPdf, onEmail, onWhatsApp, onShare,
  onEdit, onDuplicate, onArchive, onSoftDelete, onRestore, onHardDelete, onSend,
}: Props) {
  const p = { ...DEFAULT_PERMS, ...(permissions ?? {}) };

  return (
    <div className="screen-only flex flex-wrap items-center gap-1.5">
      {prefix}

      {p.canExport && onPreview && (
        <Button variant="ghost" size={size} onClick={onPreview} disabled={isBusy} className="gap-1.5">
          <Eye className="h-3.5 w-3.5" /> Preview
        </Button>
      )}
      {p.canExport && onPrint && (
        <Button variant="outline" size={size} onClick={onPrint} disabled={isBusy} className="gap-1.5">
          <Printer className="h-3.5 w-3.5" /> Print
        </Button>
      )}
      {p.canExport && onDownloadPdf && (
        <Button variant="outline" size={size} onClick={onDownloadPdf} disabled={isBusy} className="gap-1.5">
          <FileDown className="h-3.5 w-3.5" /> PDF
        </Button>
      )}
      {p.canSend && onEmail && (
        <Button variant="outline" size={size} onClick={onEmail} disabled={isBusy} className="gap-1.5">
          <Mail className="h-3.5 w-3.5" /> Email
        </Button>
      )}
      {p.canSend && onWhatsApp && (
        <Button variant="outline" size={size} onClick={onWhatsApp} disabled={isBusy} className="gap-1.5">
          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
        </Button>
      )}
      {onShare && (
        <Button variant="ghost" size={size} onClick={onShare} disabled={isBusy} className="gap-1.5">
          <Share2 className="h-3.5 w-3.5" /> Share
        </Button>
      )}

      {p.canEdit && onEdit && (
        <Button variant="ghost" size={size} onClick={onEdit} disabled={isBusy} className="gap-1.5">
          <Pencil className="h-3.5 w-3.5" /> Edit
        </Button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size={size} disabled={isBusy} className="px-2">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>More actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {p.canSend && onSend && (
            <DropdownMenuItem onClick={onSend}>
              <Send className="h-3.5 w-3.5 mr-2" /> Mark as sent
            </DropdownMenuItem>
          )}
          {p.canDuplicate && onDuplicate && (
            <DropdownMenuItem onClick={onDuplicate}>
              <Copy className="h-3.5 w-3.5 mr-2" /> Duplicate
            </DropdownMenuItem>
          )}
          {onArchive && (
            <DropdownMenuItem onClick={onArchive}>
              <Archive className="h-3.5 w-3.5 mr-2" /> Archive
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {!isDeleted && p.canDelete && onSoftDelete && (
            <DropdownMenuItem onClick={onSoftDelete} className="text-destructive focus:text-destructive">
              <Trash2 className="h-3.5 w-3.5 mr-2" /> Move to trash
            </DropdownMenuItem>
          )}
          {isDeleted && p.canRestore && onRestore && (
            <DropdownMenuItem onClick={onRestore}>
              <RotateCcw className="h-3.5 w-3.5 mr-2" /> Restore
            </DropdownMenuItem>
          )}
          {isDeleted && p.canHardDelete && onHardDelete && (
            <DropdownMenuItem onClick={onHardDelete} className="text-destructive focus:text-destructive">
              <Trash2 className="h-3.5 w-3.5 mr-2" /> Permanently delete
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
