import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History, User, Camera, Key, Settings } from 'lucide-react';
import { useUserProfile, ProfileAuditLog } from '@/hooks/useUserProfile';
import { format, formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';

const ProfileActivityTab = () => {
  const { auditLogs, isLoading } = useUserProfile();

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'avatar_changed':
        return Camera;
      case 'password_changed':
        return Key;
      case 'profile_updated':
        return User;
      default:
        return Settings;
    }
  };

  const getActionLabel = (action: string, field?: string | null) => {
    switch (action) {
      case 'avatar_changed':
        return 'Changed profile photo';
      case 'password_changed':
        return 'Changed password';
      case 'profile_updated':
        return `Updated ${field?.replace('_', ' ') || 'profile'}`;
      default:
        return action.replace(/_/g, ' ');
    }
  };

  const getActionVariant = (action: string): 'default' | 'secondary' | 'outline' => {
    switch (action) {
      case 'password_changed':
        return 'default';
      case 'avatar_changed':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-start gap-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Profile Activity
        </CardTitle>
        <CardDescription>
          Recent changes to your profile
        </CardDescription>
      </CardHeader>
      <CardContent>
        {auditLogs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No activity recorded yet</p>
            <p className="text-sm">Your profile changes will appear here</p>
          </div>
        ) : (
          <ScrollArea className="h-[500px] pr-4">
            <div className="space-y-4">
              {auditLogs.map((log) => {
                const Icon = getActionIcon(log.action);
                
                return (
                  <div key={log.id} className="flex items-start gap-4 p-4 rounded-lg bg-muted/50">
                    <div className="rounded-full bg-background p-2 border">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium">
                          {getActionLabel(log.action, log.field_changed)}
                        </p>
                        <Badge variant={getActionVariant(log.action)}>
                          {log.action.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                      
                      {log.field_changed && log.old_value !== log.new_value && (
                        <div className="text-sm text-muted-foreground">
                          {log.old_value && (
                            <span className="line-through mr-2">{log.old_value}</span>
                          )}
                          {log.new_value && (
                            <span className="text-foreground">{log.new_value}</span>
                          )}
                        </div>
                      )}
                      
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                        <span className="mx-2">•</span>
                        {format(new Date(log.created_at), 'PPp')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};

export default ProfileActivityTab;
