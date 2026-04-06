import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Mail, ArrowDownLeft, ArrowUpRight, RefreshCw, Loader2, ChevronDown, ChevronUp,
  Paperclip, Clock,
} from 'lucide-react';
import { useEmailOAuth, EmailThread, EmailMessage } from '@/hooks/useEmailOAuth';
import { formatDistanceToNow, format } from 'date-fns';

interface EmailThreadViewerProps {
  entityType: 'lead' | 'prospect' | 'client';
  entityId: string;
}

const EmailThreadViewer: React.FC<EmailThreadViewerProps> = ({ entityType, entityId }) => {
  const { accounts, isSyncing, syncEmails, fetchThreads, fetchMessages } = useEmailOAuth();
  const [threads, setThreads] = useState<EmailThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<EmailMessage[]>([]);
  const [isLoadingThreads, setIsLoadingThreads] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [expandedMessages, setExpandedMessages] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadThreads();
  }, [entityType, entityId]);

  const loadThreads = async () => {
    setIsLoadingThreads(true);
    const data = await fetchThreads(entityType, entityId);
    setThreads(data);
    setIsLoadingThreads(false);
  };

  const loadMessages = async (threadId: string) => {
    setSelectedThreadId(threadId);
    setIsLoadingMessages(true);
    const data = await fetchMessages(threadId);
    setMessages(data);
    // Auto-expand last message
    if (data.length > 0) {
      setExpandedMessages(new Set([data[data.length - 1].id]));
    }
    setIsLoadingMessages(false);
  };

  const toggleMessage = (id: string) => {
    setExpandedMessages(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSync = async () => {
    if (accounts.length === 0) return;
    const entityIds = { [`${entityType}_id`]: entityId };
    await syncEmails(accounts[0].id, entityIds);
    loadThreads();
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="h-4 w-4 text-primary" />
            Email Conversations
          </CardTitle>
          <div className="flex items-center gap-2">
            {accounts.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleSync} disabled={isSyncing} className="gap-1">
                {isSyncing ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                Sync
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoadingThreads ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            Loading conversations...
          </div>
        ) : threads.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Mail className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No email conversations yet.</p>
            {accounts.length > 0 && (
              <Button variant="link" size="sm" onClick={handleSync} className="mt-2">
                Sync emails now
              </Button>
            )}
          </div>
        ) : selectedThreadId ? (
          /* Thread detail view */
          <div className="space-y-3">
            <Button variant="ghost" size="sm" onClick={() => { setSelectedThreadId(null); setMessages([]); }}>
              ← Back to conversations
            </Button>
            <ScrollArea className="h-[400px]">
              {isLoadingMessages ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : (
                <div className="space-y-2">
                  {messages.map((msg) => {
                    const isExpanded = expandedMessages.has(msg.id);
                    const isInbound = msg.direction === 'inbound';
                    return (
                      <div
                        key={msg.id}
                        className={`rounded-lg border p-3 cursor-pointer transition-colors ${
                          isInbound ? 'bg-muted/30 border-l-4 border-l-blue-400' : 'bg-primary/5 border-l-4 border-l-green-400'
                        }`}
                        onClick={() => toggleMessage(msg.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm">
                            {isInbound
                              ? <ArrowDownLeft className="h-3.5 w-3.5 text-blue-500" />
                              : <ArrowUpRight className="h-3.5 w-3.5 text-green-500" />
                            }
                            <span className="font-medium text-foreground">
                              {msg.from_name || msg.from_email || 'Unknown'}
                            </span>
                            {msg.has_attachments && <Paperclip className="h-3 w-3 text-muted-foreground" />}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {msg.sent_at ? format(new Date(msg.sent_at), 'MMM d, h:mm a') : ''}
                            </span>
                            {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          </div>
                        </div>
                        {!isExpanded && msg.snippet && (
                          <p className="text-xs text-muted-foreground mt-1 truncate">{msg.snippet}</p>
                        )}
                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t">
                            <div className="text-xs text-muted-foreground mb-2 space-y-0.5">
                              <p>From: {msg.from_email}</p>
                              {msg.to_emails && <p>To: {(msg.to_emails as string[]).join(', ')}</p>}
                              {msg.cc_emails && (msg.cc_emails as string[]).length > 0 && (
                                <p>CC: {(msg.cc_emails as string[]).join(', ')}</p>
                              )}
                            </div>
                            {msg.body_html ? (
                              <div
                                className="prose prose-sm max-w-none text-foreground"
                                dangerouslySetInnerHTML={{ __html: msg.body_html }}
                              />
                            ) : (
                              <p className="text-sm text-foreground whitespace-pre-wrap">{msg.body_text || 'No content'}</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>
        ) : (
          /* Thread list */
          <ScrollArea className="h-[350px]">
            <div className="space-y-2">
              {threads.map((thread) => (
                <div
                  key={thread.id}
                  className={`p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors ${
                    !thread.is_read ? 'bg-primary/5 border-primary/20' : ''
                  }`}
                  onClick={() => loadMessages(thread.id)}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-sm ${!thread.is_read ? 'font-semibold text-foreground' : 'text-foreground'}`}>
                      {thread.subject || '(No subject)'}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">
                        {thread.message_count} msg{thread.message_count !== 1 ? 's' : ''}
                      </Badge>
                    </div>
                  </div>
                  {thread.snippet && (
                    <p className="text-xs text-muted-foreground mt-1 truncate">{thread.snippet}</p>
                  )}
                  {thread.last_message_at && (
                    <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(new Date(thread.last_message_at), { addSuffix: true })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};

export default EmailThreadViewer;
