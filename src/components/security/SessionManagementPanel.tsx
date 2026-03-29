import { useState } from 'react';
import { useSessionManagement } from '@/hooks/useSessionManagement';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Monitor, Smartphone, Globe, LogOut, Shield } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

const SessionManagementPanel = () => {
  const { sessions, activeSessions, isLoading, terminateSession, terminateAllUserSessions } = useSessionManagement();
  const { toast } = useToast();

  const handleTerminate = async (sessionId: string) => {
    try {
      await terminateSession.mutateAsync({ sessionId, reason: 'Terminated by admin' });
      toast({ title: 'Session terminated successfully' });
    } catch {
      toast({ title: 'Failed to terminate session', variant: 'destructive' });
    }
  };

  if (isLoading) return <div className="text-muted-foreground text-sm p-4">Loading sessions...</div>;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Shield className="h-4 w-4" />
          Active Sessions
          <Badge variant="secondary" className="ml-auto">{activeSessions.length} active</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No sessions found</p>
        ) : (
          sessions.map((session: any) => (
            <div key={session.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
              <div className="flex items-center gap-3">
                {session.parsedUA?.device === 'Mobile' ? (
                  <Smartphone className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <Monitor className="h-5 w-5 text-muted-foreground" />
                )}
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {session.parsedUA?.browser} on {session.parsedUA?.os}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {session.ip_address && <span>{session.ip_address}</span>}
                    {session.location && (
                      <span className="flex items-center gap-1">
                        <Globe className="h-3 w-3" /> {session.location}
                      </span>
                    )}
                    <span>· {formatDistanceToNow(new Date(session.last_active_at), { addSuffix: true })}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={session.is_active ? 'default' : 'secondary'}>
                  {session.is_active ? 'Active' : 'Ended'}
                </Badge>
                {session.is_active && (
                  <Button
                    size="sm"
                    variant="destructive"
                    className="h-7 text-xs"
                    onClick={() => handleTerminate(session.id)}
                    disabled={terminateSession.isPending}
                  >
                    <LogOut className="h-3 w-3 mr-1" />
                    End
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
};

export default SessionManagementPanel;
