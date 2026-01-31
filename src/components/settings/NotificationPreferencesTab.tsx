import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Bell, Mail, MessageSquare } from 'lucide-react';
import { useNotificationPreferences, NOTIFICATION_TYPES } from '@/hooks/useNotificationPreferences';

const NotificationPreferencesTab = () => {
  const { preferences, isLoading, getPreference, updatePreference } = useNotificationPreferences();

  const handleToggle = (notificationType: string, channel: 'in_app_enabled' | 'email_enabled' | 'whatsapp_enabled', value: boolean) => {
    updatePreference.mutate({
      notificationType,
      updates: { [channel]: value },
    });
  };

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading preferences...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Notification Preferences</CardTitle>
          <CardDescription>
            Configure how you want to receive notifications for different events
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* Header */}
            <div className="grid grid-cols-[1fr,100px,100px,100px] gap-4 px-4 py-2 bg-muted rounded-md">
              <span className="font-medium">Notification Type</span>
              <span className="font-medium flex items-center gap-1 justify-center">
                <Bell className="h-4 w-4" /> In-App
              </span>
              <span className="font-medium flex items-center gap-1 justify-center">
                <Mail className="h-4 w-4" /> Email
              </span>
              <span className="font-medium flex items-center gap-1 justify-center">
                <MessageSquare className="h-4 w-4" /> WhatsApp
              </span>
            </div>

            {/* Notification Types */}
            {NOTIFICATION_TYPES.map((type) => {
              const pref = getPreference(type.key);
              const inAppEnabled = pref?.in_app_enabled ?? true;
              const emailEnabled = pref?.email_enabled ?? false;
              const whatsappEnabled = pref?.whatsapp_enabled ?? false;
              const isMandatory = pref?.is_mandatory ?? false;

              return (
                <div
                  key={type.key}
                  className="grid grid-cols-[1fr,100px,100px,100px] gap-4 px-4 py-3 border-b last:border-0 items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Label className="font-medium">{type.label}</Label>
                      {isMandatory && (
                        <Badge variant="secondary" className="text-xs">Required</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{type.description}</p>
                  </div>
                  <div className="flex justify-center">
                    <Switch
                      checked={inAppEnabled}
                      onCheckedChange={(v) => handleToggle(type.key, 'in_app_enabled', v)}
                      disabled={isMandatory}
                    />
                  </div>
                  <div className="flex justify-center">
                    <Switch
                      checked={emailEnabled}
                      onCheckedChange={(v) => handleToggle(type.key, 'email_enabled', v)}
                    />
                  </div>
                  <div className="flex justify-center">
                    <Switch
                      checked={whatsappEnabled}
                      onCheckedChange={(v) => handleToggle(type.key, 'whatsapp_enabled', v)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationPreferencesTab;
