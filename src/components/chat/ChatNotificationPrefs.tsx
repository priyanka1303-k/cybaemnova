import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, AtSign, CheckSquare, MessageCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ChatNotificationPrefs {
  id: string;
  user_id: string;
  new_message: boolean;
  mentions: boolean;
  actions_created: boolean;
  client_replies: boolean;
}

const ChatNotificationPrefs: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: prefs, isLoading } = useQuery({
    queryKey: ['chat_notification_prefs'],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return null;

      const { data, error } = await supabase
        .from('chat_notification_prefs')
        .select('*')
        .eq('user_id', userData.user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      // If no prefs exist, create default
      if (!data) {
        const { data: newPrefs, error: insertError } = await supabase
          .from('chat_notification_prefs')
          .insert({
            user_id: userData.user.id,
            new_message: true,
            mentions: true,
            actions_created: true,
            client_replies: true,
          })
          .select()
          .single();

        if (insertError) throw insertError;
        return newPrefs as ChatNotificationPrefs;
      }

      return data as ChatNotificationPrefs;
    },
  });

  const updatePrefs = useMutation({
    mutationFn: async (updates: Partial<ChatNotificationPrefs>) => {
      if (!prefs?.id) throw new Error('No preferences found');

      const { error } = await supabase
        .from('chat_notification_prefs')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', prefs.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat_notification_prefs'] });
      toast({ title: 'Preferences updated' });
    },
    onError: () => {
      toast({ title: 'Failed to update preferences', variant: 'destructive' });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-4">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  const preferences = [
    {
      key: 'new_message' as const,
      label: 'New messages',
      description: 'Get notified when you receive a new message',
      icon: MessageCircle,
    },
    {
      key: 'mentions' as const,
      label: '@Mentions',
      description: 'Get notified when someone mentions you',
      icon: AtSign,
    },
    {
      key: 'actions_created' as const,
      label: 'Actions created',
      description: 'Get notified when a task or action is created from chat',
      icon: CheckSquare,
    },
    {
      key: 'client_replies' as const,
      label: 'Client replies',
      description: 'Get notified when a client responds in a chat',
      icon: Bell,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Bell className="w-5 h-5" />
          Chat Notifications
        </CardTitle>
        <CardDescription>Configure how you receive chat notifications</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {preferences.map((pref) => (
          <div key={pref.key} className="flex items-center justify-between py-2">
            <div className="flex items-start gap-3">
              <pref.icon className="w-4 h-4 mt-0.5 text-muted-foreground" />
              <div className="space-y-0.5">
                <Label htmlFor={pref.key} className="font-medium">
                  {pref.label}
                </Label>
                <p className="text-sm text-muted-foreground">{pref.description}</p>
              </div>
            </div>
            <Switch
              id={pref.key}
              checked={prefs?.[pref.key] ?? true}
              onCheckedChange={(checked) => updatePrefs.mutate({ [pref.key]: checked })}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

export default ChatNotificationPrefs;
