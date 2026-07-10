import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Mail, Plus, X, Bell } from 'lucide-react';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Props {
  open: boolean;
  onClose: () => void;
  canManage: boolean;
}

const InventoryAlertSettingsDialog: React.FC<Props> = ({ open, onClose, canManage }) => {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [threshold, setThreshold] = useState(5);
  const [enabled, setEnabled] = useState(false);
  const [recipients, setRecipients] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState('');

  const q = useQuery({
    queryKey: ['inv-alert-settings', tenant?.id],
    enabled: open && !!tenant?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_alert_settings')
        .select('threshold, email_enabled, recipient_emails, last_notified_at')
        .eq('tenant_id', tenant!.id)
        .maybeSingle();
      if (error) throw error;
      return data as any;
    },
  });

  useEffect(() => {
    if (q.data) {
      setThreshold(Number(q.data.threshold) || 5);
      setEnabled(!!q.data.email_enabled);
      setRecipients(Array.isArray(q.data.recipient_emails) ? q.data.recipient_emails : []);
    } else if (open) {
      setThreshold(5);
      setEnabled(false);
      setRecipients([]);
    }
  }, [q.data, open]);

  const addEmail = () => {
    const e = newEmail.trim().toLowerCase();
    if (!EMAIL_RE.test(e)) { toast({ title: 'Invalid email', variant: 'destructive' }); return; }
    if (recipients.includes(e)) { toast({ title: 'Already added' }); return; }
    setRecipients(r => [...r, e]);
    setNewEmail('');
  };

  const removeEmail = (e: string) => setRecipients(r => r.filter(x => x !== e));

  const save = useMutation({
    mutationFn: async () => {
      if (!tenant?.id) throw new Error('Missing tenant');
      if (threshold < 0) throw new Error('Threshold must be ≥ 0');
      const payload = {
        tenant_id: tenant.id,
        threshold,
        email_enabled: enabled,
        recipient_emails: recipients,
      };
      const { error } = await supabase
        .from('inventory_alert_settings')
        .upsert(payload, { onConflict: 'tenant_id' });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inv-alert-settings'] });
      toast({ title: 'Alert settings saved' });
      onClose();
    },
    onError: (e: any) => {
      const msg = e?.code === '42501' || /row-level security/i.test(e?.message || '')
        ? 'You do not have permission to change alert settings.'
        : e?.message || 'Please try again.';
      toast({ title: 'Save failed', description: msg, variant: 'destructive' });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" /> Low-stock alerts
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <div className="text-sm font-medium">Email notifications</div>
              <div className="text-xs text-muted-foreground">Send an email when an item drops to or below the threshold.</div>
            </div>
            <Switch checked={enabled} onCheckedChange={setEnabled} disabled={!canManage} />
          </div>

          <div>
            <Label className="text-xs">Threshold</Label>
            <Input type="number" min={0} value={threshold} onChange={e => setThreshold(Number(e.target.value))} disabled={!canManage} />
            <div className="text-[11px] text-muted-foreground mt-1">Items with quantity ≤ threshold are considered low-stock.</div>
          </div>

          <div>
            <Label className="text-xs">Recipient emails</Label>
            <div className="flex gap-2 mt-1">
              <Input
                value={newEmail}
                onChange={e => setNewEmail(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addEmail(); } }}
                placeholder="ops@company.com"
                disabled={!canManage}
              />
              <Button type="button" variant="outline" onClick={addEmail} disabled={!canManage} className="gap-1">
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
            {recipients.length > 0 ? (
              <div className="flex flex-wrap gap-2 mt-2">
                {recipients.map(e => (
                  <Badge key={e} variant="secondary" className="gap-1">
                    <Mail className="h-3 w-3" />{e}
                    {canManage && (
                      <button onClick={() => removeEmail(e)} className="hover:opacity-70" aria-label={`Remove ${e}`}>
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </Badge>
                ))}
              </div>
            ) : (
              <div className="text-[11px] text-muted-foreground mt-2">No recipients added yet.</div>
            )}
          </div>

          {q.data?.last_notified_at && (
            <div className="text-[11px] text-muted-foreground">
              Last alert sent: {new Date(q.data.last_notified_at).toLocaleString()}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={() => save.mutate()} disabled={!canManage || save.isPending} className="gap-2">
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InventoryAlertSettingsDialog;
