import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Mail, Loader2, Send, Variable, X, Plus, Paperclip } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { sendEmail } from '@/lib/sendEmail';
import { useEmailVariables, EMAIL_VARIABLE_GROUPS } from '@/hooks/useEmailVariables';
import FromEmailSelector from '@/components/email/FromEmailSelector';
import { useAllEmailAccounts, EmailAccount } from '@/hooks/useAllEmailAccounts';

interface EmailComposerProps {
  defaultTo?: string;
  defaultSubject?: string;
  defaultCc?: string;
  closureId?: string;
  leadId?: string;
  prospectId?: string;
  emailType?: string;
  trigger?: React.ReactNode;
  onSent?: () => void;
  contactName?: string;
}

const EmailComposer: React.FC<EmailComposerProps> = ({
  defaultTo = '',
  defaultSubject = '',
  defaultCc = '',
  closureId,
  leadId,
  prospectId,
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
  const [showCc, setShowCc] = useState(!!defaultCc);
  const [cc, setCc] = useState(defaultCc);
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
      const hasSignature = body.includes('Best Regards') || body.includes('Regards,');
      const fullBody = hasSignature ? body : body + '\n\n' + getSignatureText();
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
        prospect_id: prospectId,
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
        setCc(defaultCc);
        setShowCc(!!defaultCc);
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

  const senderEmail = selectedAccount?.email || variables.user_email;
  const senderName = selectedAccount?.displayName || variables.user_name || '';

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
      <DialogContent className="sm:max-w-[580px] p-0 gap-0 overflow-hidden rounded-2xl border-border/60 shadow-2xl">
        {/* ── Header ── */}
        <div className="px-5 py-4 bg-gradient-to-r from-primary/5 via-transparent to-transparent border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Mail className="w-4.5 h-4.5 text-primary" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-foreground leading-tight">New Message</h2>
              {contactName && (
                <p className="text-[11px] text-muted-foreground mt-0.5 truncate">To {contactName}</p>
              )}
            </div>
          </div>
        </div>

        {/* ── Form Fields ── */}
        <div className="px-5 py-1">
          {/* From */}
          <div className="flex items-center gap-3 py-2.5 border-b border-border/30">
            <span className="text-xs font-medium text-muted-foreground w-14 shrink-0">From</span>
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <Avatar className="h-7 w-7 shrink-0 ring-2 ring-primary/10">
                <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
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

          {/* To */}
          <div className="flex items-center gap-3 py-2.5 border-b border-border/30">
            <span className="text-xs font-medium text-muted-foreground w-14 shrink-0">To</span>
            <Input
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="recipient@example.com"
              className="flex-1 h-8 text-sm border-0 shadow-none focus-visible:ring-0 px-0 bg-transparent placeholder:text-muted-foreground/50"
            />
            {!showCc && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setShowCc(true)}
                className="text-[11px] text-muted-foreground hover:text-primary shrink-0 h-6 px-2"
              >
                <Plus className="w-3 h-3 mr-0.5" />
                CC
              </Button>
            )}
          </div>

          {/* CC */}
          {showCc && (
            <div className="flex items-center gap-3 py-2.5 border-b border-border/30 animate-in slide-in-from-top-1 duration-200">
              <span className="text-xs font-medium text-muted-foreground w-14 shrink-0">CC</span>
              <Input
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                placeholder="cc@example.com"
                className="flex-1 h-8 text-sm border-0 shadow-none focus-visible:ring-0 px-0 bg-transparent placeholder:text-muted-foreground/50"
              />
              <button
                type="button"
                onClick={() => { setShowCc(false); setCc(''); }}
                className="text-muted-foreground hover:text-destructive transition-colors shrink-0 p-1 rounded-md hover:bg-destructive/10"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Subject */}
          <div className="flex items-center gap-3 py-2.5 border-b border-border/30">
            <span className="text-xs font-medium text-muted-foreground w-14 shrink-0">Subject</span>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="What's this email about?"
              className="flex-1 h-8 text-sm font-medium border-0 shadow-none focus-visible:ring-0 px-0 bg-transparent placeholder:text-muted-foreground/50 placeholder:font-normal"
            />
          </div>
        </div>

        {/* ── Editor ── */}
        <div className="relative mx-5 mt-2 mb-1 rounded-xl border border-border/40 bg-muted/20 overflow-hidden">
          {/* Toolbar */}
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/30 bg-muted/30">
            <div className="flex items-center gap-0.5">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="xs" className="h-7 text-[11px] gap-1.5 text-muted-foreground hover:text-primary hover:bg-primary/5">
                    <Variable className="w-3.5 h-3.5" />
                    Insert Variable
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-60 p-1.5" align="start">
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
                            className="w-full text-left px-2.5 py-1.5 text-xs rounded-md hover:bg-primary/5 hover:text-primary transition-colors flex items-center justify-between gap-2"
                            onClick={() => insertVariable(v.key)}
                          >
                            <span className="font-medium">{v.label}</span>
                            <code className="text-[9px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded font-mono">{v.key}</code>
                          </button>
                        ))}
                      </div>
                    ))}
                  </ScrollArea>
                </PopoverContent>
              </Popover>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="xs" className="h-7 w-7 p-0 text-muted-foreground hover:text-primary hover:bg-primary/5">
                <Paperclip className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Text area */}
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your message…"
            className="min-h-[240px] border-0 rounded-none shadow-none focus-visible:ring-0 resize-none text-sm leading-relaxed px-4 py-3 bg-transparent placeholder:text-muted-foreground/40"
          />

          {/* Signature preview (visual only — merged on send) */}
          {!body.includes('Best Regards') && !body.includes('Regards,') && (
            <div className="px-4 pb-3">
              <div className="border-t border-dashed border-border/50 pt-3 mt-1">
                <div className="text-[10px] text-muted-foreground/50 uppercase tracking-wider font-medium mb-1">Signature · auto-appended on send</div>
                <pre className="text-[12px] text-muted-foreground/60 whitespace-pre-wrap font-sans leading-relaxed pointer-events-none">
                  {getSignatureText()}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-border/40 bg-muted/10">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-1.5 h-1.5 rounded-full bg-success shrink-0" />
            <p className="text-[11px] text-muted-foreground truncate">
              {senderName && <span className="font-medium text-foreground/70">{senderName}</span>}
              {senderName && ' · '}
              {senderEmail}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
              className="text-xs h-9 px-4 text-muted-foreground hover:text-foreground"
            >
              Discard
            </Button>
            <Button
              size="sm"
              onClick={handleSend}
              disabled={isSending || !to || !subject}
              className="gap-2 text-xs h-9 px-5 rounded-lg shadow-sm font-medium"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Send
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
