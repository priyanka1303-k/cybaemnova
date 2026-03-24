import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, Cookie, Mail, FileText, Clock, CheckCircle2, AlertCircle, Download } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { getCookieConsent } from './CookieConsentBanner';
import { logDPDPAction } from '@/lib/dpdpAudit';
import { CURRENT_CONSENT_VERSION } from '@/components/auth/DPDPConsentDialog';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';

const PrivacyDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [consentStatus, setConsentStatus] = useState<any>(null);
  const [emailPrefs, setEmailPrefs] = useState({
    product_updates: true,
    security_alerts: true,
    marketing_emails: false,
    weekly_digest: true,
  });
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingEmail, setSavingEmail] = useState(false);

  const cookiePrefs = getCookieConsent();

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [consentRes, emailRes, auditRes] = await Promise.all([
        (supabase as any).from('user_consent_logs')
          .select('*')
          .eq('user_id', user.id)
          .eq('consent_version', CURRENT_CONSENT_VERSION)
          .order('accepted_at', { ascending: false })
          .limit(1),
        (supabase as any).from('user_email_preferences')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle(),
        (supabase as any).from('dpdp_audit_logs')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      if (consentRes.data?.[0]) setConsentStatus(consentRes.data[0]);
      if (emailRes.data) {
        setEmailPrefs({
          product_updates: emailRes.data.product_updates,
          security_alerts: emailRes.data.security_alerts,
          marketing_emails: emailRes.data.marketing_emails,
          weekly_digest: emailRes.data.weekly_digest,
        });
      }
      if (auditRes.data) setAuditLogs(auditRes.data);
      setLoading(false);
    };
    load();
  }, [user]);

  const saveEmailPrefs = async () => {
    if (!user) return;
    setSavingEmail(true);
    const { error } = await (supabase as any).from('user_email_preferences')
      .upsert({ user_id: user.id, ...emailPrefs, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    setSavingEmail(false);

    if (error) {
      toast({ title: 'Error', description: 'Failed to save preferences', variant: 'destructive' });
    } else {
      toast({ title: 'Saved', description: 'Email preferences updated' });
      logDPDPAction('privacy', 'email_prefs_updated', 'User updated email preferences', emailPrefs);
    }
  };

  const handleDataExport = async () => {
    toast({ title: 'Export Started', description: 'Your data export is being prepared...' });
    logDPDPAction('export', 'data_export_requested', 'User requested personal data export');
  };

  const categoryIcon = (cat: string) => {
    switch (cat) {
      case 'login': return <Clock className="w-3 h-3" />;
      case 'consent': return <CheckCircle2 className="w-3 h-3" />;
      case 'cookie': return <Cookie className="w-3 h-3" />;
      case 'data_change': return <FileText className="w-3 h-3" />;
      default: return <Shield className="w-3 h-3" />;
    }
  };

  if (loading) return <div className="animate-pulse h-96" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Shield className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-semibold">Privacy & Data Protection</h2>
        <Badge variant="outline" className="text-[10px]">DPDP Act 2023</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Consent Status */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              Consent Status
            </CardTitle>
            <CardDescription className="text-xs">Your DPDP Act consent record</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Terms & Privacy</span>
              {consentStatus?.accepted ? (
                <Badge className="bg-green-100 text-green-800 text-[10px]">Accepted</Badge>
              ) : (
                <Badge variant="destructive" className="text-[10px]">Pending</Badge>
              )}
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Version</span>
              <span className="font-mono">{consentStatus?.consent_version ?? 'N/A'}</span>
            </div>
            {consentStatus?.accepted_at && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Accepted on</span>
                <span>{format(new Date(consentStatus.accepted_at), 'dd MMM yyyy, HH:mm')}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cookie Settings */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Cookie className="w-4 h-4 text-primary" />
              Cookie Preferences
            </CardTitle>
            <CardDescription className="text-xs">Current cookie consent settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Essential</span>
              <Badge className="bg-green-100 text-green-800 text-[10px]">Always On</Badge>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Analytics</span>
              <Badge variant={cookiePrefs?.analytics ? 'default' : 'secondary'} className="text-[10px]">
                {cookiePrefs?.analytics ? 'Enabled' : 'Disabled'}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Marketing</span>
              <Badge variant={cookiePrefs?.marketing ? 'default' : 'secondary'} className="text-[10px]">
                {cookiePrefs?.marketing ? 'Enabled' : 'Disabled'}
              </Badge>
            </div>
            {cookiePrefs?.consentedAt && (
              <p className="text-[10px] text-muted-foreground">
                Last updated: {format(new Date(cookiePrefs.consentedAt), 'dd MMM yyyy')}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Email Preferences */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Mail className="w-4 h-4 text-primary" />
              Email Preferences
            </CardTitle>
            <CardDescription className="text-xs">Manage what emails you receive</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { key: 'product_updates', label: 'Product Updates', desc: 'New features and improvements' },
                { key: 'security_alerts', label: 'Security Alerts', desc: 'Account security notifications' },
                { key: 'marketing_emails', label: 'Marketing Emails', desc: 'Promotions and offers' },
                { key: 'weekly_digest', label: 'Weekly Digest', desc: 'Weekly activity summary' },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="text-xs font-medium">{item.label}</p>
                    <p className="text-[10px] text-muted-foreground">{item.desc}</p>
                  </div>
                  <Switch
                    checked={(emailPrefs as any)[item.key]}
                    onCheckedChange={(v) => setEmailPrefs({ ...emailPrefs, [item.key]: v })}
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-4">
              <Button size="sm" onClick={saveEmailPrefs} disabled={savingEmail}>
                {savingEmail ? 'Saving...' : 'Save Preferences'}
              </Button>
              <Button size="sm" variant="outline" onClick={handleDataExport}>
                <Download className="w-3 h-3 mr-1" /> Export My Data
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Audit Logs */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Privacy Audit Log
            </CardTitle>
            <CardDescription className="text-xs">Recent privacy-related actions on your account</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px]">
              {auditLogs.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-8">No audit logs yet</p>
              ) : (
                <div className="space-y-2">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="flex items-start gap-2 text-xs border-b pb-2 last:border-0">
                      <div className="mt-0.5 text-muted-foreground">{categoryIcon(log.action_category)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[9px] shrink-0">{log.action_category}</Badge>
                          <span className="font-medium truncate">{log.action_type}</span>
                        </div>
                        <p className="text-muted-foreground truncate">{log.description}</p>
                      </div>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {format(new Date(log.created_at), 'dd MMM HH:mm')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PrivacyDashboard;
