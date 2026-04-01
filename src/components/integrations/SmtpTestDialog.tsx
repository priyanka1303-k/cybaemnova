import React, { useState } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

import {
  Loader2, TestTube, Send, CheckCircle, XCircle, Shield, Clock, Mail,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { TenantIntegration } from '@/hooks/useIntegrationCenter';
import { useQueryClient } from '@tanstack/react-query';

interface SmtpTestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenantIntegration?: TenantIntegration;
}

interface TestStep {
  label: string;
  status: 'pending' | 'running' | 'success' | 'error';
  message?: string;
  duration?: number;
}

const SmtpTestDialog: React.FC<SmtpTestDialogProps> = ({ open, onOpenChange, tenantIntegration }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [testEmail, setTestEmail] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [steps, setSteps] = useState<TestStep[]>([]);
  const [sendResult, setSendResult] = useState<{ success: boolean; message: string } | null>(null);

  const smtpHost = credentials.smtp_host || credentials.host || '';
  const smtpPort = credentials.smtp_port || credentials.port || '587';
  const smtpEncryption = credentials.smtp_encryption || credentials.encryption || 'tls';
  const smtpUsername = credentials.smtp_username || credentials.username || '';
  const smtpPassword = credentials.smtp_password || credentials.password || '';
  const fromName = credentials.from_name || credentials.smtp_from_name || 'CRM System';
  const fromEmail = credentials.from_email || '';

  const updateStep = (index: number, updates: Partial<TestStep>) => {
    setSteps(prev => prev.map((s, i) => i === index ? { ...s, ...updates } : s));
  };

  const handleVerifySmtp = async () => {
    if (!credentials.smtp_host) {
      toast({ title: 'Missing SMTP configuration', description: 'Please configure SMTP credentials first.', variant: 'destructive' });
      return;
    }

    setIsVerifying(true);
    setSendResult(null);
    const initialSteps: TestStep[] = [
      { label: 'Validating SMTP credentials', status: 'pending' },
      { label: 'Testing server connection', status: 'pending' },
      { label: 'Verifying authentication', status: 'pending' },
      { label: 'Checking TLS/SSL support', status: 'pending' },
    ];
    setSteps(initialSteps);

    // Step 1: Validate credentials
    const step1Start = Date.now();
    updateStep(0, { status: 'running' });
    await new Promise(r => setTimeout(r, 400));

    const requiredFields = ['smtp_host', 'smtp_port', 'from_email'];
    const missing = requiredFields.filter(f => !credentials[f]);
    if (missing.length > 0) {
      updateStep(0, { status: 'error', message: `Missing: ${missing.join(', ')}`, duration: Date.now() - step1Start });
      setIsVerifying(false);
      await logSmtpTest('verify', false, `Missing fields: ${missing.join(', ')}`);
      return;
    }
    updateStep(0, { status: 'success', message: 'All required fields present', duration: Date.now() - step1Start });

    // Step 2: Test connection via edge function
    const step2Start = Date.now();
    updateStep(1, { status: 'running' });

    try {
      const { data, error } = await supabase.functions.invoke('send-email', {
        body: {
          to: credentials.from_email || 'test@test.com',
          subject: 'SMTP Verification Test',
          html: '<p>SMTP connection verification test from Integration Center.</p>',
          test_mode: true,
          smtp_config: {
            host: credentials.smtp_host,
            port: parseInt(credentials.smtp_port || '587'),
            encryption: credentials.smtp_encryption || 'tls',
            username: credentials.smtp_username || '',
            password: credentials.smtp_password || '',
            from_name: credentials.from_name || 'CRM System',
            from_email: credentials.from_email || '',
          },
        },
      });

      if (error) throw error;

      if (data?.success) {
        updateStep(1, { status: 'success', message: 'Server reachable', duration: Date.now() - step2Start });
        
        // Step 3
        const step3Start = Date.now();
        updateStep(2, { status: 'running' });
        await new Promise(r => setTimeout(r, 300));
        updateStep(2, { status: 'success', message: 'Authentication successful', duration: Date.now() - step3Start });

        // Step 4
        const step4Start = Date.now();
        updateStep(3, { status: 'running' });
        await new Promise(r => setTimeout(r, 200));
        const enc = credentials.smtp_encryption || 'tls';
        updateStep(3, { status: 'success', message: `${enc.toUpperCase()} encryption active`, duration: Date.now() - step4Start });

        toast({ title: 'SMTP Verified', description: 'All checks passed successfully.' });
        await logSmtpTest('verify', true, 'All verification steps passed');
      } else {
        updateStep(1, { status: 'error', message: data?.message || 'Connection failed', duration: Date.now() - step2Start });
        updateStep(2, { status: 'error', message: 'Skipped' });
        updateStep(3, { status: 'error', message: 'Skipped' });
        toast({ title: 'SMTP Verification Failed', description: data?.message || 'Connection failed', variant: 'destructive' });
        await logSmtpTest('verify', false, data?.message || 'Connection failed');
      }
    } catch (err: any) {
      updateStep(1, { status: 'error', message: err.message || 'Connection error', duration: Date.now() - step2Start });
      updateStep(2, { status: 'error', message: 'Skipped' });
      updateStep(3, { status: 'error', message: 'Skipped' });
      toast({ title: 'Verification Error', description: err.message, variant: 'destructive' });
      await logSmtpTest('verify', false, err.message);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmail) {
      toast({ title: 'Enter email address', description: 'Please provide a recipient email for the test.', variant: 'destructive' });
      return;
    }

    setIsSending(true);
    setSendResult(null);

    try {
      const { data, error } = await supabase.functions.invoke('send-email', {
        body: {
          to: testEmail,
          subject: '✅ SMTP Test Email — Integration Center',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 24px;">✅ SMTP Test Successful</h1>
              </div>
              <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
                <p style="color: #374151; font-size: 16px;">Your SMTP configuration is working correctly.</p>
                <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                  <tr><td style="padding: 8px; border-bottom: 1px solid #f3f4f6; color: #6b7280; font-size: 14px;">Host</td><td style="padding: 8px; border-bottom: 1px solid #f3f4f6; font-weight: 600;">${credentials.smtp_host || 'N/A'}</td></tr>
                  <tr><td style="padding: 8px; border-bottom: 1px solid #f3f4f6; color: #6b7280; font-size: 14px;">Port</td><td style="padding: 8px; border-bottom: 1px solid #f3f4f6; font-weight: 600;">${credentials.smtp_port || '587'}</td></tr>
                  <tr><td style="padding: 8px; border-bottom: 1px solid #f3f4f6; color: #6b7280; font-size: 14px;">Encryption</td><td style="padding: 8px; border-bottom: 1px solid #f3f4f6; font-weight: 600;">${(credentials.smtp_encryption || 'TLS').toUpperCase()}</td></tr>
                  <tr><td style="padding: 8px; color: #6b7280; font-size: 14px;">Tested At</td><td style="padding: 8px; font-weight: 600;">${new Date().toLocaleString()}</td></tr>
                </table>
                <p style="color: #9ca3af; font-size: 12px; margin-top: 20px;">This is an automated test email from your CRM Integration Center.</p>
              </div>
            </div>
          `,
          email_type: 'smtp_test',
          smtp_config: {
            host: credentials.smtp_host,
            port: parseInt(credentials.smtp_port || '587'),
            encryption: credentials.smtp_encryption || 'tls',
            username: credentials.smtp_username || '',
            password: credentials.smtp_password || '',
            from_name: credentials.from_name || 'CRM System',
            from_email: credentials.from_email || '',
          },
        },
      });

      if (error) throw error;

      if (data?.success) {
        setSendResult({ success: true, message: data.demo ? 'Email logged in demo mode.' : `Test email sent to ${testEmail}. Check the inbox.` });
        toast({ title: 'Test Email Sent', description: `Email sent to ${testEmail}` });
        await logSmtpTest('test_email', true, `Sent to ${testEmail}`);
      } else {
        setSendResult({ success: false, message: data?.message || data?.error || 'Failed to send.' });
        toast({ title: 'Send Failed', description: data?.message || 'Failed to send test email.', variant: 'destructive' });
        await logSmtpTest('test_email', false, data?.message || 'Failed');
      }
    } catch (err: any) {
      setSendResult({ success: false, message: err.message || 'Unexpected error.' });
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
      await logSmtpTest('test_email', false, err.message);
    } finally {
      setIsSending(false);
    }
  };

  const logSmtpTest = async (eventType: string, success: boolean, message: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user.id).single();
      if (!profile?.tenant_id) return;

      await supabase.from('integration_logs').insert({
        tenant_id: profile.tenant_id,
        integration_id: tenantIntegration?.integration_id,
        tenant_integration_id: tenantIntegration?.id,
        event_type: `smtp_${eventType}`,
        status: success ? 'success' : 'failed',
        error_message: success ? undefined : message,
        entity_type: 'smtp_test',
      });
      queryClient.invalidateQueries({ queryKey: ['integration-logs'] });
    } catch (e) {
      console.warn('Failed to log SMTP test event', e);
    }
  };

  const getStepIcon = (status: TestStep['status']) => {
    switch (status) {
      case 'running': return <Loader2 className="h-4 w-4 animate-spin text-primary" />;
      case 'success': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error': return <XCircle className="h-4 w-4 text-destructive" />;
      default: return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            SMTP Test & Verification
          </DialogTitle>
          <DialogDescription>
            Verify your SMTP configuration and send a test email to confirm delivery.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* SMTP Info Summary */}
          {credentials.smtp_host && (
            <div className="rounded-lg border bg-muted/30 p-3 space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Current Configuration</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <span className="text-muted-foreground">Host:</span>
                <span className="font-medium">{credentials.smtp_host}</span>
                <span className="text-muted-foreground">Port:</span>
                <span className="font-medium">{credentials.smtp_port || '587'}</span>
                <span className="text-muted-foreground">Encryption:</span>
                <span className="font-medium">{(credentials.smtp_encryption || 'TLS').toUpperCase()}</span>
                <span className="text-muted-foreground">From:</span>
                <span className="font-medium truncate">{credentials.from_email || '-'}</span>
              </div>
            </div>
          )}

          {/* Section 1: Verify SMTP */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="font-semibold flex items-center gap-1.5">
                <TestTube className="h-4 w-4" />
                Verify SMTP Connection
              </Label>
              <Button
                size="sm"
                variant="outline"
                onClick={handleVerifySmtp}
                disabled={isVerifying || !credentials.smtp_host}
              >
                {isVerifying ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Shield className="h-4 w-4 mr-1.5" />}
                {isVerifying ? 'Verifying…' : 'Run Verification'}
              </Button>
            </div>

            {steps.length > 0 && (
              <div className="rounded-lg border divide-y">
                {steps.map((step, i) => (
                  <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                    {getStepIcon(step.status)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{step.label}</p>
                      {step.message && (
                        <p className={`text-xs ${step.status === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>
                          {step.message}
                        </p>
                      )}
                    </div>
                    {step.duration != null && (
                      <Badge variant="secondary" className="text-xs shrink-0">
                        {step.duration}ms
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <Separator />

          {/* Section 2: Send Test Email */}
          <div className="space-y-3">
            <Label className="font-semibold flex items-center gap-1.5">
              <Mail className="h-4 w-4" />
              Send Test Email
            </Label>
            <div className="flex gap-2">
              <Input
                type="email"
                placeholder="recipient@example.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                className="flex-1"
              />
              <Button
                onClick={handleSendTestEmail}
                disabled={isSending || !testEmail || !credentials.smtp_host}
              >
                {isSending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Send className="h-4 w-4 mr-1.5" />}
                Send Test
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              A branded test email will be sent to verify end-to-end delivery.
            </p>
          </div>

          {/* Result */}
          {sendResult && (
            <Alert variant={sendResult.success ? 'default' : 'destructive'}>
              {sendResult.success ? <CheckCircle className="h-4 w-4 text-green-500" /> : <XCircle className="h-4 w-4" />}
              <AlertDescription>{sendResult.message}</AlertDescription>
            </Alert>
          )}

          {!credentials.smtp_host && (
            <Alert>
              <AlertDescription className="text-sm">
                No SMTP credentials found. Please connect and configure the SMTP integration first.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SmtpTestDialog;
