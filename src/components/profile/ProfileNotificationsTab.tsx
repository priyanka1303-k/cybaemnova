import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Bell, Mail, MessageSquare, Brain, Lock } from 'lucide-react';
import { useNotificationPreferences } from '@/hooks/useNotificationPreferences';
import { Skeleton } from '@/components/ui/skeleton';

const ProfileNotificationsTab = () => {
  const { preferences, isLoading, updatePreference, getPreference } = useNotificationPreferences();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex justify-between items-center">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-6 w-12" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  const notificationCategories = [
    {
      title: 'In-App Notifications',
      icon: Bell,
      description: 'Notifications within the application',
      channel: 'in_app_enabled' as const,
      items: [
        { key: 'lead_assigned', label: 'Lead updates', description: 'New leads, status changes' },
        { key: 'deal_assigned', label: 'Deal notifications', description: 'Closure updates, payments' },
        { key: 'task_assigned', label: 'Task reminders', description: 'Due dates, assignments' },
        { key: 'client_activity', label: 'Mentions', description: 'When someone mentions you' },
      ],
    },
    {
      title: 'Email Notifications',
      icon: Mail,
      description: 'Notifications sent to your email',
      channel: 'email_enabled' as const,
      items: [
        { key: 'lead_assigned', label: 'Lead assignments', description: 'When leads are assigned to you' },
        { key: 'deal_closed', label: 'Deal closures', description: 'When deals are closed' },
        { key: 'incentive_paid', label: 'Payment notifications', description: 'Payment confirmations' },
        { key: 'target_met', label: 'Target achievements', description: 'When you meet your targets' },
      ],
    },
    {
      title: 'WhatsApp Notifications',
      icon: MessageSquare,
      description: 'Notifications via WhatsApp (if enabled)',
      channel: 'whatsapp_enabled' as const,
      items: [
        { key: 'sla_breach', label: 'Urgent alerts', description: 'High-priority notifications only' },
        { key: 'task_overdue', label: 'Callback reminders', description: 'Scheduled callback alerts' },
      ],
    },
    {
      title: 'AI Notifications',
      icon: Brain,
      description: 'AI-related notifications',
      channel: 'in_app_enabled' as const,
      items: [
        { key: 'ai_risk_alert', label: 'AI insights', description: 'New AI recommendations' },
      ],
    },
  ];

  const handleToggle = (notificationType: string, channel: 'in_app_enabled' | 'email_enabled' | 'whatsapp_enabled', value: boolean) => {
    updatePreference.mutate({
      notificationType,
      updates: { [channel]: value },
    });
  };

  return (
    <div className="space-y-6">
      {notificationCategories.map((category) => (
        <Card key={category.title}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <category.icon className="h-5 w-5" />
              {category.title}
            </CardTitle>
            <CardDescription>{category.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {category.items.map((item) => {
              const pref = getPreference(item.key);
              const isAdminEnforced = pref?.is_mandatory;
              const isEnabled = pref ? pref[category.channel] : true;
              
              return (
                <div key={`${category.title}-${item.key}`} className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`${category.channel}-${item.key}`} className="font-medium">
                        {item.label}
                      </Label>
                      {isAdminEnforced && (
                        <Badge variant="outline" className="text-xs">
                          <Lock className="h-3 w-3 mr-1" />
                          Required
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  </div>
                  <Switch
                    id={`${category.channel}-${item.key}`}
                    checked={isEnabled}
                    onCheckedChange={(checked) => handleToggle(item.key, category.channel, checked)}
                    disabled={isAdminEnforced}
                  />
                </div>
              );
            })}
          </CardContent>
        </Card>
      ))}

      <Card className="bg-muted/50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Lock className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <p className="font-medium">Admin-Enforced Notifications</p>
              <p className="text-sm text-muted-foreground">
                Some notifications are required by your organization and cannot be disabled.
                Contact your administrator if you have questions.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfileNotificationsTab;
