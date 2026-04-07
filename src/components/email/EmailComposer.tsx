import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Mail, Loader2, Send, Variable, X, ChevronDown } from 'lucide-react';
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
  const [showCc, setShowCc] = useState(false);
  const [cc, setCc] = useState('');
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

  const senderInitials = (selectedAccount?.displayName || variables.user_name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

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

      const resolvedConfigId = selectedAccount?.type === 'smtp'
        ? (selectedAccount.raw as any)?.id
        : userEmailConfig?.id;

      const data = await sendEmail({
        to,
        subject: resolvedSubject,
        html: `<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #1a1a1a; padding: 24px;">${resolvedBody.replace(/\n/g, '<br/>')}</div>`,
        from: selectedAccount?.email || variables.user_email,
        closure_id: closureId,
        lead_id: leadId,
        email_type: emailType,
        sender_name: selectedAccount?.displayName || variables.user_name,
        user_email_config_id: resolvedConfigId,
        ...(cc ? { cc: cc.split(',').map(e => e.trim()).filter(Boolean) } : {}),
      } as any);

      if (data.success) {
        toast({
          title: data.demo ? 'Email Logged (Demo)' : 'Email Sent',
          description: data.demo ? 'Configure SMTP for live emails' : `Email sent to ${to}`,
        });
        setOpen(false);
        setBody('');
        setCc('');
        setShowCc(false);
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
      <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden rounded-xl">
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/50 bg-muted/30">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Mail className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Compose Email</h2>
              <p className="text-[10px] text-muted-foreground">New message</p>
            </div>
          </div>
        </div>

        {/* ── Fields ── */}
        <div className="divide-y divide-border/40">
          {/* From row */}
          <div className="flex items-center gap-3 px-4 py-2.5">
            <span className="text-[11px] font-medium text-muted-foreground w-12 shrink-0 text-right">From</span>
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <Avatar className="h-6 w-6 shrink-0">
                <AvatarFallback className="text-[9px] bg-primary/10 text-primary font-semibold">
                  {senderInitials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <FromEmailSelector
                  value={selectedAccountId}
                  onChange={(id, acct) => {
                    setSelectedAccountId(id);
                    setSelectedAccount(acct);
                  }}
                />
              </div>
            </div>
          </div>

          {/* To row */}
          <div className="flex items-center gap-3 px-4 py-2.5">
            <span className="text-[11px] font-medium text-muted-foreground w-12 shrink-0 text-right">To</span>
            <Input
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="recipient@example.com"
              className="flex-1 h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-0 bg-transparent"
            />
            {!showCc && (
              <button
                type="button"
                onClick={() => setShowCc(true)}
                className="text-[10px] text-muted-foreground hover:text-foreground transition-colors shrink-0"
              >
                CC
              </button>
            )}
          </div>

          {/* CC row (conditional) */}
          {showCc && (
            <div className="flex items-center gap-3 px-4 py-2.5">
              <span className="text-[11px] font-medium text-muted-foreground w-12 shrink-0 text-right">CC</span>
              <Input
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                placeholder="cc@example.com"
                className="flex-1 h-8 text-xs border-0 shadow-none focus-visible:ring-0 px-0 bg-transparent"
              />
              <button
                type="button"
                onClick={() => { setShowCc(false); setCc(''); }}
                className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Subject row */}
          <div className="flex items-center gap-3 px-4 py-2.5">
            <span className="text-[11px] font-medium text-muted-foreground w-12 shrink-0 text-right">Subject</span>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject"
              className="flex-1 h-8 text-xs font-medium border-0 shadow-none focus-visible:ring-0 px-0 bg-transparent"
            />
          </div>
        </div>

        {/* ── Editor Area ── */}
        <div className="relative">
          {/* Variable insert button */}
          <div className="absolute top-2 right-3 z-10">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="xs" className="h-6 text-[10px] gap-1 text-muted-foreground hover:text-foreground">
                  <Variable className="w-3 h-3" />
                  Variables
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
            placeholder="Write your email here…"
            className="min-h-[280px] border-0 rounded-none shadow-none focus-visible:ring-0 resize-none text-sm leading-relaxed px-4 py-3 bg-transparent"
          />

          {/* Signature inline preview */}
          {!body.includes('Best Regards') && (
            <div className="px-4 pb-3">
              <div className="border-t border-dashed border-border/40 pt-3">
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-sans leading-relaxed">
                  {getSignatureText()}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer Actions ── */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border/50 bg-muted/20">
          <p className="text-[10px] text-muted-foreground truncate max-w-[200px]">
            Sending as <span className="font-medium">{selectedAccount?.email || variables.user_email}</span>
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)} className="text-xs h-8 px-3">
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSend}
              disabled={isSending || !to || !subject}
              className="gap-1.5 text-xs h-8 px-4"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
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
