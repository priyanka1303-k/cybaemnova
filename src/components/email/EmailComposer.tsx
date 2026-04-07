import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Mail, Loader2, Send, Variable } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { sendEmail } from '@/lib/sendEmail';
import { useEmailVariables, EMAIL_VARIABLE_GROUPS } from '@/hooks/useEmailVariables';
import FromEmailSelector from '@/components/email/FromEmailSelector';
import { useAllEmailAccounts, EmailAccount } from '@/hooks/useAllEmailAccounts';

interface EmailComposerProps {
  defaultTo?: string;
  defaultSubject?: string;
  closureId?: string;
  leadId?: string;
  emailType?: string;
  trigger?: React.ReactNode;
  onSent?: () => void;
  contactName?: string;
}

const EmailComposer: React.FC<EmailComposerProps> = ({
  defaultTo = '',
  defaultSubject = '',
  closureId,
  leadId,
  emailType = 'manual',
  trigger,
  onSent,
  contactName,
}) => {
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState(defaultTo);
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedAccount, setSelectedAccount] = useState<EmailAccount | null>(null);
  const { toast } = useToast();
  const { defaultAccount } = useAllEmailAccounts();

  useEffect(() => {
    if (defaultAccount && !selectedAccountId) {
      setSelectedAccountId(defaultAccount.id);
      setSelectedAccount(defaultAccount);
    }
  }, [defaultAccount]);

  const { variables, replacePlaceholders, userEmailConfig } = useEmailVariables({
    name: contactName,
  });

  const insertVariable = (key: string) => {
    setBody((prev) => prev + key);
  };

  const getSignatureText = () => {
    const lines: string[] = ['Best Regards,'];
    lines.push(variables.user_name);
    if (variables.designation) lines.push(variables.designation);
    if (variables.company_name) lines.push(variables.company_name);
    if (variables.phone) lines.push(`📞 ${variables.phone}`);
    if (variables.user_email) lines.push(`✉ ${variables.user_email}`);
    if (variables.website) lines.push(`🌐 ${variables.website}`);
    return lines.join('\n');
  };

  const handleSend = async () => {
    if (!to || !subject || !body) {
      toast({ title: 'Please fill all fields', variant: 'destructive' });
      return;
    }

    setIsSending(true);
    try {
      const fullBody = body.includes('Best Regards') ? body : body + '\n\n' + getSignatureText();
      const resolvedBody = replacePlaceholders(fullBody);
      const resolvedSubject = replacePlaceholders(subject);

      // Resolve the correct config ID: use selected account's raw ID if it's SMTP, otherwise fall back to default
      const resolvedConfigId = selectedAccount?.type === 'smtp'
        ? (selectedAccount.raw as any)?.id
        : userEmailConfig?.id;

      const data = await sendEmail({
        to,
        subject: resolvedSubject,
        html: `<div style="font-family: Arial, sans-serif; padding: 20px;">${resolvedBody.replace(/\n/g, '<br/>')}</div>`,
        from: selectedAccount?.email || variables.user_email,
        closure_id: closureId,
        lead_id: leadId,
        email_type: emailType,
        sender_name: selectedAccount?.displayName || variables.user_name,
        user_email_config_id: resolvedConfigId,
      });

      if (data.success) {
        toast({
          title: data.demo ? 'Email Logged (Demo)' : 'Email Sent',
          description: data.demo ? 'Configure RESEND_API_KEY for live emails' : `Email sent to ${to}`,
        });
        setOpen(false);
        setBody('');
        onSent?.();
      } else {
        throw new Error(data.error || 'Failed to send email');
      }
    } catch (error: any) {
      toast({ title: 'Failed to send email', description: error.message, variant: 'destructive' });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" variant="outline" className="gap-2">
            <Mail className="w-4 h-4" />
            Send Email
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Compose Email
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>From</Label>
            <FromEmailSelector
              value={selectedAccountId}
              onChange={(id, acct) => {
                setSelectedAccountId(id);
                setSelectedAccount(acct);
              }}
            />
          </div>

          <div className="space-y-2">
            <Label>To</Label>
            <Input
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="recipient@example.com"
            />
          </div>

          <div className="space-y-2">
            <Label>Subject</Label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Message</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
                    <Variable className="w-3.5 h-3.5" />
                    Insert Variable
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-56 p-1" align="end">
                  <ScrollArea className="max-h-64">
                    {EMAIL_VARIABLE_GROUPS.map((group) => (
                      <div key={group.label}>
                        <div className="px-2 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                          {group.label}
                        </div>
                        {group.variables.map((v) => (
                          <button
                            key={v.key}
                            type="button"
                            className="w-full text-left px-2 py-1.5 text-xs rounded hover:bg-muted transition-colors flex items-center justify-between"
                            onClick={() => insertVariable(v.key)}
                          >
                            <span>{v.label}</span>
                            <code className="text-[9px] text-muted-foreground bg-muted px-1 rounded">{v.key}</code>
                          </button>
                        ))}
                      </div>
                    ))}
                  </ScrollArea>
                </PopoverContent>
              </Popover>
            </div>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your message here..."
              rows={8}
            />
          </div>

          {/* Signature Preview */}
          {!body.includes('Best Regards') && (
            <div className="border-t border-dashed pt-3">
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium mb-1">Auto Signature</div>
              <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-sans">
                {getSignatureText()}
              </pre>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSend} disabled={isSending} className="gap-2">
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Email
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EmailComposer;
