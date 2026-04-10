import React, { useState } from 'react';
import { format, addDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  ArrowLeft, Pencil, Send, Eye, Share2, Palette,
  User, Building2, Mail, Phone, MapPin, Calendar, Hash, FileText
} from 'lucide-react';
import { openProposalPdf, type ProposalPdfConfig } from '@/lib/proposalPdfGenerator';
import type { Proposal } from '@/hooks/useInvoices';
import ProposalShareDialog from './ProposalShareDialog';
import ProposalValidationPanel from './ProposalValidationPanel';
import ProposalExportMenu from './ProposalExportMenu';
import ProposalColorTheme, { type ProposalThemeColors, PRESET_THEMES } from './ProposalColorTheme';

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-muted text-muted-foreground' },
  sent: { label: 'Sent', className: 'bg-blue-500/10 text-blue-600' },
  accepted: { label: 'Accepted', className: 'bg-green-500/10 text-green-600' },
  rejected: { label: 'Rejected', className: 'bg-destructive/10 text-destructive' },
};

const CURRENCY_SYMBOLS: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED', SGD: 'S$', AUD: 'A$' };

interface ProposalDetailViewProps {
  proposal: Proposal;
  onBack: () => void;
  onEdit: (proposal: Proposal) => void;
  onStatusChange: (id: string, status: string) => void;
  companyInfo?: any;
}

