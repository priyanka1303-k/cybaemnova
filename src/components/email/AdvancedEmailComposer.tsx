import React, { useState, useCallback } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Mail, Loader2, Send, Paperclip, X, FileText, Upload,
  RotateCcw, Eye, EyeOff, Bold, Italic, Underline as UnderlineIcon,
  List, ListOrdered, AlignLeft, AlignCenter, AlignRight, Rocket,
  Variable, Layout,
} from 'lucide-react';
import { EmailLayoutDropdown, PreviewModeToggle, wrapWithLayout, type EmailLayoutStyle, type PreviewMode, DEFAULT_LAYOUT } from '@/components/email/EmailLayoutSelector';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { sendEmail } from '@/lib/sendEmail';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { useEmailFollowUps } from '@/hooks/useEmailFollowUps';
import { useEmailVariables, EMAIL_VARIABLE_GROUPS } from '@/hooks/useEmailVariables';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import FromEmailSelector from '@/components/email/FromEmailSelector';
import { useAllEmailAccounts, EmailAccount } from '@/hooks/useAllEmailAccounts';

interface AdvancedEmailComposerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTo?: string;
  defaultSubject?: string;
  entityType: 'prospect' | 'lead';
  entityId: string;
  entityName?: string;
  contactName?: string;
  onSent?: () => void;
}

interface Attachment {
  id: string;
  filename: string;
  content: string;
  size: number;
}

