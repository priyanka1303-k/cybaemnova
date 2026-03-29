import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save, Settings2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface EmailGeneralConfigProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
}

interface GeneralEmailSettings {
  id: string;
  default_provider: string;
  email_signature: string;
  reply_to_email: string;
  daily_send_limit: number;
  track_opens: boolean;
  track_clicks: boolean;
  add_unsubscribe_header: boolean;
  bounce_handling: boolean;
  retry_failed_count: number;
  is_enabled: boolean;
}

const DEFAULT: GeneralEmailSettings = {
  id: '',
  default_provider: 'smtp',
  email_signature: '',
  reply_to_email: '',
  daily_send_limit: 500,
  track_opens: true,
  track_clicks: true,
  add_unsubscribe_header: true,
  bounce_handling: true,
  retry_failed_count: 3,
  is_enabled: true,
};

const EmailGeneralConfig: React.FC<EmailGeneralConfigProps> = ({ open, onOpenChange, onSave }) => {
  const [formData, setFormData] = useState<GeneralEmailSettings>({ ...DEFAULT });
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (open) fetchSettings();
  }, [open]);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('integration_settings')
        .select('*')
        .eq('integration_name', 'email_general')
        .maybeSingle();
      if (error) throw error;
      if (data) {
        const s = (data.settings || {}) as Record<string, unknown>;
        setFormData({
          id: data.id,
          default_provider: (s.default_provider as string) || 'smtp',
          email_signature: (s.email_signature as string) || '',
          reply_to_email: (s.reply_to_email as string) || '',
          daily_send_limit: (s.daily_send_limit as number) || 500,
          track_opens: (s.track_opens as boolean) ?? true,
          track_clicks: (s.track_clicks as boolean) ?? true,
          add_unsubscribe_header: (s.add_unsubscribe_header as boolean) ?? true,
          bounce_handling: (s.bounce_handling as boolean) ?? true,
          retry_failed_count: (s.retry_failed_count as number) || 3,
          is_enabled: data.is_enabled ?? true,
        });
      }
    } catch (err) {
      console.error('Error fetching general email settings:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        integration_name: 'email_general',
        provider_type: 'email',
        is_enabled: formData.is_enabled,
        settings: {
          default_provider: formData.default_provider,
          email_signature: formData.email_signature,
          reply_to_email: formData.reply_to_email,
          daily_send_limit: formData.daily_send_limit,
          track_opens: formData.track_opens,
          track_clicks: formData.track_clicks,
          add_unsubscribe_header: formData.add_unsubscribe_header,
          bounce_handling: formData.bounce_handling,
          retry_failed_count: formData.retry_failed_count,
        },
        updated_at: new Date().toISOString(),
      };

      if (formData.id) {
        const { error } = await supabase.from('integration_settings').update(payload).eq('id', formData.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('integration_settings').insert(payload);
        if (error) throw error;
      }

      toast({ title: 'General Email Settings Saved' });
      onSave();
      onOpenChange(false);
    } catch (err) {
      console.error('Error saving general email settings:', err);
      toast({ title: 'Error', description: 'Failed to save settings.', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            General Email Settings
          </DialogTitle>
          <DialogDescription>
            Global email delivery, tracking, and compliance settings.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Default provider */}
          <div className="space-y-2">
            <Label>Default Email Provider</Label>
            <Select value={formData.default_provider} onValueChange={(v) => setFormData({ ...formData, default_provider: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="smtp">SMTP</SelectItem>
                <SelectItem value="gmail">Gmail (OAuth)</SelectItem>
                <SelectItem value="outlook">Outlook (OAuth)</SelectItem>
                <SelectItem value="office365">Office 365 (Graph API)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Reply-to */}
          <div className="space-y-2">
            <Label>Default Reply-To Email</Label>
            <Input
              type="email"
              value={formData.reply_to_email}
              onChange={(e) => setFormData({ ...formData, reply_to_email: e.target.value })}
              placeholder="reply@company.com"
            />
          </div>

          {/* Daily limit */}
          <div className="space-y-2">
            <Label>Daily Send Limit</Label>
            <Input
              type="number"
              value={formData.daily_send_limit}
              onChange={(e) => setFormData({ ...formData, daily_send_limit: parseInt(e.target.value) || 500 })}
            />
            <p className="text-xs text-muted-foreground">Max emails per day across all providers</p>
          </div>

          {/* Retry count */}
          <div className="space-y-2">
            <Label>Retry Failed Emails</Label>
            <Select value={String(formData.retry_failed_count)} onValueChange={(v) => setFormData({ ...formData, retry_failed_count: parseInt(v) })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="0">No retries</SelectItem>
                <SelectItem value="1">1 retry</SelectItem>
                <SelectItem value="3">3 retries</SelectItem>
                <SelectItem value="5">5 retries</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tracking & compliance toggles */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Tracking & Compliance</Label>
            {[
              { key: 'track_opens', label: 'Track Email Opens', desc: 'Know when recipients open emails' },
              { key: 'track_clicks', label: 'Track Link Clicks', desc: 'Monitor click-through rates' },
              { key: 'add_unsubscribe_header', label: 'Add Unsubscribe Header', desc: 'CAN-SPAM / GDPR compliance' },
              { key: 'bounce_handling', label: 'Bounce Handling', desc: 'Auto-suppress bounced addresses' },
            ].map(opt => (
              <div key={opt.key} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <Label>{opt.label}</Label>
                  <p className="text-xs text-muted-foreground">{opt.desc}</p>
                </div>
                <Switch
                  checked={(formData as any)[opt.key]}
                  onCheckedChange={(checked) => setFormData({ ...formData, [opt.key]: checked })}
                />
              </div>
            ))}
          </div>

          {/* Signature */}
          <div className="space-y-2">
            <Label>Default Email Signature (HTML)</Label>
            <textarea
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              value={formData.email_signature}
              onChange={(e) => setFormData({ ...formData, email_signature: e.target.value })}
              placeholder="<p>Best Regards,<br/>Your Company</p>"
            />
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Save Settings
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EmailGeneralConfig;
