import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { FileText, Loader2, Send, Eye, Globe, Lock, AlertCircle } from 'lucide-react';
import { useInvoices } from '@/hooks/useInvoices';
import { useUsers } from '@/hooks/useUsers';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency, formatDate } from '@/lib/formatters';

interface InvoiceDialogProps {
  closure: {
    id: string;
    business_name: string;
    amount: number;
    client_email?: string;
  };
  trigger?: React.ReactNode;
}

const InvoiceDialog: React.FC<InvoiceDialogProps> = ({ closure, trigger }) => {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(closure.amount.toString());
  const [taxAmount, setTaxAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [shareWithClient, setShareWithClient] = useState(false);
  const [invoiceOwnerId, setInvoiceOwnerId] = useState('');
  const { invoices, isLoading, createInvoice, markAsSent } = useInvoices(closure.id);
  const { users } = useUsers();
  const { toast } = useToast();

  const handleCreate = async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      
      await createInvoice.mutateAsync({
        closure_id: closure.id,
        amount: parseInt(amount),
        tax_amount: parseInt(taxAmount) || 0,
        due_date: dueDate || undefined,
        notes: notes || undefined,
      });

      // Update invoice with sharing settings
      if (invoiceOwnerId || !shareWithClient) {
        const { data: latestInvoice } = await supabase
          .from('invoices')
          .select('id')
          .eq('closure_id', closure.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (latestInvoice) {
          await supabase
            .from('invoices')
            .update({
              share_with_client: shareWithClient,
              invoice_owner_id: invoiceOwnerId || userData?.user?.id,
              internal_notes: internalNotes || null,
            })
            .eq('id', latestInvoice.id);

          // Log audit
          await supabase.from('invoice_audit_log').insert({
            invoice_id: latestInvoice.id,
            action_type: 'created',
            action_by: userData?.user?.id,
            new_values: {
              amount: parseInt(amount),
              share_with_client: shareWithClient,
              invoice_owner_id: invoiceOwnerId,
            },
          });
        }
      }

      setOpen(false);
      resetForm();
    } catch (error) {
      // Error handled by hook
    }
  };

  const resetForm = () => {
    setAmount(closure.amount.toString());
    setTaxAmount('0');
    setNotes('');
    setInternalNotes('');
    setDueDate('');
    setShareWithClient(false);
    setInvoiceOwnerId('');
  };

  const handleSendInvoice = async (invoiceId: string) => {
    // Check if sharing is allowed
    const invoice = invoices.find(i => i.id === invoiceId);
    if (!invoice) return;

    // Check share_with_client flag
    const { data: invoiceData } = await supabase
      .from('invoices')
      .select('share_with_client')
      .eq('id', invoiceId)
      .single();

    if (!invoiceData?.share_with_client) {
      toast({ 
        title: 'Sharing not allowed', 
        description: 'Please enable "Share with Client" before sending', 
        variant: 'destructive' 
      });
      return;
    }

    if (!closure.client_email) {
      toast({ title: 'No email address', description: 'Client email is required', variant: 'destructive' });
      return;
    }

    try {
      // Send email with invoice
      await supabase.functions.invoke('send-email', {
        body: {
          to: closure.client_email,
          subject: `Invoice #${invoice.invoice_number} from Cybaem Tech`,
          html: `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
              <h2>Invoice #${invoice.invoice_number}</h2>
              <p>Dear ${closure.business_name},</p>
              <p>Please find your invoice details below:</p>
              <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <tr>
                  <td style="padding: 10px; border: 1px solid #ddd;">Amount</td>
                  <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">₹${invoice.amount.toLocaleString()}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border: 1px solid #ddd;">Tax (GST)</td>
                  <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">₹${invoice.tax_amount.toLocaleString()}</td>
                </tr>
                <tr style="font-weight: bold;">
                  <td style="padding: 10px; border: 1px solid #ddd;">Total</td>
                  <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">₹${invoice.total_amount.toLocaleString()}</td>
                </tr>
              </table>
              ${invoice.due_date ? `<p>Due Date: ${new Date(invoice.due_date).toLocaleDateString()}</p>` : ''}
              ${invoice.notes ? `<p>Notes: ${invoice.notes}</p>` : ''}
              <p>Thank you for your business!</p>
            </div>
          `,
          closure_id: closure.id,
          email_type: 'invoice',
        },
      });

      // Mark as sent and update shared status
      await supabase
        .from('invoices')
        .update({
          status: 'sent',
          sent_at: new Date().toISOString(),
          shared_at: new Date().toISOString(),
          shared_via: 'email',
        })
        .eq('id', invoiceId);

      // Log audit
      const { data: userData } = await supabase.auth.getUser();
      await supabase.from('invoice_audit_log').insert({
        invoice_id: invoiceId,
        action_type: 'sent',
        action_by: userData?.user?.id,
        notes: `Invoice sent to ${closure.client_email}`,
      });

      await markAsSent.mutateAsync(invoiceId);
      toast({ title: 'Invoice sent successfully' });
    } catch (error: any) {
      toast({ title: 'Failed to send invoice', description: error.message, variant: 'destructive' });
    }
  };

  const toggleShareStatus = async (invoiceId: string, currentStatus: boolean) => {
    try {
      await supabase
        .from('invoices')
        .update({ share_with_client: !currentStatus })
        .eq('id', invoiceId);

      const { data: userData } = await supabase.auth.getUser();
      await supabase.from('invoice_audit_log').insert({
        invoice_id: invoiceId,
        action_type: 'updated',
        action_by: userData?.user?.id,
        new_values: { share_with_client: !currentStatus },
        notes: `Sharing ${!currentStatus ? 'enabled' : 'disabled'}`,
      });

      toast({ title: `Sharing ${!currentStatus ? 'enabled' : 'disabled'}` });
    } catch (error: any) {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
    }
  };

  const syncToZoho = async (invoiceId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('zoho-sync', {
        body: {
          action: 'create_invoice',
          closure_id: closure.id,
          invoice_id: invoiceId,
        },
      });

      if (error) throw error;

      if (data.success) {
        toast({ 
          title: data.demo ? 'Zoho Demo Mode' : 'Synced to Zoho Books',
          description: data.demo ? 'Configure Zoho API keys for live sync' : `Invoice synced: ${data.invoice_number}`,
        });
      }
    } catch (error: any) {
      toast({ title: 'Sync failed', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" variant="outline" className="gap-2">
            <FileText className="w-4 h-4" />
            Invoice
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Invoices - {closure.business_name}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Existing Invoices */}
          {invoices.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-medium">Existing Invoices</h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {invoices.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">Invoice #{inv.invoice_number}</span>
                        <Badge variant="outline" className="text-xs">
                          {inv.status}
                        </Badge>
                        {(inv as any).share_with_client ? (
                          <Badge variant="outline" className="text-xs text-green-600 border-green-300">
                            <Globe className="w-3 h-3 mr-1" />
                            Shareable
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs text-orange-600 border-orange-300">
                            <Lock className="w-3 h-3 mr-1" />
                            Internal
                          </Badge>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {formatCurrency(inv.total_amount)}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => toggleShareStatus(inv.id, (inv as any).share_with_client || false)}
                      >
                        {(inv as any).share_with_client ? <Lock className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                      </Button>
                      {inv.status === 'draft' && (inv as any).share_with_client && (
                        <Button size="sm" variant="outline" onClick={() => handleSendInvoice(inv.id)}>
                          <Send className="w-3 h-3 mr-1" />
                          Send
                        </Button>
                      )}
                      {inv.zoho_sync_status !== 'synced' && (
                        <Button size="sm" variant="ghost" onClick={() => syncToZoho(inv.id)}>
                          Sync Zoho
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Create New Invoice */}
          <div className="border-t pt-4 space-y-4">
            <h4 className="font-medium">Create New Invoice</h4>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Tax (GST)</Label>
                <Input
                  type="number"
                  value={taxAmount}
                  onChange={(e) => setTaxAmount(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Invoice Owner</Label>
                <Select value={invoiceOwnerId} onValueChange={setInvoiceOwnerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Assign to..." />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.full_name || user.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes (visible to client)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional notes..."
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label>Internal Notes (not visible to client)</Label>
              <Textarea
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="Internal notes..."
                rows={2}
              />
            </div>

            {/* Share Control - CRITICAL */}
            <div className="flex items-center justify-between p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
              <div>
                <Label className="text-base font-medium">Share with Client?</Label>
                <p className="text-sm text-muted-foreground">
                  If disabled, invoice remains internal only
                </p>
              </div>
              <Switch
                checked={shareWithClient}
                onCheckedChange={setShareWithClient}
              />
            </div>

            {!shareWithClient && (
              <div className="flex items-start gap-2 p-3 bg-muted border rounded-lg">
                <AlertCircle className="w-4 h-4 text-muted-foreground mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  Invoice will be created but NOT shared with the client until you explicitly enable sharing.
                </p>
              </div>
            )}

            <div className="bg-muted p-3 rounded-lg">
              <div className="flex justify-between font-medium">
                <span>Total Amount</span>
                <span>{formatCurrency((parseInt(amount) || 0) + (parseInt(taxAmount) || 0))}</span>
              </div>
            </div>

            <Button 
              className="w-full" 
              onClick={handleCreate}
              disabled={createInvoice.isPending}
            >
              {createInvoice.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <FileText className="w-4 h-4 mr-2" />
              )}
              Create Invoice
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default InvoiceDialog;
