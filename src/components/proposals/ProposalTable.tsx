import React from 'react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ArrowUpDown, ArrowUp, ArrowDown, MoreHorizontal, Eye, Trash2, Copy, Download, Send, CheckCircle, XCircle, Share2, MessageCircle, AlertTriangle, Clock, Link2, Pencil } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Proposal } from '@/hooks/useInvoices';
import type { SortField, SortDir } from '@/hooks/useProposalManagement';
import { openProposalPdf, printProposalPdf, type ProposalPdfConfig } from '@/lib/proposalPdfGenerator';

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-muted text-muted-foreground border-border' },
  sent: { label: 'Sent', className: 'bg-blue-500/10 text-blue-600 border-blue-200 dark:border-blue-800' },
  accepted: { label: 'Accepted', className: 'bg-green-500/10 text-green-600 border-green-200 dark:border-green-800' },
  rejected: { label: 'Rejected', className: 'bg-destructive/10 text-destructive border-destructive/20' },
};

const CURRENCY_SYMBOLS: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };

interface ProposalTableProps {
  proposals: Proposal[];
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  sortField: SortField;
  sortDir: SortDir;
  onToggleSort: (field: SortField) => void;
  onStatusChange: (id: string, status: string) => void;
  onDuplicate: (proposal: Proposal) => void;
  onDelete: (id: string) => void;
  onEdit?: (proposal: Proposal) => void;
  onView?: (proposal: Proposal) => void;
  companyInfo?: any;
}

const SortIcon: React.FC<{ field: SortField; current: SortField; dir: SortDir }> = ({ field, current, dir }) => {
  if (field !== current) return <ArrowUpDown className="h-3 w-3 ml-1 opacity-40" />;
  return dir === 'asc' ? <ArrowUp className="h-3 w-3 ml-1 text-primary" /> : <ArrowDown className="h-3 w-3 ml-1 text-primary" />;
};

