import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

import { Zap, Mail, UserPlus, Save, Loader2, FileText } from 'lucide-react';
import { useProspectAutomation } from '@/hooks/useProspectAutomation';
import { useUsers } from '@/hooks/useUsers';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const ProspectAutomationSettings: React.FC = () => {
  const { settings, isLoading, upsertSettings, isSaving } = useProspectAutomation();
  const { users = [] } = useUsers();

  const [isEnabled, setIsEnabled] = useState(false);
  const [autoAssignEnabled, setAutoAssignEnabled] = useState(true);
  const [defaultAssigneeId, setDefaultAssigneeId] = useState<string>('');
  const [autoEmailEnabled, setAutoEmailEnabled] = useState(true);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('custom');

  const { data: emailTemplates = [] } = useQuery({
    queryKey: ['email_templates_for_automation'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('message_templates')
        .select('id, template_name, email_subject, email_body')
        .eq('is_email_template', true)
        .eq('is_active', true)
        .order('template_name');
      if (error) throw error;
      return data || [];
    },
  });

  // Auto-select introduction template on first load if no custom content set
  useEffect(() => {
    if (settings) {
      setIsEnabled(settings.is_enabled ?? false);
      setAutoAssignEnabled(settings.auto_assign_enabled ?? true);
      setDefaultAssigneeId(settings.default_assignee_id || '');
      setAutoEmailEnabled(settings.auto_email_enabled ?? true);
      setEmailSubject(settings.email_subject || '');
      setEmailBody(settings.email_body || '');
    }
  }, [settings]);

  // Auto-load default introduction template when templates load and no content is set yet
  useEffect(() => {
    if (emailTemplates.length > 0 && !emailSubject && !emailBody) {
      const introTemplate = emailTemplates.find(
        (t) => t.template_name?.toLowerCase().includes('introduction') || t.template_name?.toLowerCase().includes('prospect introduction')
      );
      if (introTemplate) {
        setSelectedTemplateId(introTemplate.id);
        if (introTemplate.email_subject) setEmailSubject(introTemplate.email_subject);
        if (introTemplate.email_body) setEmailBody(introTemplate.email_body);
      }
    }
  }, [emailTemplates]);

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (templateId === 'custom') return;
    const template = emailTemplates.find((t) => t.id === templateId);
    if (template) {
      if (template.email_subject) setEmailSubject(template.email_subject);
      if (template.email_body) setEmailBody(template.email_body);
    }
  };

  const handleSave = () => {
    upsertSettings({
      is_enabled: isEnabled,
      auto_assign_enabled: autoAssignEnabled,
      default_assignee_id: defaultAssigneeId || null,
      auto_email_enabled: autoEmailEnabled,
      email_subject: emailSubject,
      email_body: emailBody,
    });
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
              <CardDescription>Send an introduction email via SMTP when a prospect is created</CardDescription>
            </CardHeader>
            {autoEmailEnabled && (
              <CardContent className="pt-0 space-y-4">
                {/* Template Selector */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    Load from Email Template
                  </Label>
                  <Select value={selectedTemplateId} onValueChange={handleTemplateSelect}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a template or write custom" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="custom">✏️ Write Custom</SelectItem>
                      {emailTemplates.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.template_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Select a template from Email &amp; Notifications to auto-fill subject and body, or write your own.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Email Subject</Label>
                  <Input
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Introduction – {{company_name}}"
                  />
                  <p className="text-xs text-muted-foreground">
                    Variables: {'{{contact_name}}'}, {'{{company}}'}, {'{{company_name}}'}, {'{{service_type}}'}, {'{{sender_name}}'}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Email Body</Label>
                  <Textarea
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    rows={10}
                    placeholder="Enter email template..."
                  />
                  <p className="text-xs text-muted-foreground">
                    Variables: {'{{contact_name}}'}, {'{{company}}'}, {'{{company_name}}'}, {'{{service_type}}'}, {'{{sender_name}}'}
                  </p>
                </div>
              </CardContent>
            )}
          </Card>
        </>
      )}

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Settings
        </Button>
      </div>
    </div>
  );
};

export default ProspectAutomationSettings;
