import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Mail, Clock, Paperclip, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface EmailHistoryPanelProps {
  entityType: 'prospect' | 'lead';
  entityId: string;
}

const EmailHistoryPanel: React.FC<EmailHistoryPanelProps> = ({ entityType, entityId }) => {
  const { data: emails = [], isLoading } = useQuery({
    queryKey: ['email_history', entityType, entityId],
    queryFn: async (): Promise<any[]> => {
      if (entityType === 'lead') {
        const { data, error } = await supabase
          .from('email_logs')
          .select('id, subject, recipient_email, sender_email, status, direction, email_type, body_preview, attachments, sent_at, created_at')
          .eq('lead_id', entityId)
          .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
      }
      // prospect
      const { data, error } = await supabase
        .from('email_logs')
        .select('id, subject, recipient_email, sender_email, status, direction, email_type, body_preview, attachments, sent_at, created_at')
        .eq('prospect_id' as any, entityId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          <p className="text-sm">Loading email history...</p>
        </CardContent>
      </Card>
    );
  }

  if (emails.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          <Mail className="w-10 h-10 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No emails sent yet</p>
          <p className="text-xs mt-1">Use the Send Email button to start communication</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-2">
      {emails.map((email: any) => (
        <Card key={email.id} className="overflow-hidden">
          <CardContent className="p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {email.direction === 'outgoing' ? (
                  <ArrowUpRight className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <ArrowDownLeft className="w-4 h-4 text-green-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{email.subject}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    To: {email.recipient_email}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge
                  variant={
                    email.status === 'sent' ? 'default' :
                    email.status === 'delivered' ? 'default' :
                    email.status === 'opened' ? 'secondary' :
                    'destructive'
                  }
                  className="text-[10px]"
                >
                  {email.status}
                </Badge>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {email.sent_at
                  ? formatDistanceToNow(new Date(email.sent_at), { addSuffix: true })
                  : formatDistanceToNow(new Date(email.created_at), { addSuffix: true })}
              </span>
              <span>From: {email.sender_email}</span>
              {email.attachments && email.attachments.length > 0 && (
                <span className="flex items-center gap-1">
                  <Paperclip className="w-3 h-3" />
                  {email.attachments.length} file(s)
                </span>
              )}
            </div>

            {email.body_preview && (
              <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                {email.body_preview.replace(/<[^>]*>/g, '')}
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default EmailHistoryPanel;
