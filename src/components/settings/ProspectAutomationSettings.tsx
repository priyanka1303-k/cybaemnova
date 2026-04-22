import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';

import {
  Zap, Mail, UserPlus, Save, Loader2, FileText, Info, Import, Eye, EyeOff,
  Users, Pen, Building2, Sparkles, Send, Signature,
} from 'lucide-react';
import { useProspectAutomation } from '@/hooks/useProspectAutomation';
import { useUsers } from '@/hooks/useUsers';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useEmailSignatures } from '@/hooks/useEmailBranding';
import { useToast } from '@/hooks/use-toast';

const IndustryContentManager = lazy(() => import('@/components/settings/IndustryContentManager'));
const ProspectEmailPreview = lazy(() => import('@/components/settings/ProspectEmailPreview'));

const TEMPLATE_VARIABLES = [
  { key: '{{contact_name}}', label: 'Contact Name' },
  { key: '{{company}}', label: 'Company' },
  { key: '{{company_name}}', label: 'Your Company' },
  { key: '{{sender_name}}', label: 'Sender Name' },
  { key: '{{user_email}}', label: 'Your Email' },
  { key: '{{designation}}', label: 'Designation' },
  { key: '{{phone}}', label: 'Phone' },
  { key: '{{website}}', label: 'Website' },
  { key: '{{email}}', label: 'Prospect Email' },
  { key: '{{industry_intro}}', label: 'Industry Intro', isIndustry: true },
  { key: '{{industry_services}}', label: 'Industry Services', isIndustry: true },
  { key: '{{industry_cta}}', label: 'Industry CTA', isIndustry: true },
  { key: '{{signature}}', label: 'Signature' },
];

