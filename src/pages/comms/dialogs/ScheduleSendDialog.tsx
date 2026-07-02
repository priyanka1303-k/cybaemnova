import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { applyMergeTags } from '@/lib/comms/mergeTags';
import { sanitizeEmailHtml, lintEmailHtml } from '@/lib/comms/sanitizeHtml';
import { CalendarClock, Send, Users } from 'lucide-react';

interface Recipient {
  id: string;
  lead_name: string | null;
  email: string;
  company_name: string | null;
  designation: string | null;
  phone: string | null;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  subject: string;
  fromName: string;
  html: string;
  campaignId?: string | null;
}

export default function ScheduleSendDialog({ open, onOpenChange, subject, fromName, html, campaignId }: Props) {
  const { tenant } = useTenant();
  const { user } = useAuth();

  const [templates, setTemplates] = useState<{ id: string; name: string; subject: string | null; body: string }[]>([]);
  const [templateId, setTemplateId] = useState<string>('__current__');
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [schedule, setSchedule] = useState<'now' | 'later'>('now');
  const [when, setWhen] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open || !tenant?.id) return;
    (async () => {
      const [leads, tpls] = await Promise.all([
        supabase.from('marketing_leads').select('id, lead_name, email, company_name, designation, phone').eq('tenant_id', tenant.id).eq('is_deleted', false).not('email', 'is', null).limit(500),
        supabase.from('message_templates').select('id, name, subject, body').eq('tenant_id', tenant.id).limit(100),
      ]);
      setRecipients((leads.data || []) as any);
      setTemplates((tpls.data || []) as any);
    })();
  }, [open, tenant?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return recipients;
    return recipients.filter(
      (r) => r.email.toLowerCase().includes(q) || (r.lead_name || '').toLowerCase().includes(q) || (r.company_name || '').toLowerCase().includes(q),
    );
  }, [recipients, search]);

  const selectedIds = Object.keys(selected).filter((k) => selected[k]);
  const allVisibleSelected = filtered.length > 0 && filtered.every((r) => selected[r.id]);

  const toggleAll = () => {
    const next = { ...selected };
    filtered.forEach((r) => (next[r.id] = !allVisibleSelected));
    setSelected(next);
  };

  const submit = async () => {
    if (!tenant?.id) return toast.error('No active tenant');
    if (selectedIds.length === 0) return toast.error('Select at least one recipient');

    const activeTpl = templates.find((t) => t.id === templateId);
    const sourceSubject = activeTpl?.subject || subject;
    const sourceHtml = activeTpl?.body || html;

    const report = lintEmailHtml(sourceHtml);
    if (!report.ok) return toast.error(report.errors.join(' '));

    let scheduledAt: string | null = null;
    if (schedule === 'later') {
      if (!when) return toast.error('Pick a schedule time');
      const t = new Date(when);
      if (isNaN(t.getTime()) || t.getTime() <= Date.now()) return toast.error('Schedule must be a future time');
      scheduledAt = t.toISOString();
    }

    setSending(true);
    try {
      const rows = recipients
        .filter((r) => selected[r.id])
        .map((r) => {
          const data: Record<string, string> = {
            first_name: (r.lead_name || '').split(' ')[0] || '',
            last_name: (r.lead_name || '').split(' ').slice(1).join(' '),
            full_name: r.lead_name || '',
            email: r.email,
            company: r.company_name || '',
            designation: r.designation || '',
            phone: r.phone || '',
          };
          return {
            tenant_id: tenant.id,
            email_type: 'campaign',
            recipient_email: r.email,
            recipient_name: r.lead_name,
            subject: applyMergeTags(sourceSubject, data),
            html_body: applyMergeTags(sanitizeEmailHtml(sourceHtml), data),
            from_name: fromName || null,
            priority: 3,
            status: 'queued' as const,
            next_retry_at: scheduledAt,
            lead_id: r.id,
            metadata: {
              campaign_id: campaignId || null,
              scheduled_at: scheduledAt,
              template_id: activeTpl?.id || null,
              merge_data: data,
            },
            created_by: user?.id,
          };
        });

      // Batch insert (Supabase handles multi-row insert natively)
      const { error } = await supabase.from('email_queue').insert(rows);
      if (error) throw error;

      toast.success(
        scheduledAt
          ? `${rows.length} emails scheduled for ${new Date(scheduledAt).toLocaleString()}`
          : `${rows.length} emails queued for immediate send`,
      );
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || 'Failed to queue campaign');
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Send campaign</DialogTitle>
          <DialogDescription>
            Choose recipients, pick a template, and send now or schedule for later. Emails are queued into the delivery pipeline.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left: config */}
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Template source</Label>
              <Select value={templateId} onValueChange={setTemplateId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__current__">Use current builder content</SelectItem>
                  {templates.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Schedule</Label>
              <div className="flex gap-2 mt-1">
                <Button size="sm" variant={schedule === 'now' ? 'default' : 'outline'} onClick={() => setSchedule('now')}>
                  <Send className="h-3.5 w-3.5 mr-1.5" />Send now
                </Button>
                <Button size="sm" variant={schedule === 'later' ? 'default' : 'outline'} onClick={() => setSchedule('later')}>
                  <CalendarClock className="h-3.5 w-3.5 mr-1.5" />Schedule
                </Button>
              </div>
              {schedule === 'later' && (
                <Input type="datetime-local" className="mt-2" value={when} onChange={(e) => setWhen(e.target.value)} />
              )}
            </div>

            <div className="rounded-md border border-border p-3 bg-muted/20 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-medium"><Users className="h-3.5 w-3.5" />Summary</div>
              <div>Selected recipients: <Badge variant="secondary">{selectedIds.length}</Badge></div>
              <div>Delivery: {schedule === 'now' ? 'Immediate' : when ? new Date(when).toLocaleString() : '—'}</div>
              <div>From name: {fromName || '(default)'}</div>
            </div>
          </div>

          {/* Right: recipients */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Recipients</Label>
              <button className="text-[11px] text-primary hover:underline" onClick={toggleAll}>
                {allVisibleSelected ? 'Clear visible' : 'Select visible'}
              </button>
            </div>
            <Input placeholder="Search by name, email, company…" value={search} onChange={(e) => setSearch(e.target.value)} className="h-8" />
            <div className="rounded-md border border-border max-h-72 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="p-4 text-xs text-muted-foreground text-center">No audience contacts. Import leads first.</div>
              ) : (
                filtered.map((r) => (
                  <label key={r.id} className="flex items-center gap-2 px-2.5 py-1.5 border-b border-border/40 last:border-0 cursor-pointer hover:bg-muted/40">
                    <Checkbox checked={!!selected[r.id]} onCheckedChange={(v) => setSelected((s) => ({ ...s, [r.id]: !!v }))} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate">{r.lead_name || r.email}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{r.email}{r.company_name ? ` · ${r.company_name}` : ''}</div>
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={sending || selectedIds.length === 0}>
            {sending ? 'Queuing…' : schedule === 'now' ? `Send to ${selectedIds.length}` : `Schedule ${selectedIds.length}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
