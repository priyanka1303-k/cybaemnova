import React, { useState, useCallback, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Mail, Loader2, Send, Paperclip, X, FileText, Upload,
  RotateCcw, Eye, EyeOff, FileSignature,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { sendEmail } from '@/lib/sendEmail';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { useEmailFollowUps } from '@/hooks/useEmailFollowUps';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';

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

const COMPANY_DEFAULTS = {
  company_name: 'Cybaem Technologies',
  phone: '+91-XXXXXXXXXX',
  website: 'www.cybaemtech.com',
  designation: 'Sales Executive',
};

const RichTextToolbar: React.FC<{ editor: any }> = ({ editor }) => {
  if (!editor) return null;

  return (
    <div className="flex items-center gap-0.5 p-1.5 border-b bg-muted/30 flex-wrap">
      <Button type="button" variant={editor.isActive('bold') ? 'default' : 'ghost'} size="sm" className="h-7 w-7 p-0 text-xs font-bold" onClick={() => editor.chain().focus().toggleBold().run()}>B</Button>
      <Button type="button" variant={editor.isActive('italic') ? 'default' : 'ghost'} size="sm" className="h-7 w-7 p-0 text-xs italic" onClick={() => editor.chain().focus().toggleItalic().run()}>I</Button>
      <Button type="button" variant={editor.isActive('underline') ? 'default' : 'ghost'} size="sm" className="h-7 w-7 p-0 text-xs underline" onClick={() => editor.chain().focus().toggleUnderline().run()}>U</Button>
      <Separator orientation="vertical" className="h-5 mx-0.5" />
      <Button type="button" variant={editor.isActive('bulletList') ? 'default' : 'ghost'} size="sm" className="h-7 px-1.5 text-[10px]" onClick={() => editor.chain().focus().toggleBulletList().run()}>• List</Button>
      <Button type="button" variant={editor.isActive('orderedList') ? 'default' : 'ghost'} size="sm" className="h-7 px-1.5 text-[10px]" onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. List</Button>
      <Separator orientation="vertical" className="h-5 mx-0.5" />
      <Button type="button" variant={editor.isActive({ textAlign: 'left' }) ? 'default' : 'ghost'} size="sm" className="h-7 px-1.5 text-[10px]" onClick={() => editor.chain().focus().setTextAlign('left').run()}>Left</Button>
      <Button type="button" variant={editor.isActive({ textAlign: 'center' }) ? 'default' : 'ghost'} size="sm" className="h-7 px-1.5 text-[10px]" onClick={() => editor.chain().focus().setTextAlign('center').run()}>Center</Button>
    </div>
  );
};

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
  const [subject, setSubject] = useState(defaultSubject);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { createFollowUpTasks } = useEmailFollowUps();

  const senderEmail = user?.email || '';
  const senderName = user?.user_metadata?.full_name || '';

  const { data: userProfile } = useQuery({
    queryKey: ['user_profile_email', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase.from('profiles').select('full_name, email, designation, phone').eq('id', user.id).maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  const actualName = userProfile?.full_name || senderName || 'Team';
  const actualEmail = userProfile?.email || senderEmail;
  const actualDesignation = (userProfile as any)?.designation || COMPANY_DEFAULTS.designation;
  const actualPhone = (userProfile as any)?.phone || COMPANY_DEFAULTS.phone;

  // Build signature HTML
  const signatureHtml = useMemo(() => {
    return `<p>Best Regards,<br/><strong>${actualName}</strong><br/>${actualDesignation}<br/>${COMPANY_DEFAULTS.company_name}<br/>📞 ${actualPhone}<br/>🌐 ${COMPANY_DEFAULTS.website}</p>`;
  }, [actualName, actualDesignation, actualPhone]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: 'Write your email message here...' }),
    ],
    content: '',
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none min-h-[180px] p-3 focus:outline-none text-sm leading-relaxed',
      },
    },
  });

  // Fetch email templates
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

  const replacePlaceholders = useCallback((text: string) => {
    return text
      .replace(/\{\{contact_name\}\}/g, contactName || 'Sir/Madam')
      .replace(/\{\{name\}\}/g, contactName || 'Sir/Madam')
      .replace(/\{\{company_name\}\}/g, COMPANY_DEFAULTS.company_name)
      .replace(/\{\{sender_name\}\}/g, actualName)
      .replace(/\{\{user_name\}\}/g, actualName)
      .replace(/\{\{designation\}\}/g, actualDesignation)
      .replace(/\{\{phone\}\}/g, actualPhone)
      .replace(/\{\{website\}\}/g, COMPANY_DEFAULTS.website);
  }, [contactName, actualName, actualDesignation, actualPhone]);

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = templates.find((t: any) => t.id === templateId);
    if (template) {
      setSubject(replacePlaceholders(template.email_subject || ''));
      if (editor) {
        const bodyHtml = replacePlaceholders(template.email_body || '');
        // Set body + signature
        editor.commands.setContent(bodyHtml + '<br/>' + signatureHtml);
      }
    }
  };

  const handleResetTemplate = () => {
    setSelectedTemplate('');
    setSubject(defaultSubject);
    editor?.commands.setContent('');
    toast({ title: 'Template cleared', description: 'Composer has been reset.' });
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

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFullHtml = () => {
    const bodyHtml = editor?.getHTML() || '';
    // If body already contains signature, return as-is; otherwise append
    if (bodyHtml.includes('Best Regards')) return bodyHtml;
    return bodyHtml + '<br/>' + signatureHtml;
  };

  const handleSend = async () => {
    if (!to || !subject || !editor?.getHTML()) {
      toast({ title: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    setIsSending(true);
    try {
      const htmlContent = getFullHtml();
      const ccList = cc.split(',').map(e => e.trim()).filter(Boolean);

      const result = await sendEmail({
        to,
        subject,
        html: htmlContent,
        from: actualEmail,
        ...(entityType === 'lead' ? { lead_id: entityId } : {}),
        email_type: 'manual',
        attachments: attachments.map((a) => ({ filename: a.filename, content: a.content })),
        cc: ccList,
        prospect_id: entityType === 'prospect' ? entityId : undefined,
        sender_name: actualName,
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

  // Reset state when dialog opens
  React.useEffect(() => {
    if (open) {
      setTo(defaultTo);
      setSubject(defaultSubject);
      setCc('sales@cybaemtech.com');
      setSelectedTemplate('');
      setAttachments([]);
      setShowPreview(false);
      editor?.commands.setContent('');
    }
  }, [open, defaultTo, defaultSubject]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2 text-base">
              <Mail className="w-4 h-4 text-primary" />
              Compose Email
            </DialogTitle>
            {selectedTemplate && (
              <Badge variant="secondary" className="text-[10px] gap-1">
                <FileSignature className="w-3 h-3" />
                Template Applied
              </Badge>
            )}
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-3">
            {/* From */}
            <div className="space-y-1">
              <Label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">From</Label>
              <Input
                value={actualName ? `${actualName} <${actualEmail}>` : actualEmail}
                disabled
                className="bg-muted/50 text-xs h-8"
              />
            </div>

            {/* To + CC in grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[10px] font-medium uppercase tracking-wider">To <span className="text-destructive">*</span></Label>
                <Input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="recipient@example.com" className="text-xs h-8" />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">CC</Label>
                <Input value={cc} onChange={(e) => setCc(e.target.value)} placeholder="cc@example.com" className="text-xs h-8" />
              </div>
            </div>

            {/* Template Selection + Actions */}
            <div className="space-y-1">
              <Label className="text-[10px] font-medium uppercase tracking-wider">Template</Label>
              <div className="flex gap-2">
                <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
                  <SelectTrigger className="h-8 text-xs flex-1">
                    <SelectValue placeholder="Select a template (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((t: any) => (
                      <SelectItem key={t.id} value={t.id} className="text-xs">
                        {t.template_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedTemplate && (
                  <Button type="button" variant="outline" size="sm" className="h-8 text-xs gap-1 px-2" onClick={handleResetTemplate}>
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </Button>
                )}
                <Button
                  type="button"
                  variant={showPreview ? 'default' : 'outline'}
                  size="sm"
                  className="h-8 text-xs gap-1 px-2"
                  onClick={() => setShowPreview(!showPreview)}
                >
                  {showPreview ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  {showPreview ? 'Edit' : 'Preview'}
                </Button>
              </div>
            </div>

            {/* Subject */}
            <div className="space-y-1">
              <Label className="text-[10px] font-medium uppercase tracking-wider">Subject <span className="text-destructive">*</span></Label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Email subject" className="text-xs h-8 font-medium" />
            </div>

            {/* Message: Editor or Preview */}
            <div className="space-y-1">
              <Label className="text-[10px] font-medium uppercase tracking-wider">Message <span className="text-destructive">*</span></Label>
              {showPreview ? (
                <div className="border rounded-lg bg-white dark:bg-card">
                  <div className="p-1.5 border-b bg-muted/30 flex items-center gap-1.5">
                    <Eye className="w-3 h-3 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground font-medium">Email Preview</span>
                  </div>
                  <div
                    className="p-4 prose prose-sm max-w-none text-sm leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: getFullHtml() }}
                  />
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <RichTextToolbar editor={editor} />
                  <EditorContent editor={editor} />
                </div>
              )}
            </div>

            {/* Signature Preview (collapsed) */}
            {!showPreview && !editor?.getHTML()?.includes('Best Regards') && (
              <div className="border rounded-lg bg-muted/20 p-3">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <FileSignature className="w-3 h-3 text-muted-foreground" />
                  <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Auto Signature</span>
                </div>
                <div className="text-xs text-muted-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: signatureHtml }} />
              </div>
            )}

            {/* Attachments */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-medium uppercase tracking-wider flex items-center gap-1">
                <Paperclip className="w-3 h-3" />
                Attachments
              </Label>

              {attachments.length > 0 && (
                <div className="space-y-1">
                  {attachments.map((att) => (
                    <div key={att.id} className="flex items-center gap-2 p-1.5 rounded-md border bg-muted/30">
                      <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-medium truncate">{att.filename}</p>
                        <p className="text-[9px] text-muted-foreground">{formatFileSize(att.size)}</p>
                      </div>
                      <Button type="button" variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => removeAttachment(att.id)}>
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 px-3 py-2 border border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                <Upload className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-[11px] text-muted-foreground">Click to attach files (max 5MB each)</span>
                <input type="file" multiple className="hidden" onChange={handleFileUpload} />
              </label>
            </div>
          </div>
        </ScrollArea>

        {/* Actions */}
        <div className="flex items-center justify-between pt-3 border-t">
          <p className="text-[10px] text-muted-foreground">
            Sending as {actualEmail}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="text-xs h-8">
              Cancel
            </Button>
            <Button size="sm" onClick={handleSend} disabled={isSending} className="gap-1.5 text-xs h-8">
              {isSending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Sending...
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

export default AdvancedEmailComposer;
