import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  Loader2,
  AlertTriangle,
  Building2,
  Calendar,
  DollarSign,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatDate } from '@/lib/formatters';

interface AcceptanceData {
  id: string;
  status: string;
  client_name: string | null;
  client_email: string | null;
  token_expires_at: string;
  quotation: {
    formatted_number: string;
    business_name: string;
    total_amount: number;
    currency: string;
    valid_till: string | null;
    subject: string | null;
    line_items: any[];
  } | null;
}

const ClientAcceptQuotation: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState<AcceptanceData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<'approved' | 'rejected' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [comments, setComments] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchAcceptance = async () => {
      if (!token) {
        setError('Invalid acceptance link');
        setLoading(false);
        return;
      }

      try {
        const { data: acceptanceData, error: fetchError } = await supabase
          .from('quotation_acceptances')
          .select(`
            id,
            status,
            client_name,
            client_email,
            token_expires_at,
            quotation:quotations(
              formatted_number,
              business_name,
              total_amount,
              currency,
              valid_till,
              subject,
              line_items
            )
          `)
          .eq('acceptance_token', token)
          .single();

        if (fetchError || !acceptanceData) {
          setError('This acceptance link is invalid or has expired');
          setLoading(false);
          return;
        }

        const now = new Date();
        const expiresAt = new Date(acceptanceData.token_expires_at);
        if (expiresAt < now) {
          setError('This acceptance link has expired');
          setLoading(false);
          return;
        }

        if (acceptanceData.status !== 'pending') {
          setError(`This quotation has already been ${acceptanceData.status}`);
          setLoading(false);
          return;
        }

        setData(acceptanceData as unknown as AcceptanceData);
      } catch (err) {
        setError('Failed to load quotation details');
      } finally {
        setLoading(false);
      }
    };

    fetchAcceptance();
  }, [token]);

  const handleSubmit = async () => {
    if (!data || !action) return;

    if (action === 'rejected' && !rejectionReason.trim()) {
      return;
    }

    setSubmitting(true);
    try {
      const updateData: any = {
        client_action: action,
        client_comments: comments,
        updated_at: new Date().toISOString(),
      };

      if (action === 'approved') {
        updateData.status = 'approved';
        updateData.accepted_at = new Date().toISOString();
      } else {
        updateData.status = 'rejected';
        updateData.rejected_at = new Date().toISOString();
        updateData.rejection_reason = rejectionReason;
      }

      const { error: updateError } = await supabase
        .from('quotation_acceptances')
        .update(updateData)
        .eq('id', data.id);

      if (updateError) throw updateError;

      setSuccess(true);
    } catch (err) {
      setError('Failed to submit your response. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatPrice = (amount: number, currency: string) => {
    const symbols: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED ' };
    return `${symbols[currency] || currency + ' '}${new Intl.NumberFormat('en-IN').format(amount)}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-amber-500" />
            <h2 className="text-xl font-semibold mb-2">Unable to Load</h2>
            <p className="text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            {action === 'approved' ? (
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-emerald-500" />
            ) : (
              <XCircle className="w-16 h-16 mx-auto mb-4 text-destructive" />
            )}
            <h2 className="text-2xl font-semibold mb-2">
              {action === 'approved' ? 'Quotation Accepted!' : 'Quotation Declined'}
            </h2>
            <p className="text-muted-foreground mb-4">
              {action === 'approved'
                ? 'Thank you for accepting the quotation. Our team will be in touch shortly.'
                : 'Your response has been recorded. Our team will follow up with you.'}
            </p>
            <p className="text-sm text-muted-foreground">
              Quotation: {data?.quotation?.formatted_number}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader className="text-center border-b">
            <div className="flex justify-center mb-4">
              <FileText className="w-12 h-12 text-primary" />
            </div>
            <CardTitle className="text-2xl">Quotation Review</CardTitle>
            <p className="text-muted-foreground">
              Please review and respond to this quotation
            </p>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            {/* Quotation Details */}
            <div className="grid gap-4">
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <Building2 className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Client</p>
                  <p className="font-medium">{data?.quotation?.business_name}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <FileText className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Quotation Number</p>
                  <p className="font-medium">{data?.quotation?.formatted_number}</p>
                </div>
              </div>

              {data?.quotation?.subject && (
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Subject</p>
                  <p className="font-medium">{data.quotation.subject}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <DollarSign className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Total Amount</p>
                    <p className="font-semibold text-lg">
                      {data?.quotation && formatPrice(data.quotation.total_amount, data.quotation.currency)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <Calendar className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Valid Until</p>
                    <p className="font-medium">
                      {data?.quotation?.valid_till ? formatDate(data.quotation.valid_till) : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Line Items */}
            {data?.quotation?.line_items && data.quotation.line_items.length > 0 && (
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-muted px-4 py-2 font-medium">Items</div>
                <div className="divide-y">
                  {data.quotation.line_items.map((item: any, index: number) => (
                    <div key={index} className="px-4 py-3 flex justify-between items-center">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        {item.description && (
                          <p className="text-sm text-muted-foreground">{item.description}</p>
                        )}
                      </div>
                      <p className="font-medium">
                        {formatPrice(item.total, data.quotation?.currency || 'INR')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Selection */}
            {!action && (
              <div className="grid grid-cols-2 gap-4 pt-4">
                <Button
                  size="lg"
                  className="h-20 flex-col gap-2 bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => setAction('approved')}
                >
                  <CheckCircle className="w-6 h-6" />
                  Accept Quotation
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-20 flex-col gap-2 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  onClick={() => setAction('rejected')}
                >
                  <XCircle className="w-6 h-6" />
                  Decline Quotation
                </Button>
              </div>
            )}

            {/* Approval Form */}
            {action === 'approved' && (
              <div className="space-y-4 pt-4 border-t">
                <div className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-medium">You are accepting this quotation</span>
                </div>
                <div className="space-y-2">
                  <Label>Comments (optional)</Label>
                  <Textarea
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="Any additional comments..."
                    rows={3}
                  />
                </div>
                <div className="flex gap-3">
                  <Button
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                    onClick={handleSubmit}
                    disabled={submitting}
                  >
                    {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Confirm Acceptance
                  </Button>
                  <Button variant="outline" onClick={() => setAction(null)}>
                    Back
                  </Button>
                </div>
              </div>
            )}

            {/* Rejection Form */}
            {action === 'rejected' && (
              <div className="space-y-4 pt-4 border-t">
                <div className="flex items-center gap-2 text-destructive">
                  <XCircle className="w-5 h-5" />
                  <span className="font-medium">You are declining this quotation</span>
                </div>
                <div className="space-y-2">
                  <Label>Reason for declining *</Label>
                  <Textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Please provide a reason..."
                    rows={3}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Additional comments (optional)</Label>
                  <Textarea
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="Any additional comments..."
                    rows={2}
                  />
                </div>
                <div className="flex gap-3">
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={handleSubmit}
                    disabled={submitting || !rejectionReason.trim()}
                  >
                    {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Confirm Decline
                  </Button>
                  <Button variant="outline" onClick={() => setAction(null)}>
                    Back
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          This is a secure page. Your response will be recorded and sent to the sales team.
        </p>
      </div>
    </div>
  );
};

export default ClientAcceptQuotation;
