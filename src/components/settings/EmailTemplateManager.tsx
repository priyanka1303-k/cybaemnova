import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Plus, Pencil, Trash2, Eye, Search, Mail, FileText, Loader2, RotateCcw,
  Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, AlignLeft, AlignCenter, AlignRight,
} from 'lucide-react';
import { EmailLayoutDropdown, PreviewModeToggle, wrapWithLayout, type EmailLayoutStyle, type PreviewMode, EMAIL_LAYOUTS, DEFAULT_LAYOUT } from '@/components/email/EmailLayoutSelector';
import { useToast } from '@/hooks/use-toast';
import { useTenant } from '@/contexts/TenantContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import UnderlineTiptap from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { format } from 'date-fns';

/* ── Category helpers ── */
const TEMPLATE_CATEGORIES = [
  { value: 'introduction', label: 'Introduction' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'second_follow_up', label: 'Second Follow-up' },
  { value: 'proposal', label: 'Proposal' },
  { value: 'meeting_request', label: 'Meeting Request' },
  { value: 'demo_offer', label: 'Demo Offer' },
  { value: 're_engagement', label: 'Re-engagement' },
  { value: 'service_pitch', label: 'Service Pitch' },
  { value: 'closing_push', label: 'Closing Push' },
  { value: 'thank_you', label: 'Thank You' },
  { value: 'post_meeting', label: 'Post-Meeting' },
] as const;

const DYNAMIC_VARIABLES = [
  { token: '{{contact_name}}', label: 'Contact Name' },
  { token: '{{company_name}}', label: 'Company Name' },
  { token: '{{sender_name}}', label: 'Your Name' },
  { token: '{{designation}}', label: 'Designation' },
  { token: '{{phone}}', label: 'Phone' },
  { token: '{{website}}', label: 'Website' },
];

const categoryLabel = (v: string) => TEMPLATE_CATEGORIES.find(c => c.value === v)?.label ?? v;

/* ── Toolbar button ── */
const TBtn: React.FC<{ active?: boolean; onClick: () => void; title: string; children: React.ReactNode }> = ({ active, onClick, title, children }) => (
  <Button type="button" variant="ghost" size="icon" className={`h-7 w-7 rounded ${active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'}`} onClick={onClick} title={title}>
    {children}
  </Button>
);

