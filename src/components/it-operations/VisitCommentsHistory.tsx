import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { MessageSquare, History, Send, Loader2, ArrowRightLeft, UserPlus, ClipboardPlus, Pencil, Trash2 } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';

interface Props {
  visitId: string;
}

interface Comment {
  id: string;
  visit_id: string;
  user_id: string;
  comment: string;
  created_at: string;
  user_name?: string;
}

interface HistoryEntry {
  id: string;
  visit_id: string;
  user_id: string;
  action: string;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
  user_name?: string;
}

const ACTION_CONFIG: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  created: { icon: <ClipboardPlus className="h-3.5 w-3.5" />, color: 'text-green-600 bg-green-100 dark:bg-green-900/30', label: 'Created Visit' },
  updated: { icon: <Pencil className="h-3.5 w-3.5" />, color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30', label: 'Updated' },
  status_change: { icon: <ArrowRightLeft className="h-3.5 w-3.5" />, color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30', label: 'Status Changed' },
  engineer_assigned: { icon: <UserPlus className="h-3.5 w-3.5" />, color: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30', label: 'Engineer Assigned' },
  deleted: { icon: <Trash2 className="h-3.5 w-3.5" />, color: 'text-red-600 bg-red-100 dark:bg-red-900/30', label: 'Deleted' },
};

const getInitials = (name: string) => {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const VisitCommentsHistory: React.FC<Props> = ({ visitId }) => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState('');
  const [activeTab, setActiveTab] = useState('comments');

  // Fetch comments
  const { data: comments = [], isLoading: loadingComments } = useQuery({
    queryKey: ['visit-comments', visitId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('visit_comments' as any)
        .select('*')
        .eq('visit_id', visitId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const rows = (data || []) as any[];
      const userIds = [...new Set(rows.map(r => r.user_id))];
      let userMap = new Map<string, string>();
      if (userIds.length) {
        const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', userIds);
        userMap = new Map((profiles || []).map(p => [p.id, p.full_name]));
      }
      return rows.map(r => ({ ...r, user_name: userMap.get(r.user_id) || 'Unknown' })) as Comment[];
    },
    enabled: !!visitId && !!tenant,
  });

  // Fetch history
  const { data: history = [], isLoading: loadingHistory } = useQuery({
    queryKey: ['visit-history', visitId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('visit_history' as any)
        .select('*')
        .eq('visit_id', visitId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const rows = (data || []) as any[];
      const userIds = [...new Set(rows.map(r => r.user_id))];
      let userMap = new Map<string, string>();
      if (userIds.length) {
        const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', userIds);
        userMap = new Map((profiles || []).map(p => [p.id, p.full_name]));
      }
      return rows.map(r => ({ ...r, user_name: userMap.get(r.user_id) || 'Unknown' })) as HistoryEntry[];
    },
    enabled: !!visitId && !!tenant,
  });

  // Add comment mutation
  const addComment = useMutation({
    mutationFn: async (comment: string) => {
      const { error } = await supabase.from('visit_comments' as any).insert({
        visit_id: visitId,
        user_id: user!.id,
        tenant_id: tenant!.id,
        comment: comment.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visit-comments', visitId] });
      setNewComment('');
      toast.success('Comment added');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleSubmitComment = () => {
    const trimmed = newComment.trim();
    if (!trimmed) return;
    addComment.mutate(trimmed);
  };

  const formatFieldName = (name: string | null) => {
    if (!name) return '';
    return name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <TabsList className="grid w-full grid-cols-2 h-8">
        <TabsTrigger value="comments" className="text-xs gap-1.5">
          <MessageSquare className="h-3 w-3" /> Comments
          {comments.length > 0 && <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4">{comments.length}</Badge>}
        </TabsTrigger>
        <TabsTrigger value="history" className="text-xs gap-1.5">
          <History className="h-3 w-3" /> History
          {history.length > 0 && <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4">{history.length}</Badge>}
        </TabsTrigger>
      </TabsList>

      {/* COMMENTS TAB */}
      <TabsContent value="comments" className="mt-3 space-y-3">
        {/* Add Comment */}
        <div className="flex gap-2">
          <Textarea
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            className="min-h-[60px] text-xs resize-none"
            onKeyDown={e => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmitComment();
            }}
          />
          <Button
            size="sm"
            className="h-auto px-3 self-end"
            disabled={!newComment.trim() || addComment.isPending}
            onClick={handleSubmitComment}
          >
            {addComment.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          </Button>
        </div>

        {/* Comments List */}
        <ScrollArea className="max-h-[260px]">
          {loadingComments ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-6">
              <MessageSquare className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">No comments yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {comments.map(c => {
                const isOwn = c.user_id === user?.id;
                return (
                  <div key={c.id} className={`flex gap-2.5 ${isOwn ? 'flex-row-reverse' : ''}`}>
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                        {getInitials(c.user_name || 'U')}
                      </AvatarFallback>
                    </Avatar>
                    <div className={`max-w-[80%] ${isOwn ? 'items-end' : 'items-start'}`}>
                      <div className={`rounded-xl px-3 py-2 text-xs ${
                        isOwn
                          ? 'bg-primary text-primary-foreground rounded-br-sm'
                          : 'bg-muted rounded-bl-sm'
                      }`}>
                        {!isOwn && <p className="font-semibold mb-0.5 text-[10px]">{c.user_name}</p>}
                        <p className="whitespace-pre-wrap">{c.comment}</p>
                      </div>
                      <p className={`text-[9px] text-muted-foreground mt-0.5 ${isOwn ? 'text-right' : ''}`}>
                        {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </TabsContent>

      {/* HISTORY TAB */}
      <TabsContent value="history" className="mt-3">
        <ScrollArea className="max-h-[320px]">
          {loadingHistory ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-6">
              <History className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">No activity recorded yet</p>
            </div>
          ) : (
            <div className="relative pl-6">
              {/* Timeline line */}
              <div className="absolute left-[9px] top-2 bottom-2 w-px bg-border" />

              <div className="space-y-4">
                {history.map(h => {
                  const config = ACTION_CONFIG[h.action] || ACTION_CONFIG.updated;
                  return (
                    <div key={h.id} className="relative flex gap-3">
                      {/* Timeline dot */}
                      <div className={`absolute -left-6 mt-0.5 flex items-center justify-center h-5 w-5 rounded-full ${config.color}`}>
                        {config.icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-medium">{h.user_name}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {format(new Date(h.created_at), 'MMM dd, yyyy · HH:mm')}
                          </span>
                        </div>

                        {h.action === 'created' ? (
                          <p className="text-xs text-muted-foreground mt-0.5">Created this visit</p>
                        ) : h.action === 'status_change' ? (
                          <div className="flex items-center gap-1.5 mt-0.5 text-xs">
                            <span className="text-muted-foreground">Status:</span>
                            {h.old_value && (
                              <>
                                <Badge variant="outline" className="text-[9px] capitalize">{h.old_value.replace(/_/g, ' ')}</Badge>
                                <span className="text-muted-foreground">→</span>
                              </>
                            )}
                            <Badge variant="secondary" className="text-[9px] capitalize">{(h.new_value || '').replace(/_/g, ' ')}</Badge>
                          </div>
                        ) : h.action === 'engineer_assigned' ? (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Assigned engineer: <span className="font-medium text-foreground">{h.new_value}</span>
                          </p>
                        ) : (
                          <div className="mt-0.5 text-xs">
                            <span className="text-muted-foreground">{formatFieldName(h.field_name)}: </span>
                            {h.old_value && (
                              <span className="line-through text-muted-foreground/60 mr-1">{h.old_value}</span>
                            )}
                            {h.new_value && (
                              <span className="font-medium">{h.new_value}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </ScrollArea>
      </TabsContent>
    </Tabs>
  );
};

export default VisitCommentsHistory;