const getExpiryStatus = (createdAt: string) => {
  const validTill = addDays(new Date(createdAt), 30);
  const now = new Date();
  const daysLeft = Math.ceil((validTill.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft <= 0) return { label: 'Expired', icon: AlertTriangle, className: 'text-destructive' };
  if (daysLeft <= 7) return { label: `${daysLeft}d left`, icon: Clock, className: 'text-amber-500' };
  return null;
};

const getLinkedInfo = (p: Proposal): { type: string; name: string } | null => {
  const content = p.content || {};
  const linkedType = content.linked_type;
  const client = content.client || {};

  if (linkedType === 'lead' || (p as any).lead_id) {
    return { type: 'Lead', name: client.company || client.name || 'Linked Lead' };
  }
  if (linkedType === 'deal' || p.closure_id) {
    return { type: 'Deal', name: client.company || client.name || 'Linked Deal' };
  }
  return null;
};

const ProposalTable: React.FC<ProposalTableProps> = ({
  proposals,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  sortField,
  sortDir,
  onToggleSort,
  onStatusChange,
  onDuplicate,
  onDelete,
  onEdit,
  onView,
  companyInfo,
}) => {
  const allSelected = proposals.length > 0 && selectedIds.size === proposals.length;

  const buildPdfConfig = (p: Proposal): ProposalPdfConfig => {
    const content = p.content || {};
    const client = content.client || {};
    return {
      companyName: companyInfo?.name || 'Company',
      companyLogo: companyInfo?.logo_url || undefined,
      companyEmail: companyInfo?.email || undefined,
      companyPhone: companyInfo?.phone || undefined,
      companyAddress: companyInfo?.address || undefined,
      companyWebsite: companyInfo?.website || undefined,
      companyGst: companyInfo?.gst || undefined,
      proposalNumber: p.proposal_number,
      proposalTitle: p.title,
      createdAt: p.created_at,
      currency: p.currency || 'INR',
      amount: Number(p.amount),
      status: p.status,
      taxMode: (content.tax_mode || (p as any).tax_mode || 'exclusive') as 'exclusive' | 'inclusive',
      taxRate: Number(content.tax_rate ?? (p as any).tax_rate ?? 0),
      taxAmount: Number(content.tax_amount ?? (p as any).tax_amount ?? 0),
      subtotal: Number(content.subtotal ?? (p as any).subtotal ?? p.amount),
      clientName: client.name || '',
      clientCompany: client.company || '',
      clientEmail: client.email || '',
      clientPhone: client.phone || '',
      clientAddress: client.address || '',
      sections: content.sections || {},
      primaryColor: companyInfo?.brand_color || '#1e3a5f',
      lineItems: content.line_items || [],
      discountAmount: Number(content.discount_amount ?? 0),
    };
  };

  const handleShare = (p: Proposal, channel: 'email' | 'whatsapp') => {
    const subject = encodeURIComponent(`Proposal: ${p.title}`);
    const body = encodeURIComponent(`Hi,\n\nPlease find the proposal "${p.title}" for ${(CURRENCY_SYMBOLS[p.currency] || '')}${Number(p.amount).toLocaleString()}.\n\nBest regards`);
    if (channel === 'email') {
      window.open(`mailto:${p.content?.client?.email || ''}?subject=${subject}&body=${body}`);
    } else {
      const phone = (p.content?.client?.phone || '').replace(/\D/g, '');
      window.open(`https://wa.me/${phone}?text=${body}`);
    }
  };

  if (proposals.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <p className="text-lg font-medium">No proposals found</p>
        <p className="text-sm mt-1">Try adjusting your filters or create a new proposal.</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox checked={allSelected} onCheckedChange={onToggleSelectAll} />
          </TableHead>
          <TableHead className="cursor-pointer select-none" onClick={() => onToggleSort('proposal_number')}>
            <span className="flex items-center">ID <SortIcon field="proposal_number" current={sortField} dir={sortDir} /></span>
          </TableHead>
          <TableHead className="cursor-pointer select-none" onClick={() => onToggleSort('title')}>
            <span className="flex items-center">Proposal Name <SortIcon field="title" current={sortField} dir={sortDir} /></span>
          </TableHead>
          <TableHead>Client</TableHead>
          <TableHead>Linked To</TableHead>
          <TableHead className="cursor-pointer select-none" onClick={() => onToggleSort('amount')}>
            <span className="flex items-center">Amount <SortIcon field="amount" current={sortField} dir={sortDir} /></span>
          </TableHead>
          <TableHead className="cursor-pointer select-none" onClick={() => onToggleSort('status')}>
            <span className="flex items-center">Status <SortIcon field="status" current={sortField} dir={sortDir} /></span>
          </TableHead>
          <TableHead className="cursor-pointer select-none" onClick={() => onToggleSort('created_at')}>
            <span className="flex items-center">Created <SortIcon field="created_at" current={sortField} dir={sortDir} /></span>
          </TableHead>
          <TableHead>Valid Till</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {proposals.map(p => {
          const client = p.content?.client || {};
          const statusCfg = STATUS_CONFIG[p.status] || STATUS_CONFIG.draft;
          const expiry = getExpiryStatus(p.created_at);
          const validTill = addDays(new Date(p.created_at), 30);
          const sym = CURRENCY_SYMBOLS[p.currency] || '';
          const linked = getLinkedInfo(p);

          return (
            <TableRow key={p.id} data-state={selectedIds.has(p.id) ? 'selected' : undefined} className={cn(expiry?.label === 'Expired' && p.status !== 'accepted' && p.status !== 'rejected' && 'bg-destructive/5')}>
              <TableCell>
                <Checkbox checked={selectedIds.has(p.id)} onCheckedChange={() => onToggleSelect(p.id)} />
              </TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">#{p.proposal_number}</TableCell>
              <TableCell>
                <p className={cn("font-medium text-sm", onView && "cursor-pointer hover:text-primary hover:underline")} onClick={() => onView?.(p)}>{p.title}</p>
              </TableCell>
              <TableCell>
                <p className="text-sm">{client.company || client.name || '—'}</p>
                {client.email && <p className="text-xs text-muted-foreground">{client.email}</p>}
              </TableCell>
              <TableCell>
                {linked ? (
                  <div className="flex items-center gap-1.5">
                    <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                    <div>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                        {linked.type}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[120px]">{linked.name}</p>
                    </div>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="font-medium tabular-nums">{sym}{Number(p.amount).toLocaleString()}</TableCell>
              <TableCell>
                <Badge variant="outline" className={cn('text-xs', statusCfg.className)}>{statusCfg.label}</Badge>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">{format(new Date(p.created_at), 'dd MMM yyyy')}</TableCell>
              <TableCell>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm text-muted-foreground">{format(validTill, 'dd MMM yyyy')}</span>
                  {expiry && p.status !== 'accepted' && p.status !== 'rejected' && (
                    <span className={cn('flex items-center gap-0.5 text-xs font-medium', expiry.className)}>
                      <expiry.icon className="h-3 w-3" />
                      {expiry.label}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                   <DropdownMenuContent align="end" className="w-48">
                    {onView && (
                      <DropdownMenuItem onClick={() => onView(p)}>
                        <Eye className="h-4 w-4 mr-2" /> View Details
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => openProposalPdf(buildPdfConfig(p))}>
                      <Eye className="h-4 w-4 mr-2" /> View PDF
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => printProposalPdf(buildPdfConfig(p))}>
                      <Download className="h-4 w-4 mr-2" /> Download PDF
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onDuplicate(p)}>
                      <Copy className="h-4 w-4 mr-2" /> Duplicate
                    </DropdownMenuItem>
                    {onEdit && (p.status === 'draft' || p.status === 'sent') && (
                      <DropdownMenuItem onClick={() => onEdit(p)}>
                        <Pencil className="h-4 w-4 mr-2" /> Edit Proposal
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    {p.status === 'draft' && (
                      <DropdownMenuItem onClick={() => onStatusChange(p.id, 'sent')}>
                        <Send className="h-4 w-4 mr-2" /> Mark as Sent
                      </DropdownMenuItem>
                    )}
                    {(p.status === 'draft' || p.status === 'sent') && (
                      <>
                        <DropdownMenuItem onClick={() => onStatusChange(p.id, 'accepted')}>
                          <CheckCircle className="h-4 w-4 mr-2 text-green-600" /> Mark as Accepted
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onStatusChange(p.id, 'rejected')}>
                          <XCircle className="h-4 w-4 mr-2 text-destructive" /> Mark as Rejected
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleShare(p, 'email')}>
                      <Share2 className="h-4 w-4 mr-2" /> Share via Email
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleShare(p, 'whatsapp')}>
                      <MessageCircle className="h-4 w-4 mr-2" /> Share via WhatsApp
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => onDelete(p.id)} className="text-destructive focus:text-destructive">
                      <Trash2 className="h-4 w-4 mr-2" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};

export default ProposalTable;
