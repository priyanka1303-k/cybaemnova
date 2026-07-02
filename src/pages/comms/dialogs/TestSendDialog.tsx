import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { applyMergeTags, MERGE_TAGS } from '@/lib/comms/mergeTags';
import { sanitizeEmailHtml, lintEmailHtml } from '@/lib/comms/sanitizeHtml';
import { Send } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  subject: string;
  fromName: string;
  html: string;
  sampleData: Record<string, string>;
}

export default function TestSendDialog({ open, onOpenChange, subject, fromName, html, sampleData }: Props) {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email || '');
  const [name, setName] = useState('');
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const merged = { ...sampleData, ...overrides };

  const send = async () => {
    if (!tenant?.id) return toast.error('No active tenant');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast.error('Enter a valid email');

    const report = lintEmailHtml(html);
    if (!report.ok) return toast.error(report.errors.join(' '));

    const finalHtml = applyMergeTags(sanitizeEmailHtml(html), merged);
    const finalSubject = applyMergeTags(subject, merged);

    setSending(true);
    try {
      const { error } = await supabase.from('email_queue').insert({
        tenant_id: tenant.id,
        email_type: 'campaign_test',
        recipient_email: email,
        recipient_name: name || null,
        subject: `[TEST] ${finalSubject}`,
        html_body: finalHtml,
        from_name: fromName || null,
        priority: 1,
        status: 'queued',
        metadata: { test_send: true, sample_data: merged },
        created_by: user?.id,
      });
      if (error) throw error;
      toast.success(`Test email queued to ${email}`);
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || 'Failed to queue test email');
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Send test email</DialogTitle>
          <DialogDescription>
            Preview this campaign in a real inbox. Merge tags use the sample values below.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label className="text-xs">Recipient email</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
          </div>
          <div>
            <Label className="text-xs">Recipient name (optional)</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div>
            <Label className="text-xs">Sample merge data</Label>
            <div className="grid grid-cols-2 gap-2 mt-1 max-h-56 overflow-y-auto rounded-md border border-border p-2 bg-muted/20">
              {MERGE_TAGS.map((t) => (
                <div key={t.key}>
                  <Label className="text-[10px] text-muted-foreground">{`{{${t.key}}}`}</Label>
                  <Input
                    className="h-7 text-xs"
                    value={overrides[t.key] ?? sampleData[t.key] ?? t.sample}
                    onChange={(e) => setOverrides((o) => ({ ...o, [t.key]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={send} disabled={sending}>
            <Send className="h-3.5 w-3.5 mr-1.5" />{sending ? 'Queuing…' : 'Send test'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