const ProspectAutomationSettings: React.FC = () => {
  const { settings, isLoading, upsertSettings, isSaving } = useProspectAutomation();
  const { users = [] } = useUsers();
  const { signatures } = useEmailSignatures();
  const { toast } = useToast();

  const [isEnabled, setIsEnabled] = useState(false);
  const [autoAssignEnabled, setAutoAssignEnabled] = useState(true);
  const [defaultAssigneeId, setDefaultAssigneeId] = useState('');
  const [autoEmailEnabled, setAutoEmailEnabled] = useState(true);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [defaultCc, setDefaultCc] = useState('');
  const [defaultBcc, setDefaultBcc] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [templateMode, setTemplateMode] = useState<'import' | 'custom'>('import');
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [industryEnabled, setIndustryEnabled] = useState(false);
  const [aiEnhanceEnabled, setAiEnhanceEnabled] = useState(false);
  const [defaultSignatureId, setDefaultSignatureId] = useState('');
  const [activeTab, setActiveTab] = useState('template');
  const [testSending, setTestSending] = useState(false);
  const [notesAiEnabled, setNotesAiEnabled] = useState(false);
  const [notesAiPrompt, setNotesAiPrompt] = useState('');

  // Fetch templates
  const { data: emailTemplates = [] } = useQuery({
    queryKey: ['email_templates_for_automation'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('message_templates')
        .select('id, template_name, template_type, email_subject, email_body, message_content, is_email_template')
        .eq('is_active', true)
        .order('template_name');
      if (error) throw error;
      return data || [];
    },
  });

  const emailOnlyTemplates = emailTemplates.filter(t => t.is_email_template);
  const notificationTemplates = emailTemplates.filter(t => !t.is_email_template);

  useEffect(() => {
    if (settings) {
      setIsEnabled(settings.is_enabled ?? false);
      setAutoAssignEnabled(settings.auto_assign_enabled ?? true);
      setDefaultAssigneeId(settings.default_assignee_id || '');
      setAutoEmailEnabled(settings.auto_email_enabled ?? true);
      setDefaultCc((settings as any).default_cc || '');
      setDefaultBcc((settings as any).default_bcc || '');
      setIndustryEnabled((settings as any).industry_personalization_enabled ?? false);
      setAiEnhanceEnabled((settings as any).ai_enhancement_enabled ?? false);
      setDefaultSignatureId((settings as any).default_signature_id || '');
      setNotesAiEnabled((settings as any).notes_ai_email_enabled ?? false);
      setNotesAiPrompt((settings as any).notes_ai_prompt_override || '');

      const savedSubject = settings.email_subject || '';
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(savedSubject);

      if (isUuid) {
        setTemplateMode('import');
        setSelectedTemplateId(savedSubject);
        const tmpl = emailTemplates.find(t => t.id === savedSubject);
        if (tmpl) {
          setEmailSubject(tmpl.email_subject || '');
          setEmailBody(tmpl.email_body || tmpl.message_content || '');
        }
      } else if (savedSubject || settings.email_body) {
        setTemplateMode('custom');
        setEmailSubject(savedSubject);
        setEmailBody(settings.email_body || '');
      }
    }
  }, [settings, emailTemplates]);

  useEffect(() => {
    if (emailOnlyTemplates.length > 0 && !selectedTemplateId && templateMode === 'import') {
      const introTemplate = emailOnlyTemplates.find(
        t => t.template_name?.toLowerCase().includes('introduction') || t.template_name?.toLowerCase().includes('prospect')
      );
      if (introTemplate) {
        setSelectedTemplateId(introTemplate.id);
        setEmailSubject(introTemplate.email_subject || '');
        setEmailBody(introTemplate.email_body || introTemplate.message_content || '');
      }
    }
  }, [emailOnlyTemplates, selectedTemplateId, templateMode]);

  const handleImportTemplate = (templateId: string) => {
    const tmpl = emailTemplates.find(t => t.id === templateId);
    if (tmpl) {
      setEmailSubject(tmpl.email_subject || '');
      setEmailBody(tmpl.email_body || tmpl.message_content || '');
      setSelectedTemplateId(templateId);
      setTemplateMode('import');
      setImportDialogOpen(false);
    }
  };

  const handleSave = () => {
    const payload: any = {
      is_enabled: isEnabled,
      auto_assign_enabled: autoAssignEnabled,
      default_assignee_id: defaultAssigneeId || null,
      auto_email_enabled: autoEmailEnabled,
      industry_personalization_enabled: industryEnabled,
      ai_enhancement_enabled: aiEnhanceEnabled,
      default_signature_id: defaultSignatureId || null,
      notes_ai_email_enabled: notesAiEnabled,
      notes_ai_prompt_override: notesAiPrompt.trim() || null,
    };

    if (templateMode === 'import' && selectedTemplateId) {
      payload.email_subject = selectedTemplateId;
      payload.email_body = selectedTemplateId;
    } else {
      payload.email_subject = emailSubject;
      payload.email_body = emailBody;
    }

    upsertSettings(payload);

    if (settings?.id) {
      (supabase.from('prospect_automation_settings' as any) as any)
        .update({ default_cc: defaultCc, default_bcc: defaultBcc })
        .eq('id', settings.id)
        .then(() => {});
    }
  };

  const handleTestEmail = async () => {
    setTestSending(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user?.email) throw new Error('No user email');

      const { data, error } = await supabase.functions.invoke('send-email', {
        body: {
          to: userData.user.email,
          subject: `[TEST] ${emailSubject || 'Prospect Introduction'}`,
          html: emailBody || '<p>This is a test email from Prospect Automation</p>',
          email_type: 'prospect_test',
          module_source: 'prospect_automation_test',
          test_mode: true,
        },
      });

      if (error) throw error;
      toast({ title: 'Test email sent!', description: `Sent to ${userData.user.email}` });
    } catch (err: any) {
      toast({ title: 'Test email failed', description: err.message, variant: 'destructive' });
    } finally {
      setTestSending(false);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Zap className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Prospect Automation</CardTitle>
                <CardDescription>Auto-assign, send branded emails, and personalize by industry</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={isEnabled ? 'default' : 'secondary'}>{isEnabled ? 'Active' : 'Disabled'}</Badge>
              <Switch checked={isEnabled} onCheckedChange={setIsEnabled} />
            </div>
          </div>
        </CardHeader>
      </Card>

      {isEnabled && (
        <>
          {/* Auto Assignment */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">Auto-Assignment</CardTitle>
                </div>
                <Switch checked={autoAssignEnabled} onCheckedChange={setAutoAssignEnabled} />
              </div>
            </CardHeader>
            {autoAssignEnabled && (
              <CardContent className="pt-0">
                <div className="space-y-2">
                  <Label>Default Assignee</Label>
                  <Select value={defaultAssigneeId} onValueChange={setDefaultAssigneeId}>
                    <SelectTrigger><SelectValue placeholder="Select default user" /></SelectTrigger>
                    <SelectContent>
                      {users.map(user => (
                        <SelectItem key={user.id} value={user.id}>{user.full_name || user.email}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            )}
          </Card>

          {/* Email System - Tabbed */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">Auto Introduction Email</CardTitle>
                </div>
                <Switch checked={autoEmailEnabled} onCheckedChange={setAutoEmailEnabled} />
              </div>
              <CardDescription>Premium branded email with signature, industry personalization & preview</CardDescription>
            </CardHeader>
            {autoEmailEnabled && (
              <CardContent className="pt-0 space-y-4">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
                  <TabsList className="bg-muted/50 border">
                    <TabsTrigger value="template" className="gap-1.5 text-xs"><FileText className="h-3.5 w-3.5" />Template</TabsTrigger>
                    <TabsTrigger value="signature" className="gap-1.5 text-xs"><Signature className="h-3.5 w-3.5" />Signature</TabsTrigger>
                    <TabsTrigger value="industry" className="gap-1.5 text-xs"><Building2 className="h-3.5 w-3.5" />Industry</TabsTrigger>
                    <TabsTrigger value="recipients" className="gap-1.5 text-xs"><Users className="h-3.5 w-3.5" />CC/BCC</TabsTrigger>
                    <TabsTrigger value="preview" className="gap-1.5 text-xs"><Eye className="h-3.5 w-3.5" />Preview</TabsTrigger>
                  </TabsList>

                  {/* Template Tab */}
                  <TabsContent value="template" className="space-y-4 mt-0">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-medium">Email Template</Label>
                      <div className="flex gap-2">
                        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm" className="gap-1.5">
                              <Import className="h-3.5 w-3.5" />Import Template
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-lg max-h-[70vh]">
                            <DialogHeader>
                              <DialogTitle>Import from Email & Notification Templates</DialogTitle>
                            </DialogHeader>
                            <Tabs defaultValue="email" className="mt-2">
                              <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="email">Email Templates</TabsTrigger>
                                <TabsTrigger value="notification">Notification</TabsTrigger>
                              </TabsList>
                              <TabsContent value="email" className="max-h-[45vh] overflow-y-auto space-y-2 mt-3">
                                {emailOnlyTemplates.length === 0 ? (
                                  <p className="text-sm text-muted-foreground text-center py-4">No email templates found.</p>
                                ) : emailOnlyTemplates.map(t => (
                                  <div key={t.id} className="rounded-lg border p-3 hover:bg-accent/50 cursor-pointer transition-colors" onClick={() => handleImportTemplate(t.id)}>
                                    <p className="text-sm font-medium">{t.template_name}</p>
                                    <p className="text-xs text-muted-foreground mt-1">Subject: {t.email_subject || '—'}</p>
                                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{(t.email_body || t.message_content || '').replace(/<[^>]*>/g, '').slice(0, 120)}</p>
                                  </div>
                                ))}
                              </TabsContent>
                              <TabsContent value="notification" className="max-h-[45vh] overflow-y-auto space-y-2 mt-3">
                                {notificationTemplates.length === 0 ? (
                                  <p className="text-sm text-muted-foreground text-center py-4">No notification templates found.</p>
                                ) : notificationTemplates.map(t => (
                                  <div key={t.id} className="rounded-lg border p-3 hover:bg-accent/50 cursor-pointer transition-colors" onClick={() => handleImportTemplate(t.id)}>
                                    <p className="text-sm font-medium">{t.template_name}</p>
                                    <p className="text-xs text-muted-foreground mt-1">Type: {t.template_type || 'General'}</p>
                                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{(t.email_body || t.message_content || '').replace(/<[^>]*>/g, '').slice(0, 120)}</p>
                                  </div>
                                ))}
                              </TabsContent>
                            </Tabs>
                          </DialogContent>
                        </Dialog>
                        <Button variant="ghost" size="sm" onClick={() => setShowPreview(!showPreview)} className="gap-1.5">
                          {showPreview ? <Pen className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {showPreview ? 'Edit' : 'HTML Preview'}
                        </Button>
                      </div>
                    </div>

                    {/* Subject */}
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">Subject</Label>
                      <Input
                        placeholder="e.g. Introduction – {{company_name}}"
                        value={emailSubject}
                        onChange={e => { setEmailSubject(e.target.value); setTemplateMode('custom'); }}
                      />
                    </div>

                    {/* Body */}
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">Body (HTML supported)</Label>
                      {showPreview ? (
                        <div className="rounded-lg border bg-background p-4 min-h-[200px] max-h-[400px] overflow-y-auto">
                          <div dangerouslySetInnerHTML={{ __html: emailBody || '<p class="text-muted-foreground">No content</p>' }} />
                        </div>
                      ) : (
                        <textarea
                          className="w-full min-h-[200px] rounded-lg border border-input bg-background px-3 py-2 text-sm font-mono resize-y focus:outline-none focus:ring-2 focus:ring-ring"
                          placeholder={`<p>Hi {{contact_name}},</p>\n<p>{{industry_intro}}</p>\n<p>{{industry_services}}</p>\n<p>{{industry_cta}}</p>\n<p>{{signature}}</p>`}
                          value={emailBody}
                          onChange={e => { setEmailBody(e.target.value); setTemplateMode('custom'); }}
                        />
                      )}
                    </div>

                    {/* Variables */}
                    <div>
                      <Label className="text-xs text-muted-foreground mb-2 block">Click to insert variable</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {TEMPLATE_VARIABLES.map(v => (
                          <Badge
                            key={v.key}
                            variant={v.isIndustry ? 'default' : 'outline'}
                            className={`text-xs font-mono cursor-pointer hover:bg-accent transition-colors ${v.isIndustry ? 'bg-primary/10 text-primary border-primary/20' : ''}`}
                            onClick={() => { setEmailBody(prev => prev + v.key); setTemplateMode('custom'); }}
                          >
                            {v.key}
                            <span className="ml-1 text-[9px] opacity-60">{v.label}</span>
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {templateMode === 'import' && selectedTemplateId && (
                      <p className="text-xs text-muted-foreground">📎 Linked to template. Edit fields to switch to custom mode.</p>
                    )}
                  </TabsContent>

                  {/* Signature Tab */}
                  <TabsContent value="signature" className="space-y-4 mt-0">
                    <div>
                      <Label className="text-sm font-medium flex items-center gap-2">
                        <Signature className="h-4 w-4 text-primary" />
                        Default Signature for Automation
                      </Label>
                      <p className="text-xs text-muted-foreground mt-1">Select which signature to auto-attach to prospect emails. Manage signatures in Settings → Email & Communication.</p>
                    </div>

                    <Select value={defaultSignatureId} onValueChange={setDefaultSignatureId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Use sender's default signature" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">Auto (Sender's Default)</SelectItem>
                        {signatures.map(sig => (
                          <SelectItem key={sig.id} value={sig.id}>
                            {sig.signature_name || sig.display_name || 'Unnamed'} ({sig.layout_style})
                            {sig.is_default && ' ⭐'}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {signatures.length === 0 && (
                      <div className="rounded-lg border border-dashed p-4 text-center">
                        <Signature className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">No signatures created yet.</p>
                        <p className="text-xs text-muted-foreground">Create signatures in Settings → Email & Communication → Signature Manager.</p>
                      </div>
                    )}

                    {defaultSignatureId && defaultSignatureId !== 'auto' && (() => {
                      const sig = signatures.find(s => s.id === defaultSignatureId);
                      if (!sig) return null;
                      return (
                        <Card className="bg-muted/30">
                          <CardContent className="py-3 space-y-1">
                            <p className="text-sm font-medium">{sig.display_name}</p>
                            {sig.designation && <p className="text-xs text-muted-foreground">{sig.designation}</p>}
                            {sig.email && <p className="text-xs text-muted-foreground">✉ {sig.email}</p>}
                            {sig.phone && <p className="text-xs text-muted-foreground">📞 {sig.phone}</p>}
                            <Badge variant="outline" className="text-[10px] mt-1">{sig.layout_style} layout</Badge>
                          </CardContent>
                        </Card>
                      );
                    })()}
                  </TabsContent>

                  {/* Industry Tab */}
                  <TabsContent value="industry" className="space-y-4 mt-0">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-primary" />
                          Industry Personalization
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">Auto-inject industry-specific content based on prospect's service category</p>
                      </div>
                      <Switch checked={industryEnabled} onCheckedChange={setIndustryEnabled} />
                    </div>

                    {industryEnabled && (
                      <>
                        <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/30 border">
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-primary" />
                            <div>
                              <p className="text-xs font-medium">AI Enhancement</p>
                              <p className="text-[10px] text-muted-foreground">Auto-generate industry content with AI when no match is found</p>
                            </div>
                          </div>
                          <Switch checked={aiEnhanceEnabled} onCheckedChange={setAiEnhanceEnabled} />
                        </div>

                        <Separator />

                        <Suspense fallback={<div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin" /></div>}>
                          <IndustryContentManager />
                        </Suspense>
                      </>
                    )}
                  </TabsContent>

                  {/* CC/BCC Tab */}
                  <TabsContent value="recipients" className="space-y-4 mt-0">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="flex items-center gap-2">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />Default CC
                          <Tooltip>
                            <TooltipTrigger asChild><Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" /></TooltipTrigger>
                            <TooltipContent side="top" className="max-w-xs"><p>Comma-separated emails to CC on every automated prospect email.</p></TooltipContent>
                          </Tooltip>
                        </Label>
                        <Input placeholder="e.g. nova@company.com, sales@company.com" value={defaultCc} onChange={e => setDefaultCc(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-2">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />Default BCC
                        </Label>
                        <Input placeholder="e.g. tracking@company.com" value={defaultBcc} onChange={e => setDefaultBcc(e.target.value)} />
                      </div>
                    </div>
                  </TabsContent>

                  {/* Preview Tab */}
                  <TabsContent value="preview" className="space-y-4 mt-0">
                    <Suspense fallback={<div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin" /></div>}>
                      <ProspectEmailPreview
                        subject={emailSubject}
                        body={emailBody}
                      />
                    </Suspense>

                    <div className="flex justify-end">
                      <Button variant="outline" size="sm" onClick={handleTestEmail} disabled={testSending} className="gap-1.5">
                        {testSending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                        Send Test Email
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            )}
          </Card>
          {/* Smart AI – Notes-based personalization */}
          <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">Smart AI Email (Notes-based)</CardTitle>
                  <Badge variant="outline" className="text-[10px] gap-1"><Sparkles className="h-2.5 w-2.5" />AI</Badge>
                </div>
                <Switch checked={notesAiEnabled} onCheckedChange={setNotesAiEnabled} />
              </div>
              <CardDescription>
                When enabled, AI analyzes the prospect's <strong>Notes</strong> &amp; <strong>Description</strong> to generate a personalized intro email (industry, requirement, solution pitch). Falls back to your default template when notes are empty.
              </CardDescription>
            </CardHeader>
            {notesAiEnabled && (
              <CardContent className="pt-0 space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground flex items-center gap-2">
                    Custom AI Instructions (optional)
                    <Tooltip>
                      <TooltipTrigger asChild><Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" /></TooltipTrigger>
                      <TooltipContent side="top" className="max-w-sm">
                        <p>Override how the AI writes emails. Leave empty for the smart default focused on industry, pain points and a relevant pitch.</p>
                      </TooltipContent>
                    </Tooltip>
                  </Label>
                  <textarea
                    className="w-full min-h-[110px] rounded-lg border border-input bg-background px-3 py-2 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="e.g. Write in a friendly consultative tone, max 120 words, always end with an offer for a free 15-min discovery call."
                    value={notesAiPrompt}
                    onChange={e => setNotesAiPrompt(e.target.value)}
                  />
                </div>
                <div className="rounded-lg border bg-muted/30 px-3 py-2 text-xs text-muted-foreground space-y-1">
                  <p className="font-medium text-foreground">How it works</p>
                  <p>• Triggers automatically when a prospect is created with notes/description.</p>
                  <p>• Skips AI and uses your default template if notes are empty.</p>
                  <p>• Signature, branding header &amp; footer are appended automatically.</p>
                </div>
              </CardContent>
            )}
          </Card>
        </>
      )}

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isSaving || (autoEmailEnabled && isEnabled && !emailSubject && !selectedTemplateId)}>
          {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Settings
        </Button>
      </div>
    </div>
  );
};

export default ProspectAutomationSettings;
