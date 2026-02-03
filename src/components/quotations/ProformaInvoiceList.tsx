import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  FileText,
  Plus,
  MoreHorizontal,
  Send,
  Mail,
  Globe,
  Link as LinkIcon,
  CreditCard,
  User,
  Calendar,
  CheckCircle,
  Clock,
  Loader2,
} from 'lucide-react';
import { useProformaInvoices, ProformaInvoice } from '@/hooks/useProformaInvoices';
import { formatCurrency, formatDate } from '@/lib/formatters';

interface ProformaInvoiceListProps {
  quotationId?: string;
  closureId?: string;
  canCreate?: boolean;
  canCreateFromQuotation?: boolean;
}

const PAYMENT_STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-100 text-amber-700' },
  partial: { label: 'Partial', className: 'bg-blue-100 text-blue-700' },
  paid: { label: 'Paid', className: 'bg-green-100 text-green-700' },
};

const PAYMENT_LINK_TYPES = [
  { value: 'razorpay', label: 'Razorpay' },
  { value: 'stripe', label: 'Stripe' },
  { value: 'upi', label: 'UPI' },
  { value: 'custom', label: 'Custom' },
];

const ProformaInvoiceList: React.FC<ProformaInvoiceListProps> = ({
  quotationId,
  closureId,
  canCreate = true,
  canCreateFromQuotation = false,
}) => {
  const {
    proformas,
    isLoading,
    createFromQuotation,
    shareProforma,
    addPaymentLink,
    updatePaymentStatus,
  } = useProformaInvoices(quotationId, closureId);

  const [paymentLinkDialogOpen, setPaymentLinkDialogOpen] = useState(false);
  const [selectedProformaId, setSelectedProformaId] = useState<string | null>(null);
  const [paymentLink, setPaymentLink] = useState('');
  const [paymentLinkType, setPaymentLinkType] = useState<string>('razorpay');

  const handleCreateFromQuotation = async () => {
    if (quotationId) {
      await createFromQuotation.mutateAsync(quotationId);
    }
  };

  const handleShare = async (proforma: ProformaInvoice, channel: 'email' | 'portal' | 'whatsapp') => {
    await shareProforma.mutateAsync({ id: proforma.id, channel });
  };

  const openPaymentLinkDialog = (proformaId: string) => {
    setSelectedProformaId(proformaId);
    setPaymentLinkDialogOpen(true);
  };

  const handleSavePaymentLink = async () => {
    if (selectedProformaId && paymentLink) {
      await addPaymentLink.mutateAsync({
        id: selectedProformaId,
        payment_link: paymentLink,
        payment_link_type: paymentLinkType as 'razorpay' | 'stripe' | 'upi' | 'custom',
      });
      setPaymentLinkDialogOpen(false);
      setPaymentLink('');
    }
  };

  const handleUpdatePaymentStatus = async (
    proformaId: string,
    status: 'pending' | 'partial' | 'paid'
  ) => {
    await updatePaymentStatus.mutateAsync({ id: proformaId, payment_status: status });
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-muted rounded w-1/3" />
            <div className="h-20 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Proforma Invoices ({proformas.length})
          </CardTitle>
          {canCreateFromQuotation && quotationId && (
            <Button
              size="sm"
              onClick={handleCreateFromQuotation}
              disabled={createFromQuotation.isPending}
            >
              {createFromQuotation.isPending ? (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              ) : (
                <Plus className="w-4 h-4 mr-1" />
              )}
              Create from Quotation
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {proformas.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No proforma invoices yet</p>
              {canCreateFromQuotation && quotationId && (
                <Button
                  variant="link"
                  onClick={handleCreateFromQuotation}
                  disabled={createFromQuotation.isPending}
                >
                  Create from approved quotation
                </Button>
              )}
            </div>
          ) : (
            proformas.map((proforma) => (
              <div
                key={proforma.id}
                className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">PROFORMA #{proforma.proforma_number}</span>
                    <Badge className={PAYMENT_STATUS_CONFIG[proforma.payment_status]?.className}>
                      {PAYMENT_STATUS_CONFIG[proforma.payment_status]?.label}
                    </Badge>
                    {proforma.share_with_client ? (
                      <Badge variant="outline" className="text-green-600 border-green-300">
                        <Globe className="w-3 h-3 mr-1" />
                        Shared
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-600 border-amber-300">
                        Internal
                      </Badge>
                    )}
                    {proforma.payment_link && (
                      <Badge variant="outline" className="text-blue-600 border-blue-300">
                        <LinkIcon className="w-3 h-3 mr-1" />
                        Payment Link
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {formatCurrency(proforma.total_amount)}
                    </span>
                    {proforma.proforma_owner && (
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {proforma.proforma_owner.full_name}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(proforma.created_at)}
                    </span>
                  </div>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {!proforma.share_with_client && (
                      <>
                        <DropdownMenuItem onClick={() => handleShare(proforma, 'email')}>
                          <Mail className="w-4 h-4 mr-2" />
                          Share via Email
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleShare(proforma, 'portal')}>
                          <Globe className="w-4 h-4 mr-2" />
                          Share to Portal
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    <DropdownMenuItem onClick={() => openPaymentLinkDialog(proforma.id)}>
                      <CreditCard className="w-4 h-4 mr-2" />
                      {proforma.payment_link ? 'Update Payment Link' : 'Add Payment Link'}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {proforma.payment_status !== 'partial' && (
                      <DropdownMenuItem
                        onClick={() => handleUpdatePaymentStatus(proforma.id, 'partial')}
                      >
                        <Clock className="w-4 h-4 mr-2 text-blue-600" />
                        Mark as Partial
                      </DropdownMenuItem>
                    )}
                    {proforma.payment_status !== 'paid' && (
                      <DropdownMenuItem
                        onClick={() => handleUpdatePaymentStatus(proforma.id, 'paid')}
                      >
                        <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                        Mark as Paid
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog open={paymentLinkDialogOpen} onOpenChange={setPaymentLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Add Payment Link
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Payment Provider</Label>
              <Select value={paymentLinkType} onValueChange={setPaymentLinkType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_LINK_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Payment Link URL</Label>
              <Input
                value={paymentLink}
                onChange={(e) => setPaymentLink(e.target.value)}
                placeholder="https://..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentLinkDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSavePaymentLink}
              disabled={!paymentLink || addPaymentLink.isPending}
            >
              {addPaymentLink.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save Payment Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ProformaInvoiceList;