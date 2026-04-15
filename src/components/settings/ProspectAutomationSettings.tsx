import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

import { Zap, Mail, UserPlus, Save, Loader2, FileText, Info } from 'lucide-react';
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

  useEffect(() => {
    if (settings) {
      setIsEnabled(settings.is_enabled ?? false);
      setAutoAssignEnabled(settings.auto_assign_enabled ?? true);
      setDefaultAssigneeId(settings.default_assignee_id || '');
      setAutoEmailEnabled(settings.auto_email_enabled ?? true);
      // Load saved template ID from email_subject field (repurposed to store template ID)
      setSelectedTemplateId((settings as any).email_template_id || settings.email_subject || '');
    }
  }, [settings]);

  // Auto-select introduction template if nothing is set
  useEffect(() => {
    if (emailTemplates.length > 0 && !selectedTemplateId) {
      const introTemplate = emailTemplates.find(
        (t) => t.template_name?.toLowerCase().includes('introduction') || t.template_name?.toLowerCase().includes('prospect')
      );
      if (introTemplate) {
        setSelectedTemplateId(introTemplate.id);
      }
    }
  }, [emailTemplates, selectedTemplateId]);

  const handleSave = () => {
    const selectedTemplate = emailTemplates.find(t => t.id === selectedTemplateId);
    upsertSettings({
      is_enabled: isEnabled,
      auto_assign_enabled: autoAssignEnabled,
      default_assignee_id: defaultAssigneeId || null,
      auto_email_enabled: autoEmailEnabled,
      // Store template reference - subject/body come from the linked template at send time
      email_subject: selectedTemplateId,
      email_body: selectedTemplate ? `__template_ref__:${selectedTemplateId}` : '',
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

  const selectedTemplate = emailTemplates.find(t => t.id === selectedTemplateId);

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

          {/* Auto Email - Linked to Email & Notification Templates */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">Auto Introduction Email</CardTitle>
                </div>
                <Switch checked={autoEmailEnabled} onCheckedChange={setAutoEmailEnabled} />
              </div>
              <CardDescription>Automatically send an email using a linked template when a prospect is created</CardDescription>
            </CardHeader>
            {autoEmailEnabled && (
              <CardContent className="pt-0 space-y-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    Email Template
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p>Select a template from Email & Notifications. The subject and body from that template will be used automatically when a prospect is created. Manage templates in Settings → Email & Notifications.</p>
                      </TooltipContent>
                    </Tooltip>
                  </Label>
                  <Select value={selectedTemplateId} onValueChange={setSelectedTemplateId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select an email template" />
                    </SelectTrigger>
                    <SelectContent>
                      {emailTemplates.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.template_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    The selected template's subject &amp; body will be auto-triggered. Manage templates in <span className="font-medium">Settings → Email &amp; Notifications</span>.
                  </p>
                </div>

                {/* Preview of selected template */}
                {selectedTemplate && (
                  <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Template Preview</p>
                    <div className="space-y-1">
                      <p className="text-sm">
                        <span className="font-medium text-foreground">Subject:</span>{' '}
                        <span className="text-muted-foreground">{selectedTemplate.email_subject || '—'}</span>
                      </p>
                      <p className="text-sm">
                        <span className="font-medium text-foreground">Body:</span>{' '}
                        <span className="text-muted-foreground line-clamp-3">
                          {selectedTemplate.email_body
                            ? selectedTemplate.email_body.replace(/<[^>]*>/g, '').slice(0, 200)
                            : '—'}
                        </span>
                      </p>
                    </div>
                  </div>
                )}

                {emailTemplates.length === 0 && (
                  <div className="rounded-lg border border-dashed p-4 text-center">
                    <Mail className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No email templates found.</p>
                    <p className="text-xs text-muted-foreground">Create templates in Settings → Email & Notifications first.</p>
                  </div>
                )}
              </CardContent>
            )}
          </Card>
        </>
      )}

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isSaving || (autoEmailEnabled && isEnabled && !selectedTemplateId)}>
          {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Save Settings
        </Button>
      </div>
    </div>
  );
};

export default ProspectAutomationSettings;
