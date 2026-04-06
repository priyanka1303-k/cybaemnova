import React, { useState, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Mail, Loader2, Send, Paperclip, X, FileText, Upload } from 'lucide-react';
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

const RichTextToolbar: React.FC<{ editor: any }> = ({ editor }) => {
  if (!editor) return null;

  return (
    <div className="flex items-center gap-1 p-2 border-b flex-wrap">
      <Button
        type="button"
        variant={editor.isActive('bold') ? 'default' : 'ghost'}
        size="sm"
        className="h-7 w-7 p-0 text-xs font-bold"
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        B
      </Button>
      <Button
        type="button"
        variant={editor.isActive('italic') ? 'default' : 'ghost'}
        size="sm"
        className="h-7 w-7 p-0 text-xs italic"
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        I
      </Button>
      <Button
        type="button"
        variant={editor.isActive('underline') ? 'default' : 'ghost'}
        size="sm"
        className="h-7 w-7 p-0 text-xs underline"
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        U
      </Button>
      <Separator orientation="vertical" className="h-5 mx-1" />
      <Button
        type="button"
        variant={editor.isActive('bulletList') ? 'default' : 'ghost'}
        size="sm"
        className="h-7 px-2 text-xs"
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        • List
      </Button>
      <Button
        type="button"
        variant={editor.isActive('orderedList') ? 'default' : 'ghost'}
        size="sm"
        className="h-7 px-2 text-xs"
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        1. List
      </Button>
      <Separator orientation="vertical" className="h-5 mx-1" />
      <Button
        type="button"
        variant={editor.isActive({ textAlign: 'left' }) ? 'default' : 'ghost'}
        size="sm"
        className="h-7 px-2 text-xs"
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
      >
        Left
      </Button>
      <Button
        type="button"
        variant={editor.isActive({ textAlign: 'center' }) ? 'default' : 'ghost'}
        size="sm"
        className="h-7 px-2 text-xs"
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
      >
        Center
      </Button>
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
  const { toast } = useToast();
  const { user } = useAuth();
  const { createFollowUpTasks } = useEmailFollowUps();

  const senderEmail = user?.email || '';
  const senderName = user?.user_metadata?.full_name || '';

  // Fetch profile for full_name
  const { data: userProfile } = useQuery({
    queryKey: ['user_profile_email', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase.from('profiles').select('full_name, email').eq('id', user.id).maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  const actualName = userProfile?.full_name || senderName;
  const actualEmail = userProfile?.email || senderEmail;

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
        class: 'prose prose-sm max-w-none min-h-[200px] p-3 focus:outline-none',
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

  const replacePlaceholders = (text: string) => {
    return text
      .replace(/\{\{contact_name\}\}/g, contactName || 'Sir/Madam')
      .replace(/\{\{company_name\}\}/g, entityName || 'your company')
      .replace(/\{\{sender_name\}\}/g, actualName || 'Team');
  };

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = templates.find((t: any) => t.id === templateId);
    if (template) {
      setSubject(replacePlaceholders(template.email_subject || ''));
      if (editor) {
        editor.commands.setContent(replacePlaceholders(template.email_body || ''));
      }
    }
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

  const handleSend = async () => {
    if (!to || !subject || !editor?.getHTML()) {
      toast({ title: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    setIsSending(true);
    try {
      const htmlContent = editor.getHTML();
      const ccList = cc.split(',').map(e => e.trim()).filter(Boolean);

      const result = await sendEmail({
        to,
        subject,
        html: htmlContent,
        from: actualEmail,
        ...(entityType === 'lead' ? { lead_id: entityId } : {}),
        email_type: 'manual',
        attachments: attachments.map((a) => ({ filename: a.filename, content: a.content })),
        // Pass CC and prospect info via the payload
        cc: ccList,
        prospect_id: entityType === 'prospect' ? entityId : undefined,
        sender_name: actualName,
      } as any);

      if (result.success) {
        // Auto-create follow-up reminder tasks
        try {
          await createFollowUpTasks.mutateAsync({
            emailId: result.email_id || crypto.randomUUID(),
            entityType,
            entityId,
            entityName: contactName || entityName,
          });
        } catch (e) {
          // Silently handle - follow-ups are best-effort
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
      editor?.commands.setContent('');
    }
  }, [open, defaultTo, defaultSubject]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Compose Email
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-4">
            {/* From */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">From</Label>
              <Input
                value={actualName ? `${actualName} <${actualEmail}>` : actualEmail}
                disabled
                className="bg-muted text-sm"
              />
            </div>

            {/* To */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">To <span className="text-destructive">*</span></Label>
              <Input
                type="email"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="recipient@example.com"
              />
            </div>

            {/* CC */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">CC</Label>
              <Input
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                placeholder="cc@example.com (comma-separated)"
              />
              <p className="text-[10px] text-muted-foreground">sales@cybaemtech.com is auto-added</p>
            </div>

            {/* Template Selection */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Email Template</Label>
              <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a template (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((t: any) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.template_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Subject */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Subject <span className="text-destructive">*</span></Label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Email subject"
              />
            </div>

            {/* Rich Text Editor */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Message <span className="text-destructive">*</span></Label>
              <div className="border rounded-md overflow-hidden">
                <RichTextToolbar editor={editor} />
                <EditorContent editor={editor} />
              </div>
            </div>

            {/* Attachments */}
            <div className="space-y-2">
              <Label className="text-xs font-medium flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5" />
                Attachments
              </Label>

              {attachments.length > 0 && (
                <div className="space-y-1.5">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center gap-2 p-2 rounded-md border bg-muted/50"
                    >
                      <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{att.filename}</p>
                        <p className="text-[10px] text-muted-foreground">{formatFileSize(att.size)}</p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        onClick={() => removeAttachment(att.id)}
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 px-3 py-2 border border-dashed rounded-md cursor-pointer hover:bg-muted/50 transition-colors">
                <Upload className="w-4 h-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Click to attach files (max 5MB each)</span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </label>
            </div>
          </div>
        </ScrollArea>

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t">
          <p className="text-[10px] text-muted-foreground">
            Sending as {actualEmail}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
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

export default AdvancedEmailComposer;