const ProposalDetailView: React.FC<ProposalDetailViewProps> = ({
  proposal, onBack, onEdit, onStatusChange, companyInfo,
}) => {
  const content = proposal.content || {};
  const client = content.client || {};
  const sections = content.sections || {};
  const lineItems = content.line_items || [];
  const statusCfg = STATUS_CONFIG[proposal.status] || STATUS_CONFIG.draft;
  const sym = CURRENCY_SYMBOLS[proposal.currency] || '';
  const validTill = addDays(new Date(proposal.created_at), 30);
  const [shareOpen, setShareOpen] = useState(false);
  const [themeColors, setThemeColors] = useState<ProposalThemeColors>({
    primary: content.theme_colors?.primary || companyInfo?.brand_color || '#0A66C2',
    accent: content.theme_colors?.accent || '#DCEEFF',
    coverBg: content.theme_colors?.coverBg || '#FFFFFF',
  });
  const [themeKey, setThemeKey] = useState('navy_gold');

  const buildPdfConfig = (): ProposalPdfConfig => ({
    companyName: companyInfo?.name || 'Company',
    companyLogo: companyInfo?.logo_url || undefined,
    companyEmail: companyInfo?.email || undefined,
    companyPhone: companyInfo?.phone || undefined,
    companyAddress: companyInfo?.address || undefined,
    companyWebsite: companyInfo?.website || undefined,
    companyGst: companyInfo?.gst || undefined,
    proposalNumber: proposal.proposal_number,
    proposalTitle: proposal.title,
    createdAt: proposal.created_at,
    currency: proposal.currency || 'INR',
    amount: Number(proposal.amount),
    status: proposal.status,
    taxMode: (content.tax_mode || 'exclusive') as 'exclusive' | 'inclusive',
    taxRate: Number(content.tax_rate ?? 0),
    taxAmount: Number(content.tax_amount ?? 0),
    subtotal: Number(content.subtotal ?? proposal.amount),
    discountAmount: Number(content.discount_amount ?? 0),
    clientName: client.name || '',
    clientCompany: client.company || '',
    clientEmail: client.email || '',
    clientPhone: client.phone || '',
    clientAddress: client.address || '',
    sections: sections,
    lineItems: lineItems || [],
    primaryColor: themeColors.primary,
    accentColor: themeColors.accent,
    coverBgColor: themeColors.coverBg,
  });

  const handleShare = () => {
    setShareOpen(true);
  };

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-background shrink-0">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <div>
            <h2 className="text-base font-semibold">{proposal.title}</h2>
            <p className="text-xs text-muted-foreground">Proposal #{proposal.proposal_number}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={statusCfg.className}>{statusCfg.label}</Badge>
          {(proposal.status === 'draft' || proposal.status === 'sent') && (
            <Button variant="outline" size="sm" onClick={() => onEdit(proposal)}>
              <Pencil className="h-4 w-4 mr-1" /> Edit
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => openProposalPdf(buildPdfConfig())}>
            <Eye className="h-4 w-4 mr-1" /> Preview PDF
          </Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5">
                <Palette className="h-4 w-4" />
                <div className="w-3.5 h-3.5 rounded-sm border border-border/50" style={{ backgroundColor: themeColors.primary }} />
                Change Theme
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-3" align="end">
              <ProposalColorTheme
                themeKey={themeKey}
                colors={themeColors}
                onThemeChange={setThemeKey}
                onColorChange={setThemeColors}
              />
            </PopoverContent>
          </Popover>
          <ProposalExportMenu config={buildPdfConfig()} />
          {proposal.status === 'draft' && (
            <Button size="sm" onClick={() => onStatusChange(proposal.id, 'sent')}>
              <Send className="h-4 w-4 mr-1" /> Mark as Sent
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleShare} className="gap-1.5">
            <Share2 className="h-4 w-4" /> Share
          </Button>
        </div>
      </div>

      {/* Share Dialog */}
      <ProposalShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        proposalTitle={proposal.title}
        proposalNumber={proposal.proposal_number}
        clientName={client.name || ''}
        clientEmail={client.email || ''}
        clientPhone={client.phone || ''}
        amount={Number(proposal.amount)}
        currency={proposal.currency || 'INR'}
        companyName={companyInfo?.name || 'Company'}
      />

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="max-w-4xl mx-auto p-6 space-y-6">
          {/* Proposal Validation */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Proposal Validation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ProposalValidationPanel config={buildPdfConfig()} />
            </CardContent>
          </Card>
          {/* Meta Info */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Created</p>
                  <p className="text-sm font-medium">{format(new Date(proposal.created_at), 'dd MMM yyyy')}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Valid Till</p>
                  <p className="text-sm font-medium">{format(validTill, 'dd MMM yyyy')}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <Hash className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Currency</p>
                  <p className="text-sm font-medium">{proposal.currency || 'INR'}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <FileText className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Total Amount</p>
                  <p className="text-lg font-bold text-primary">{sym}{Number(proposal.amount).toLocaleString()}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Client Details */}
          {(client.name || client.company) && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Client Details</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                {client.name && (
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Contact Person</p>
                      <p className="text-sm font-medium">{client.name}</p>
                    </div>
                  </div>
                )}
                {client.company && (
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Company</p>
                      <p className="text-sm font-medium">{client.company}</p>
                    </div>
                  </div>
                )}
                {client.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Email</p>
                      <p className="text-sm font-medium">{client.email}</p>
                    </div>
                  </div>
                )}
                {client.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Phone</p>
                      <p className="text-sm font-medium">{client.phone}</p>
                    </div>
                  </div>
                )}
                {client.address && (
                  <div className="flex items-center gap-2 col-span-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Address</p>
                      <p className="text-sm font-medium">{client.address}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Pricing Table */}
          {lineItems.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Pricing Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-primary text-primary-foreground">
                        <th className="p-2 text-left font-medium w-10">#</th>
                        <th className="p-2 text-left font-medium">Item</th>
                        <th className="p-2 text-center font-medium w-16">Qty</th>
                        <th className="p-2 text-right font-medium w-24">Rate</th>
                        <th className="p-2 text-right font-medium w-16">Tax</th>
                        <th className="p-2 text-right font-medium w-28">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lineItems.map((item: any, i: number) => {
                        const rate = item.rate ?? item.unit_price ?? 0;
                        return (
                          <tr key={i} className={i % 2 === 0 ? 'bg-muted/30' : ''}>
                            <td className="p-2">{item.sr_no}</td>
                            <td className="p-2 font-medium">{item.item_name || '—'}</td>
                            <td className="p-2 text-center">{item.quantity}</td>
                            <td className="p-2 text-right">{sym}{rate.toLocaleString()}</td>
                            <td className="p-2 text-right">{item.tax_percent || 0}%</td>
                            <td className="p-2 text-right font-semibold">{sym}{(item.total || 0).toLocaleString()}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="mt-3 space-y-1 max-w-xs ml-auto">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">{sym}{Number(content.subtotal || 0).toLocaleString()}</span>
                  </div>
                  {Number(content.discount_amount || 0) > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Discount</span>
                      <span className="font-medium">-{sym}{Number(content.discount_amount).toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax</span>
                    <span className="font-medium">{sym}{Number(content.tax_amount || 0).toLocaleString()}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-base font-bold">
                    <span>Grand Total</span>
                    <span className="text-primary">{sym}{Number(proposal.amount).toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Content Sections */}
          {Object.entries(sections).filter(([, v]) => (v as string)?.trim()).map(([title, html]) => (
            <Card key={title}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className="text-sm text-muted-foreground leading-relaxed prose prose-sm max-w-none prose-headings:text-foreground prose-strong:text-foreground"
                  dangerouslySetInnerHTML={{ __html: html as string }}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};

export default ProposalDetailView;
