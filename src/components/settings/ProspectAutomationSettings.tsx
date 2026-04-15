import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

import { Zap, Mail, UserPlus, Save, Loader2, FileText, Info, Import, Eye, EyeOff, Users } from 'lucide-react';
import { useProspectAutomation } from '@/hooks/useProspectAutomation';
import { useUsers } from '@/hooks/useUsers';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const ProspectAutomationSettings: React.FC = () => {
  const { settings, isLoading, upsertSettings, isSaving } = useProspectAutomation();
  const { users = [] } = useUsers();

  const [isEnabled, setIsEnabled] = useState(false);
  const [autoAssignEnabled, setAutoAssignEnabled] = useState(true);
  const [defaultAssigneeId, setDefaultAssigneeId] = useState<string>('');
  const [autoEmailEnabled, setAutoEmailEnabled] = useState(true);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [defaultCc, setDefaultCc] = useState('');
  const [defaultBcc, setDefaultBcc] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [templateMode, setTemplateMode] = useState<'import' | 'custom'>('import');
  const [importDialogOpen, setImportDialogOpen] = useState(false);

  // Fetch all templates (email + notification)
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

      // Determine mode: if email_subject is a UUID (template ID), it's import mode
      const savedSubject = settings.email_subject || '';
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(savedSubject);
      
      if (isUuid) {
        setTemplateMode('import');
        setSelectedTemplateId(savedSubject);
        // Load the template content for preview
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

  // Auto-select introduction template if nothing is set
  useEffect(() => {
    if (emailOnlyTemplates.length > 0 && !selectedTemplateId && templateMode === 'import') {
      const introTemplate = emailOnlyTemplates.find(
        (t) => t.template_name?.toLowerCase().includes('introduction') || t.template_name?.toLowerCase().includes('prospect')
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
    if (templateMode === 'import' && selectedTemplateId) {
      upsertSettings({
        is_enabled: isEnabled,
        auto_assign_enabled: autoAssignEnabled,
        default_assignee_id: defaultAssigneeId || null,
        auto_email_enabled: autoEmailEnabled,
        email_subject: selectedTemplateId,
        email_body: selectedTemplateId,
      } as any);
    } else {
      upsertSettings({
        is_enabled: isEnabled,
        auto_assign_enabled: autoAssignEnabled,
        default_assignee_id: defaultAssigneeId || null,
        auto_email_enabled: autoEmailEnabled,
        email_subject: emailSubject,
        email_body: emailBody,
      } as any);
    }

    // Save CC/BCC via separate update (new columns)
    if (settings?.id) {
      (supabase.from('prospect_automation_settings' as any) as any)
        .update({ default_cc: defaultCc, default_bcc: defaultBcc })
        .eq('id', settings.id)
        .then(() => {});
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
                <CardDescription>Auto-assign and send introduction emails when new prospects are added</CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant={isEnabled ? 'default' : 'secondary'}>
                {isEnabled ? 'Active' : 'Disabled'}
              </Badge>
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
              <CardDescription>Automatically assign new prospects to a default sales user</CardDescription>
            </CardHeader>
            {autoAssignEnabled && (
              <CardContent className="pt-0">
                <div className="space-y-2">
                  <Label>Default Assignee</Label>
                  <Select value={defaultAssigneeId} onValueChange={setDefaultAssigneeId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select default user" />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.full_name || user.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            )}
          </Card>

          {/* Auto Email */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">Auto Introduction Email</CardTitle>
                </div>
                <Switch checked={autoEmailEnabled} onCheckedChange={setAutoEmailEnabled} />
              </div>
              <CardDescription>Automatically send an email when a prospect is created</CardDescription>
            </CardHeader>
            {autoEmailEnabled && (
              <CardContent className="pt-0 space-y-4">
                {/* CC / BCC Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      Default CC
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs">
                          <p>Comma-separated email addresses to CC on every automated prospect email.</p>
                        </TooltipContent>
                      </Tooltip>
                    </Label>
                    <Input
                      placeholder="e.g. nova@company.com, sales@company.com"
                      value={defaultCc}
                      onChange={(e) => setDefaultCc(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      Default BCC
                    </Label>
                    <Input
                      placeholder="e.g. tracking@company.com"
                      value={defaultBcc}
                      onChange={(e) => setDefaultBcc(e.target.value)}
                    />
                  </div>
                </div>

                {/* Template Source */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      Email Template
                    </Label>
                    <div className="flex items-center gap-2">
                      {/* Import from Templates Dialog */}
                      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" className="gap-1.5">
                            <Import className="h-3.5 w-3.5" />
                            Import Template
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-lg max-h-[70vh]">
                          <DialogHeader>
                            <DialogTitle>Import from Email & Notification Templates</DialogTitle>
                          </DialogHeader>
                          <Tabs defaultValue="email" className="mt-2">
                            <TabsList className="grid w-full grid-cols-2">
                              <TabsTrigger value="email">Email Templates</TabsTrigger>
                              <TabsTrigger value="notification">Notification Templates</TabsTrigger>
                            </TabsList>
                            <TabsContent value="email" className="max-h-[45vh] overflow-y-auto space-y-2 mt-3">
                              {emailOnlyTemplates.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">No email templates found.</p>
                              ) : (
                                emailOnlyTemplates.map((t) => (
                                  <div
                                    key={t.id}
                                    className="rounded-lg border p-3 hover:bg-accent/50 cursor-pointer transition-colors"
                                    onClick={() => handleImportTemplate(t.id)}
                                  >
                                    <p className="text-sm font-medium">{t.template_name}</p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                      Subject: {t.email_subject || '—'}
                                    </p>
                                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                                      {(t.email_body || t.message_content || '').replace(/<[^>]*>/g, '').slice(0, 120)}
                                    </p>
                                  </div>
                                ))
                              )}
                            </TabsContent>
                            <TabsContent value="notification" className="max-h-[45vh] overflow-y-auto space-y-2 mt-3">
                              {notificationTemplates.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">No notification templates found.</p>
                              ) : (
                                notificationTemplates.map((t) => (
                                  <div
                                    key={t.id}
                                    className="rounded-lg border p-3 hover:bg-accent/50 cursor-pointer transition-colors"
                                    onClick={() => handleImportTemplate(t.id)}
                                  >
                                    <p className="text-sm font-medium">{t.template_name}</p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                      Type: {t.template_type || 'General'}
                                    </p>
                                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                                      {(t.email_body || t.message_content || '').replace(/<[^>]*>/g, '').slice(0, 120)}
                                    </p>
                                  </div>
                                ))
                              )}
                            </TabsContent>
                          </Tabs>
                        </DialogContent>
                      </Dialog>

                      {/* Preview Toggle */}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowPreview(!showPreview)}
                        className="gap-1.5"
                      >
                        {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        {showPreview ? 'Edit' : 'Preview'}
                      </Button>
                    </div>
                  </div>

                  {/* Subject */}
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Subject</Label>
                    <Input
                      placeholder="e.g. Introduction – {{company_name}}"
                      value={emailSubject}
                      onChange={(e) => {
                        setEmailSubject(e.target.value);
                        setTemplateMode('custom');
                      }}
                    />
                  </div>

                  {/* Body - HTML Editor or Preview */}
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Body (HTML supported)</Label>
                    {showPreview ? (
                      <div className="rounded-lg border bg-background p-4 min-h-[200px] max-h-[400px] overflow-y-auto">
                        <div dangerouslySetInnerHTML={{ __html: emailBody || '<p class="text-muted-foreground">No content</p>' }} />
                      </div>
                    ) : (
                      <textarea
                        className="w-full min-h-[200px] rounded-lg border border-input bg-background px-3 py-2 text-sm font-mono resize-y focus:outline-none focus:ring-2 focus:ring-ring"
                        placeholder={`<p>Hi {{contact_name}},</p>\n<p>Thank you for connecting with us.</p>\n<p>Regards,<br/>{{company_name}} Team</p>`}
                        value={emailBody}
                        onChange={(e) => {
                          setEmailBody(e.target.value);
                          setTemplateMode('custom');
                        }}
                      />
                    )}
                  </div>

                  {/* Variable hints */}
                  <div className="flex flex-wrap gap-1.5">
                    {['{{contact_name}}', '{{company_name}}', '{{sender_name}}', '{{user_email}}', '{{company}}', '{{email}}'].map((v) => (
                      <Badge key={v} variant="outline" className="text-xs font-mono cursor-pointer hover:bg-accent"
                        onClick={() => {
                          setEmailBody(prev => prev + v);
                          setTemplateMode('custom');
                        }}
                      >
                        {v}
                      </Badge>
                    ))}
                  </div>

                  {templateMode === 'import' && selectedTemplateId && (
                    <p className="text-xs text-muted-foreground">
                      📎 Linked to template. Edit the fields above to switch to custom mode.
                    </p>
                  )}

                  {emailTemplates.length === 0 && (
                    <div className="rounded-lg border border-dashed p-4 text-center">
                      <Mail className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No templates available to import.</p>
                      <p className="text-xs text-muted-foreground">Create templates in Settings → Email & Notifications, or write custom HTML above.</p>
                    </div>
                  )}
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