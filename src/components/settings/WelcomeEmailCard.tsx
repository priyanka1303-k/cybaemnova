import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Mail, Send, CheckCircle, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { sendWelcomeEmailToAll } from '@/lib/notificationEmail';

const WelcomeEmailCard: React.FC = () => {
  const { tenantId } = useAuth();
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleSendAll = async () => {
    if (!tenantId) return;
    setIsSending(true);
    setResult(null);

    try {
      const { data, error } = await sendWelcomeEmailToAll(tenantId);
      if (error) throw error;
      setResult({
        success: true,
        message: data?.message || 'Welcome emails sent successfully!',
      });
    } catch (err: any) {
      setResult({
        success: false,
        message: err.message || 'Failed to send welcome emails',
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            Welcome Emails
          </CardTitle>
          <CardDescription>
            Send a branded welcome email to all active users in your organization. New users automatically receive a welcome email on signup.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50 border">
            <Send className="h-8 w-8 text-primary shrink-0" />
            <div className="flex-1">
              <p className="font-medium text-sm">Send Welcome Email to All Users</p>
              <p className="text-xs text-muted-foreground">
                This will send a branded welcome email to every active user in your tenant via your configured SMTP.
              </p>
            </div>
            <Button
              onClick={handleSendAll}
              disabled={isSending || !tenantId}
              size="sm"
            >
              {isSending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4 mr-2" />
                  Send to All
                </>
              )}
            </Button>
          </div>

          {result && (
            <Alert variant={result.success ? 'default' : 'destructive'}>
              {result.success ? (
                <CheckCircle className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              <AlertDescription>{result.message}</AlertDescription>
            </Alert>
          )}

          <div className="text-xs text-muted-foreground space-y-1 pt-2">
            <p>• Welcome emails are sent automatically when new users sign up.</p>
            <p>• Emails use your configured SMTP settings from the Integration Center.</p>
            <p>• A small delay is applied between emails to avoid rate limiting.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default WelcomeEmailCard;