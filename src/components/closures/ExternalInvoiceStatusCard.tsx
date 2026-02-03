import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  FileText,
  ExternalLink,
  Calendar,
  DollarSign,
  CheckCircle,
  Clock,
  AlertTriangle,
  Loader2,
  Save,
  RefreshCcw,
} from 'lucide-react';
import { useExternalInvoiceStatus, EXTERNAL_SYSTEMS, PAYMENT_STATUSES } from '@/hooks/useExternalInvoiceStatus';
import { formatCurrency, formatDate } from '@/lib/formatters';

interface ExternalInvoiceStatusCardProps {
  closureId: string;
  dealAmount?: number;
  currency?: string;
  isDeliveryRole?: boolean; // Hide amounts for delivery
}

const PAYMENT_STATUS_STYLES: Record<string, { className: string; icon: React.ReactNode }> = {
  pending: { className: 'bg-amber-100 text-amber-700', icon: <Clock className="w-3 h-3" /> },
  partial: { className: 'bg-blue-100 text-blue-700', icon: <RefreshCcw className="w-3 h-3" /> },
  paid: { className: 'bg-green-100 text-green-700', icon: <CheckCircle className="w-3 h-3" /> },
};

const ExternalInvoiceStatusCard: React.FC<ExternalInvoiceStatusCardProps> = ({
  closureId,
  dealAmount,
  currency = 'INR',
  isDeliveryRole = false,
}) => {
  const { invoiceStatus, isLoading, createOrUpdateStatus } = useExternalInvoiceStatus(closureId);

  // Form state
  const [invoiceGenerated, setInvoiceGenerated] = useState(false);
  const [externalSystem, setExternalSystem] = useState('');
  const [externalInvoiceNumber, setExternalInvoiceNumber] = useState('');
  const [externalInvoiceDate, setExternalInvoiceDate] = useState('');
  const [invoiceAmount, setInvoiceAmount] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [paymentReceived, setPaymentReceived] = useState('');
  const [lastPaymentDate, setLastPaymentDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  // Sync with existing data
  useEffect(() => {
    if (invoiceStatus) {
      setInvoiceGenerated(invoiceStatus.invoice_generated);
      setExternalSystem(invoiceStatus.external_system || '');
      setExternalInvoiceNumber(invoiceStatus.external_invoice_number || '');
      setExternalInvoiceDate(invoiceStatus.external_invoice_date || '');
      setInvoiceAmount(invoiceStatus.invoice_amount?.toString() || '');
      setPaymentStatus(invoiceStatus.payment_status || 'pending');
      setPaymentReceived(invoiceStatus.payment_received?.toString() || '');
      setLastPaymentDate(invoiceStatus.last_payment_date || '');
      setNotes(invoiceStatus.notes || '');
    }
  }, [invoiceStatus]);

  const handleSave = async () => {
    await createOrUpdateStatus.mutateAsync({
      closure_id: closureId,
      invoice_generated: invoiceGenerated,
      external_system: externalSystem || undefined,
      external_invoice_number: externalInvoiceNumber || undefined,
      external_invoice_date: externalInvoiceDate || undefined,
      invoice_amount: invoiceAmount ? parseFloat(invoiceAmount) : undefined,
      currency,
      payment_status: paymentStatus,
      payment_received: paymentReceived ? parseFloat(paymentReceived) : undefined,
      last_payment_date: lastPaymentDate || undefined,
      notes: notes || undefined,
    });
    setIsEditing(false);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // Read-only view for delivery role
  if (isDeliveryRole) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Invoice Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          {invoiceStatus?.invoice_generated ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge className={PAYMENT_STATUS_STYLES[invoiceStatus.payment_status]?.className}>
                  {PAYMENT_STATUS_STYLES[invoiceStatus.payment_status]?.icon}
                  <span className="ml-1">
                    {PAYMENT_STATUSES.find(s => s.value === invoiceStatus.payment_status)?.label}
                  </span>
                </Badge>
              </div>
              {invoiceStatus.external_invoice_number && (
                <p className="text-sm">
                  <span className="text-muted-foreground">Invoice #:</span>{' '}
                  {invoiceStatus.external_invoice_number}
                </p>
              )}
              <p className="text-xs text-muted-foreground italic">
                Financial details are hidden for your role
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground">No invoice generated yet</p>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <ExternalLink className="w-5 h-5" />
          External Invoice Status
        </CardTitle>
        {!isEditing && (
          <Button size="sm" variant="outline" onClick={() => setIsEditing(true)}>
            Update Status
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert className="bg-blue-50 border-blue-200">
          <AlertTriangle className="w-4 h-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            Invoices are created in external accounting systems (Zoho Books, QuickBooks, Tally).
            Use this section to track their status.
          </AlertDescription>
        </Alert>

        {isEditing ? (
          <div className="space-y-4">
            {/* Invoice Generated Toggle */}
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div>
                <Label className="text-base">Invoice Generated?</Label>
                <p className="text-sm text-muted-foreground">
                  Has an invoice been created in the external system?
                </p>
              </div>
              <Switch
                checked={invoiceGenerated}
                onCheckedChange={setInvoiceGenerated}
              />
            </div>

            {invoiceGenerated && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>External System</Label>
                    <Select value={externalSystem} onValueChange={setExternalSystem}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select system..." />
                      </SelectTrigger>
                      <SelectContent>
                        {EXTERNAL_SYSTEMS.map((sys) => (
                          <SelectItem key={sys.value} value={sys.value}>
                            {sys.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Invoice Number</Label>
                    <Input
                      value={externalInvoiceNumber}
                      onChange={(e) => setExternalInvoiceNumber(e.target.value)}
                      placeholder="INV-001"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      Invoice Date
                    </Label>
                    <Input
                      type="date"
                      value={externalInvoiceDate}
                      onChange={(e) => setExternalInvoiceDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1">
                      <DollarSign className="w-4 h-4" />
                      Invoice Amount
                    </Label>
                    <Input
                      type="number"
                      value={invoiceAmount}
                      onChange={(e) => setInvoiceAmount(e.target.value)}
                      placeholder={dealAmount?.toString() || '0'}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Payment Status</Label>
                    <Select value={paymentStatus} onValueChange={setPaymentStatus}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYMENT_STATUSES.map((status) => (
                          <SelectItem key={status.value} value={status.value}>
                            {status.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Payment Received</Label>
                    <Input
                      type="number"
                      value={paymentReceived}
                      onChange={(e) => setPaymentReceived(e.target.value)}
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Last Payment Date</Label>
                    <Input
                      type="date"
                      value={lastPaymentDate}
                      onChange={(e) => setLastPaymentDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Additional notes..."
                    rows={2}
                  />
                </div>
              </>
            )}

            <div className="flex gap-2">
              <Button onClick={handleSave} disabled={createOrUpdateStatus.isPending}>
                {createOrUpdateStatus.isPending && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
              <Button variant="outline" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : invoiceStatus?.invoice_generated ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge className={PAYMENT_STATUS_STYLES[invoiceStatus.payment_status]?.className}>
                {PAYMENT_STATUS_STYLES[invoiceStatus.payment_status]?.icon}
                <span className="ml-1">
                  {PAYMENT_STATUSES.find(s => s.value === invoiceStatus.payment_status)?.label}
                </span>
              </Badge>
              {invoiceStatus.external_system && (
                <Badge variant="outline">
                  {EXTERNAL_SYSTEMS.find(s => s.value === invoiceStatus.external_system)?.label}
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              {invoiceStatus.external_invoice_number && (
                <div>
                  <p className="text-muted-foreground">Invoice #</p>
                  <p className="font-medium">{invoiceStatus.external_invoice_number}</p>
                </div>
              )}
              {invoiceStatus.external_invoice_date && (
                <div>
                  <p className="text-muted-foreground">Invoice Date</p>
                  <p className="font-medium">{formatDate(invoiceStatus.external_invoice_date)}</p>
                </div>
              )}
              {invoiceStatus.invoice_amount != null && (
                <div>
                  <p className="text-muted-foreground">Invoice Amount</p>
                  <p className="font-medium">{formatCurrency(invoiceStatus.invoice_amount)}</p>
                </div>
              )}
              {invoiceStatus.payment_received > 0 && (
                <div>
                  <p className="text-muted-foreground">Received</p>
                  <p className="font-medium text-green-600">
                    {formatCurrency(invoiceStatus.payment_received)}
                  </p>
                </div>
              )}
            </div>

            {invoiceStatus.notes && (
              <p className="text-sm text-muted-foreground">{invoiceStatus.notes}</p>
            )}

            {invoiceStatus.updated_at && (
              <p className="text-xs text-muted-foreground">
                Last updated: {formatDate(invoiceStatus.updated_at)}
                {invoiceStatus.updater && ` by ${invoiceStatus.updater.full_name}`}
              </p>
            )}
          </div>
        ) : (
          <div className="text-center py-6 text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No invoice status tracked yet</p>
            <Button variant="link" onClick={() => setIsEditing(true)}>
              Add invoice status
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ExternalInvoiceStatusCard;