/* ── Toolbar Button ── */
const ToolbarButton: React.FC<{
  active?: boolean;
  onClick: () => void;
  tooltip: string;
  children: React.ReactNode;
}> = ({ active, onClick, tooltip, children }) => (
  <TooltipProvider delayDuration={200}>
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          className={`h-7 w-7 flex items-center justify-center rounded transition-colors ${
            active
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-[10px]">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

/* ── Rich Text Toolbar ── */
const RichTextToolbar: React.FC<{ editor: any; onInsertVariable: (key: string) => void }> = ({ editor, onInsertVariable }) => {
  if (!editor) return null;

  return (
    <div className="flex items-center gap-0.5 px-3 py-1.5 border-b border-border/40 bg-muted/10">
      <ToolbarButton active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} tooltip="Bold (Ctrl+B)">
        <Bold className="w-3.5 h-3.5" />
      </ToolbarButton>
      <ToolbarButton active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} tooltip="Italic (Ctrl+I)">
        <Italic className="w-3.5 h-3.5" />
      </ToolbarButton>
      <ToolbarButton active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} tooltip="Underline (Ctrl+U)">
        <UnderlineIcon className="w-3.5 h-3.5" />
      </ToolbarButton>

      <div className="w-px h-5 bg-border/50 mx-1" />

      <ToolbarButton active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} tooltip="Bullet List">
        <List className="w-3.5 h-3.5" />
      </ToolbarButton>
      <ToolbarButton active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} tooltip="Numbered List">
        <ListOrdered className="w-3.5 h-3.5" />
      </ToolbarButton>

      <div className="w-px h-5 bg-border/50 mx-1" />

      <ToolbarButton active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()} tooltip="Align Left">
        <AlignLeft className="w-3.5 h-3.5" />
      </ToolbarButton>
      <ToolbarButton active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()} tooltip="Align Center">
        <AlignCenter className="w-3.5 h-3.5" />
      </ToolbarButton>
      <ToolbarButton active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()} tooltip="Align Right">
        <AlignRight className="w-3.5 h-3.5" />
      </ToolbarButton>

      <div className="w-px h-5 bg-border/50 mx-1" />

      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="h-7 px-2 flex items-center gap-1 rounded text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <Variable className="w-3.5 h-3.5" />
            Variables
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-56 p-1" align="start">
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
                    onClick={() => onInsertVariable(v.key)}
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
  );
};

/* ── Main Composer ── */
const AdvancedEmailComposer: React.FC<AdvancedEmailComposerProps> = ({
  open,
  onOpenChange,
  defaultTo = '',
  defaultSubject = '',
  entityType,
  entityId,
  entityName = '',
  contactName = '',
  onSent,
}) => {
  const [to, setTo] = useState(defaultTo);
  const [cc, setCc] = useState('sales@cybaemtech.com');
  const [showCc, setShowCc] = useState(true);
  const [subject, setSubject] = useState(defaultSubject);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [emailLayout, setEmailLayout] = useState<EmailLayoutStyle>(DEFAULT_LAYOUT);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('desktop');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedAccount, setSelectedAccount] = useState<EmailAccount | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  const { createFollowUpTasks } = useEmailFollowUps();
  const { defaultAccount } = useAllEmailAccounts();

  const { variables, replacePlaceholders, signatureHtml, brandingHeaderHtml, brandingFooterHtml, userEmailConfig, hasPersonalEmail } = useEmailVariables({
    name: contactName,
  });

  const senderEmail = selectedAccount?.email || user?.email || '';
  const senderName = selectedAccount?.displayName || variables.user_name || 'User';
  const senderInitials = senderName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  React.useEffect(() => {
    if (defaultAccount && !selectedAccountId) {
      setSelectedAccountId(defaultAccount.id);
      setSelectedAccount(defaultAccount);
    }
  }, [defaultAccount]);

  const editor = useEditor({
    extensions: [
      StarterKit as any,
      Underline as any,
      TextAlign.configure({ types: ['heading', 'paragraph'] }) as any,
      Placeholder.configure({ placeholder: 'Write your email here…' }) as any,
    ],
    content: '',
    autofocus: 'end',
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none min-h-[300px] px-4 py-4 focus:outline-none text-sm leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1.5',
      },
    },
  });

  const { data: templates = [] } = useQuery({
    queryKey: ['email_templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('message_templates')
        .select('*')
        .eq('is_email_template', true)
        .eq('is_active', true)
        .order('template_name');
      if (error) throw error;
      return data;
    },
  });

  const handleInsertVariable = useCallback((variableKey: string) => {
    if (editor) {
      editor.chain().focus().insertContent(variableKey).run();
    }
  }, [editor]);

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = templates.find((t: any) => t.id === templateId);
    if (template) {
      setSubject(replacePlaceholders(template.email_subject || ''));
      if (editor) {
      const bodyHtml = replacePlaceholders(template.email_body || '');
        editor.commands.setContent(bodyHtml);
        setTimeout(() => editor.commands.focus('end'), 50);
      }
    }
  };

  const handleResetTemplate = () => {
    setSelectedTemplate('');
    setSubject(defaultSubject);
    setShowPreview(false);
    editor?.commands.setContent('');
    editor?.commands.focus();
    toast({ title: 'Template cleared' });
  };

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (file.size > 5 * 1024 * 1024) {
        toast({ title: 'File too large', description: `${file.name} exceeds 5MB limit`, variant: 'destructive' });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        setAttachments((prev) => [
          ...prev,
          { id: crypto.randomUUID(), filename: file.name, content: base64, size: file.size },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  }, [toast]);

  const removeAttachment = (id: string) => setAttachments((prev) => prev.filter((a) => a.id !== id));

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFullHtml = () => {
    const bodyHtml = editor?.getHTML() || '';
    // Only append signature once — skip if user already typed/pasted one
    const hasSignature = bodyHtml.includes('Best Regards') || bodyHtml.includes('Regards,');
    const bodyWithSig = hasSignature ? bodyHtml : bodyHtml + '<br/>' + signatureHtml;
    const innerContent = brandingHeaderHtml || brandingFooterHtml
      ? `${brandingHeaderHtml}${bodyWithSig}${brandingFooterHtml}`
      : bodyWithSig;
    return wrapWithLayout(innerContent, emailLayout, 'Inter');
  };

  const handleSend = async () => {
    if (!to || !subject || !editor?.getHTML()) {
      toast({ title: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    setIsSending(true);
    try {
      const htmlContent = replacePlaceholders(getFullHtml());
      const ccList = cc.split(',').map(e => e.trim()).filter(Boolean);

      const resolvedConfigId = selectedAccount?.type === 'smtp'
        ? (selectedAccount.raw as any)?.id
        : userEmailConfig?.id;

      const result = await sendEmail({
        to,
        subject: replacePlaceholders(subject),
        html: htmlContent,
        from: selectedAccount?.email || variables.user_email || senderEmail,
        ...(entityType === 'lead' ? { lead_id: entityId } : {}),
        email_type: 'manual',
        attachments: attachments.map((a) => ({ filename: a.filename, content: a.content })),
        cc: ccList,
        prospect_id: entityType === 'prospect' ? entityId : undefined,
        sender_name: selectedAccount?.displayName || variables.user_name,
        user_email_config_id: resolvedConfigId,
      } as any);

      if (result.success) {
        try {
          await createFollowUpTasks.mutateAsync({
            emailId: result.email_id || crypto.randomUUID(),
            entityType,
            entityId,
            entityName: contactName || entityName,
          });
        } catch (e) {
          console.warn('Failed to create follow-up tasks:', e);
        }

        toast({
          title: result.demo ? 'Email Logged (Demo)' : 'Email Sent Successfully',
          description: result.demo
            ? 'Configure SMTP in Settings → Integrations for live sending'
            : `Email sent to ${to}. Follow-up reminders scheduled.`,
        });
        onOpenChange(false);
        editor.commands.setContent('');
        setSubject('');
        setAttachments([]);
        setSelectedTemplate('');
        setShowPreview(false);
        onSent?.();
      }
    } catch (error: any) {
      toast({ title: 'Failed to send email', description: error.message, variant: 'destructive' });
    } finally {
      setIsSending(false);
    }
  };

  React.useEffect(() => {
    if (open) {
      setTo(defaultTo);
      setSubject(defaultSubject);
      setCc('sales@cybaemtech.com');
      setShowCc(true);
      setSelectedTemplate('');
      setAttachments([]);
      setShowPreview(false);
      editor?.commands.setContent('');
    }
  }, [open, defaultTo, defaultSubject]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[720px] max-h-[92vh] h-[92vh] flex flex-col p-0 gap-0 overflow-hidden rounded-xl">
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border/50 bg-muted/20 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Mail className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Compose Email</h2>
              <p className="text-[10px] text-muted-foreground">
                {entityName ? `To ${entityName}` : 'New message'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {selectedTemplate && (
              <Badge variant="secondary" className="text-[10px] h-5 gap-1 font-normal">
                Template applied
              </Badge>
            )}
          </div>
        </div>

        {/* ── Fields (Gmail-style inline rows) ── */}
        <div className="divide-y divide-border/30 flex-shrink-0">
          {/* From */}
          <div className="flex items-center gap-3 px-5 py-2.5">
            <span className="text-[11px] font-medium text-muted-foreground w-16 shrink-0 text-right">From</span>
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

          {/* To */}
          <div className="flex items-center gap-3 px-5 py-2.5">
            <span className="text-[11px] font-medium text-muted-foreground w-16 shrink-0 text-right">
              To <span className="text-destructive">*</span>
            </span>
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
                className="text-[10px] text-muted-foreground hover:text-foreground transition-colors shrink-0 font-medium"
              >
                CC
              </button>
            )}
          </div>

          {/* CC */}
          {showCc && (
            <div className="flex items-center gap-3 px-5 py-2.5">
              <span className="text-[11px] font-medium text-muted-foreground w-16 shrink-0 text-right">CC</span>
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

          {/* Template + Layout + Preview row */}
          <div className="flex items-center gap-3 px-5 py-2.5">
            <span className="text-[11px] font-medium text-muted-foreground w-16 shrink-0 text-right">Template</span>
            <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
              <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
                <SelectTrigger className="h-7 text-[11px] w-[180px] shrink-0">
                  <SelectValue placeholder="Choose template…" />
                </SelectTrigger>
                <SelectContent className="max-h-[240px]">
                  {templates.map((t: any) => (
                    <SelectItem key={t.id} value={t.id} className="text-xs">
                      {t.template_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedTemplate && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="h-7 text-[10px] gap-1 px-2 text-muted-foreground hover:text-foreground"
                  onClick={handleResetTemplate}
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </Button>
              )}

              <div className="w-px h-5 bg-border/50 mx-1 hidden sm:block" />

              <div className="flex items-center gap-1.5">
                <Layout className="w-3 h-3 text-muted-foreground" />
                <EmailLayoutDropdown value={emailLayout} onChange={setEmailLayout} className="w-[130px]" />
              </div>

              <div className="ml-auto flex items-center gap-1.5">
                {showPreview && <PreviewModeToggle value={previewMode} onChange={setPreviewMode} />}
                <Button
                  type="button"
                  variant={showPreview ? 'default' : 'outline'}
                  size="xs"
                  className="h-7 text-[10px] gap-1 px-2.5"
                  onClick={() => setShowPreview(!showPreview)}
                >
                  {showPreview ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  {showPreview ? 'Edit' : 'Preview'}
                </Button>
              </div>
            </div>
          </div>

          {/* Subject */}
          <div className="flex items-center gap-3 px-5 py-2.5">
            <span className="text-[11px] font-medium text-muted-foreground w-16 shrink-0 text-right">
              Subject <span className="text-destructive">*</span>
            </span>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject"
              className="flex-1 h-8 text-xs font-medium border-0 shadow-none focus-visible:ring-0 px-0 bg-transparent"
            />
          </div>
        </div>

        {/* ── Editor / Preview ── */}
        <ScrollArea className="flex-1 min-h-0 overflow-auto">
          {showPreview ? (
            <div className="m-4 rounded-lg border border-border/50 overflow-hidden">
              <div className="px-3 py-1.5 border-b bg-muted/20 flex items-center gap-1.5">
                <Eye className="w-3 h-3 text-primary" />
                <span className="text-[10px] font-medium text-muted-foreground">
                  Preview · {previewMode === 'mobile' ? 'Mobile (375px)' : 'Desktop'} · {emailLayout.charAt(0).toUpperCase() + emailLayout.slice(1)}
                </span>
              </div>
              <div className="overflow-x-auto bg-muted/10 flex justify-center p-4">
                <div
                  style={{
                    width: previewMode === 'mobile' ? '375px' : '100%',
                    maxWidth: previewMode === 'mobile' ? '375px' : undefined,
                    transition: 'width 0.3s ease',
                  }}
                  className="bg-background border border-border/30 rounded-lg shadow-sm"
                >
                  <div
                    className="prose prose-sm max-w-none text-sm leading-relaxed p-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_strong]:font-semibold"
                    dangerouslySetInnerHTML={{ __html: replacePlaceholders(getFullHtml()) }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="mx-4 mt-3 mb-2 rounded-lg border border-border/50 overflow-hidden bg-card focus-within:ring-1 focus-within:ring-primary/20 transition-shadow">
              <RichTextToolbar editor={editor} onInsertVariable={handleInsertVariable} />
              <EditorContent editor={editor} />

              {/* Signature preview (visual only — actual signature is merged in getFullHtml) */}
              {!editor?.getHTML()?.includes('Best Regards') && !editor?.getHTML()?.includes('Regards,') && signatureHtml && (
                <>
                  <div className="mx-4 border-t border-dashed border-border/40" />
                  <div className="px-4 py-3 bg-muted/5">
                    <div className="text-[10px] text-muted-foreground/50 uppercase tracking-wider font-medium mb-1">Signature · auto-appended on send</div>
                    <div
                      className="text-xs text-muted-foreground/70 leading-relaxed [&_strong]:font-semibold [&_p]:my-0.5 pointer-events-none"
                      dangerouslySetInnerHTML={{ __html: signatureHtml }}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── Attachments ── */}
          <div className="mx-4 mb-3 mt-2 space-y-2">
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center gap-1.5 pl-2.5 pr-1 py-1.5 rounded-lg border border-border/50 bg-muted/20 group"
                  >
                    <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span className="text-[11px] font-medium truncate max-w-[140px]">{att.filename}</span>
                    <span className="text-[9px] text-muted-foreground">{formatFileSize(att.size)}</span>
                    <button
                      type="button"
                      className="ml-0.5 p-0.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      onClick={() => removeAttachment(att.id)}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <label className="flex items-center gap-2 px-3 py-2.5 border border-dashed border-border/50 rounded-lg cursor-pointer hover:bg-muted/30 hover:border-primary/30 transition-all">
              <Upload className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-[11px] text-muted-foreground">
                {attachments.length > 0 ? 'Attach more files' : 'Click to attach files'} (max 5MB each)
              </span>
              <input type="file" multiple className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
        </ScrollArea>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-border/50 bg-muted/10 flex-shrink-0">
          <p className="text-[10px] text-muted-foreground truncate max-w-[240px]">
            Sending as <span className="font-medium">{selectedAccount?.email || variables.user_email}</span>
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="text-xs h-8 px-3">
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSend}
              disabled={isSending || !to || !subject}
              className="gap-1.5 text-xs h-8 px-5"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <Rocket className="w-3.5 h-3.5" />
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

export default AdvancedEmailComposer;
