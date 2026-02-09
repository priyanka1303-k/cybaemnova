import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, Trash2, ShieldAlert, Clock, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { format, addDays } from 'date-fns';

const AccountDeletionCard: React.FC = () => {
  const { tenant, isOwner } = useTenant();
  const { toast } = useToast();
  const [confirmText, setConfirmText] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [existingRequest, setExistingRequest] = useState<any>(null);

  useEffect(() => {
    if (!tenant) return;
    supabase
      .from('tenant_deletion_requests')
      .select('*')
      .eq('tenant_id', tenant.id)
      .eq('status', 'pending')
      .maybeSingle()
      .then(({ data }) => setExistingRequest(data));
  }, [tenant]);

  const handleRequestDeletion = async () => {
    if (!tenant || confirmText !== tenant.name) return;
    setLoading(true);

    const graceDays = 30;
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return;

    const { error } = await supabase
      .from('tenant_deletion_requests')
      .insert({
        tenant_id: tenant.id,
        requested_by: user.user.id,
        reason,
        grace_period_days: graceDays,
        scheduled_purge_at: addDays(new Date(), graceDays).toISOString(),
        status: 'pending',
      });

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Deletion scheduled', description: `Account will be purged in ${graceDays} days. You can cancel before then.` });
      // Refetch
      const { data } = await supabase
        .from('tenant_deletion_requests')
        .select('*')
        .eq('tenant_id', tenant.id)
        .eq('status', 'pending')
        .maybeSingle();
      setExistingRequest(data);
    }
    setLoading(false);
  };

  const handleCancelDeletion = async () => {
    if (!existingRequest) return;
    setLoading(true);
    const { error } = await supabase
      .from('tenant_deletion_requests')
      .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
      .eq('id', existingRequest.id);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Deletion cancelled' });
      setExistingRequest(null);
    }
    setLoading(false);
  };

  if (!isOwner) return null;

  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <CardTitle className="text-destructive flex items-center gap-2">
          <ShieldAlert className="h-5 w-5" /> Account Deletion
        </CardTitle>
        <CardDescription>Permanently delete your organization and all data</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {existingRequest ? (
          <div className="space-y-4">
            <Alert variant="destructive">
              <Clock className="h-4 w-4" />
              <AlertTitle>Deletion Scheduled</AlertTitle>
              <AlertDescription>
                Your account is scheduled for permanent deletion on{' '}
                <strong>{format(new Date(existingRequest.scheduled_purge_at), 'MMMM d, yyyy')}</strong>.
                All data will be permanently removed after this date.
              </AlertDescription>
            </Alert>
            <Button variant="outline" onClick={handleCancelDeletion} disabled={loading}>
              <XCircle className="h-4 w-4 mr-2" /> Cancel Deletion Request
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Warning: This action is irreversible</AlertTitle>
              <AlertDescription>
                Deleting your account will permanently remove all data including leads, deals,
                quotations, users, and audit logs after a 30-day grace period.
                We strongly recommend exporting your data before proceeding.
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label>Reason for leaving (optional)</Label>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Let us know why you're leaving..."
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label>Type your company name <strong>"{tenant?.name}"</strong> to confirm</Label>
              <Input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="Company name"
              />
            </div>

            <Button
              variant="destructive"
              onClick={handleRequestDeletion}
              disabled={loading || confirmText !== tenant?.name}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {loading ? 'Processing...' : 'Request Account Deletion'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AccountDeletionCard;