/* ── Rich Text Toolbar ── */
const EditorToolbar: React.FC<{ editor: any }> = ({ editor }) => {
  if (!editor) return null;
  return (
    <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-border bg-muted/30 flex-wrap">
      <TBtn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold"><Bold className="h-3.5 w-3.5" /></TBtn>
      <TBtn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic"><Italic className="h-3.5 w-3.5" /></TBtn>
      <TBtn active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline"><UnderlineIcon className="h-3.5 w-3.5" /></TBtn>
      <Separator orientation="vertical" className="h-5 mx-1" />
      <TBtn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet List"><List className="h-3.5 w-3.5" /></TBtn>
      <TBtn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered List"><ListOrdered className="h-3.5 w-3.5" /></TBtn>
      <Separator orientation="vertical" className="h-5 mx-1" />
      <TBtn active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()} title="Left"><AlignLeft className="h-3.5 w-3.5" /></TBtn>
      <TBtn active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()} title="Center"><AlignCenter className="h-3.5 w-3.5" /></TBtn>
      <TBtn active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()} title="Right"><AlignRight className="h-3.5 w-3.5" /></TBtn>

      {/* Variable insertion */}
      <Separator orientation="vertical" className="h-5 mx-1" />
      <Select onValueChange={(v) => { editor.chain().focus().insertContent(v).run(); }}>
        <SelectTrigger className="h-7 w-[140px] text-xs">
          <span className="text-muted-foreground">Insert Variable</span>
        </SelectTrigger>
        <SelectContent>
          {DYNAMIC_VARIABLES.map(v => (
            <SelectItem key={v.token} value={v.token} className="text-xs">{v.label} <span className="text-muted-foreground ml-1">{v.token}</span></SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

/* ══════════════════════════════════════════════════════ */
/*  Template Editor Dialog                               */
/* ══════════════════════════════════════════════════════ */
interface EditorDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  template?: any;
  onSave: (data: any) => void;
  saving: boolean;
}

const TemplateEditorDialog: React.FC<EditorDialogProps> = ({ open, onOpenChange, template, onSave, saving }) => {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<string>('introduction');
  const [isActive, setIsActive] = useState(true);
  const [preview, setPreview] = useState(false);
  const [layoutStyle, setLayoutStyle] = useState<EmailLayoutStyle>(DEFAULT_LAYOUT);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('desktop');

  const editor = useEditor({
    extensions: [
      StarterKit as any,
      UnderlineTiptap as any,
      TextAlign.configure({ types: ['heading', 'paragraph'] }) as any,
      Placeholder.configure({ placeholder: 'Write your email template body here...' }) as any,
    ],
    content: '',
    editorProps: {
      attributes: { class: 'prose prose-sm max-w-none focus:outline-none min-h-[200px] px-3 py-2' },
    },
  });

  // Populate on open
  React.useEffect(() => {
    if (open && template) {
      setName(template.template_name || '');
      setSubject(template.email_subject || '');
      setCategory(template.template_type || 'introduction');
      setIsActive(template.is_active ?? true);
      setLayoutStyle(template.layout_style || DEFAULT_LAYOUT);
      editor?.commands.setContent(template.email_body || template.message_content || '');
    } else if (open && !template) {
      setName('');
      setSubject('');
      setCategory('introduction');
      setIsActive(true);
      setLayoutStyle(DEFAULT_LAYOUT);
      setPreviewMode('desktop');
      editor?.commands.setContent('');
    }
  }, [open, template, editor]);

  const handleSave = () => {
    if (!name.trim() || !subject.trim()) return;
    onSave({
      id: template?.id,
      template_name: name.trim(),
      email_subject: subject.trim(),
      email_body: editor?.getHTML() || '',
      message_content: editor?.getText() || '',
      template_type: category,
      is_active: isActive,
      is_email_template: true,
      layout_style: layoutStyle,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            {template ? 'Edit Template' : 'Create New Template'}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-2">
          <div className="space-y-4 py-2">
            {/* Name + Category row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Template Name *</Label>
                <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Introduction Email" className="h-9 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TEMPLATE_CATEGORIES.map(c => (
                      <SelectItem key={c.value} value={c.value} className="text-sm">{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Subject */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Subject *</Label>
              <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Introduction – {{company_name}}" className="h-9 text-sm" />
            </div>

            {/* Active toggle + Layout */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch checked={isActive} onCheckedChange={setIsActive} />
                <Label className="text-xs">Active</Label>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <Label className="text-xs text-muted-foreground">Layout:</Label>
                <EmailLayoutDropdown value={layoutStyle} onChange={setLayoutStyle} className="w-[150px]" />
              </div>
            </div>

            {/* Body editor / preview */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium">Email Body</Label>
                <div className="flex items-center gap-2">
                  {preview && <PreviewModeToggle value={previewMode} onChange={setPreviewMode} />}
                  <Button type="button" variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => setPreview(!preview)}>
                    {preview ? <><Pencil className="h-3 w-3" /> Edit</> : <><Eye className="h-3 w-3" /> Preview</>}
                  </Button>
                </div>
              </div>

              {preview ? (
                <div className="border rounded-lg bg-muted/20 overflow-x-auto flex justify-center py-4">
                  <div
                    style={{
                      width: previewMode === 'mobile' ? '375px' : '100%',
                      maxWidth: previewMode === 'mobile' ? '375px' : undefined,
                      transition: 'width 0.3s ease',
                    }}
                    className="bg-background border rounded shadow-sm"
                  >
                    <div
                      className="prose prose-sm max-w-none min-h-[200px]"
                      dangerouslySetInnerHTML={{ __html: wrapWithLayout(editor?.getHTML() || '', layoutStyle) }}
                    />
                  </div>
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden bg-background">
                  <EditorToolbar editor={editor} />
                  <EditorContent editor={editor} />
                </div>
              )}
            </div>

            {/* Variable reference */}
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs font-medium text-muted-foreground mb-2">Available Variables</p>
              <div className="flex flex-wrap gap-1.5">
                {DYNAMIC_VARIABLES.map(v => (
                  <Badge key={v.token} variant="secondary" className="text-[10px] cursor-pointer hover:bg-accent" onClick={() => editor?.chain().focus().insertContent(v.token).run()}>
                    {v.token}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" onClick={handleSave} disabled={saving || !name.trim() || !subject.trim()}>
            {saving && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
            {template ? 'Update Template' : 'Create Template'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/* ══════════════════════════════════════════════════════ */
/*  Preview Dialog                                       */
/* ══════════════════════════════════════════════════════ */
const PreviewDialog: React.FC<{ open: boolean; onOpenChange: (o: boolean) => void; template: any }> = ({ open, onOpenChange, template }) => {
  if (!template) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-primary" />
            Preview: {template.template_name}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="text-sm">
            <span className="text-muted-foreground font-medium">Subject: </span>
            <span>{template.email_subject}</span>
          </div>
          <Separator />
          <div className="border rounded-lg p-4 bg-background prose prose-sm max-w-none min-h-[150px]" dangerouslySetInnerHTML={{ __html: template.email_body || template.message_content || '' }} />
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ══════════════════════════════════════════════════════ */
/*  Main Template Manager                                */
/* ══════════════════════════════════════════════════════ */
const EmailTemplateManager: React.FC = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const tenantId = tenant?.id;

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<any>(null);

  /* ── Fetch ── */
  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['email-templates-manager', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('message_templates')
        .select('*')
        .eq('is_email_template', true)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });

  /* ── Create/Update ── */
  const saveMutation = useMutation({
    mutationFn: async (tpl: any) => {
      if (tpl.id) {
        const { id, ...rest } = tpl;
        const { error } = await supabase.from('message_templates').update(rest).eq('id', id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('message_templates').insert({ ...tpl, tenant_id: tenantId });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-templates-manager'] });
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
      toast({ title: editingTemplate ? 'Template updated' : 'Template created' });
      setEditorOpen(false);
      setEditingTemplate(null);
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  /* ── Delete ── */
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('message_templates').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-templates-manager'] });
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
      toast({ title: 'Template deleted' });
    },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  /* ── Filter ── */
  const filtered = useMemo(() => {
    let list = templates;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((t: any) => t.template_name?.toLowerCase().includes(q) || t.email_subject?.toLowerCase().includes(q));
    }
    if (categoryFilter !== 'all') {
      list = list.filter((t: any) => t.template_type === categoryFilter);
    }
    return list;
  }, [templates, search, categoryFilter]);

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Email Templates</CardTitle>
              <Badge variant="secondary" className="text-xs">{templates.length}</Badge>
            </div>
            <Button size="sm" className="gap-1.5" onClick={() => { setEditingTemplate(null); setEditorOpen(true); }}>
              <Plus className="h-3.5 w-3.5" /> New Template
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Filters */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Search templates..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[160px] h-8 text-sm"><SelectValue placeholder="All Categories" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {TEMPLATE_CATEGORIES.map(c => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-sm text-muted-foreground">
              <Mail className="h-8 w-8 mx-auto mb-2 opacity-40" />
              No templates found.
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="text-xs">Template Name</TableHead>
                    <TableHead className="text-xs">Subject</TableHead>
                    <TableHead className="text-xs">Category</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Updated</TableHead>
                    <TableHead className="text-xs text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((t: any) => (
                    <TableRow key={t.id} className="hover:bg-muted/20">
                      <TableCell className="text-sm font-medium">{t.template_name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{t.email_subject}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">{categoryLabel(t.template_type)}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={t.is_active ? 'default' : 'secondary'} className="text-[10px]">
                          {t.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {format(new Date(t.updated_at), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setPreviewTemplate(t); setPreviewOpen(true); }}>
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditingTemplate(t); setEditorOpen(true); }}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive">
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Template</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{t.template_name}"? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteMutation.mutate(t.id)}>
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      <TemplateEditorDialog
        open={editorOpen}
        onOpenChange={o => { setEditorOpen(o); if (!o) setEditingTemplate(null); }}
        template={editingTemplate}
        onSave={(data) => saveMutation.mutate(data)}
        saving={saveMutation.isPending}
      />
      <PreviewDialog open={previewOpen} onOpenChange={setPreviewOpen} template={previewTemplate} />
    </>
  );
};

export default EmailTemplateManager;
