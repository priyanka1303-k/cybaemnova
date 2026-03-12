import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  MessageSquare, Send, Paperclip, ListChecks, Clock, History, FileText,
  Plus, Trash2, Download, User, Calendar, AlertTriangle, Loader2, MoreVertical, Pencil, X,
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { format, parseISO, formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { PurchaseActivity, PURCHASE_ACTIVITY_STATUS_LABELS, PURCHASE_ACTIVITY_STATUS_COLORS, PURCHASE_PRIORITY_OPTIONS } from '@/hooks/usePurchaseActivities';
import { usePurchaseActivities, useTeamMembers } from '@/hooks/usePurchaseActivities';
import {
  usePurchaseTaskComments, usePurchaseSubtasks, usePurchaseAttachments, usePurchaseActivityHistory,
  type PurchaseTaskComment,
} from '@/hooks/usePurchaseTaskDetails';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import AssignedUsersSection from '@/components/shared/AssignedUsersSection';
import { useAuth } from '@/contexts/AuthContext';

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

interface Props {
  activity: PurchaseActivity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// ─── Comment Item ───
const CommentItem: React.FC<{
  comment: PurchaseTaskComment;
  isOwner: boolean;
  onEdit: (id: string, content: string) => void;
  onDelete: (id: string) => void;
}> = ({ comment, isOwner, onEdit, onDelete }) => {
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);

  return (
    <div className="flex gap-3 group">
      <Avatar className="h-7 w-7 shrink-0 mt-0.5">
        <AvatarFallback className="text-[9px] bg-primary/10 text-primary">{getInitials(comment.user?.full_name)}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium">{comment.user?.full_name || 'Unknown'}</span>
          <span className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}</span>
          {comment.is_edited && <span className="text-[10px] text-muted-foreground italic">(edited)</span>}
          {isOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-5 w-5 opacity-0 group-hover:opacity-100"><MoreVertical className="h-3 w-3" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setEditing(true)}><Pencil className="h-3 w-3 mr-2" />Edit</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDelete(comment.id)} className="text-destructive"><Trash2 className="h-3 w-3 mr-2" />Delete</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        {editing ? (
          <div className="mt-1 space-y-1">
            <Textarea value={editContent} onChange={e => setEditContent(e.target.value)} className="min-h-[50px] text-xs" autoFocus />
            <div className="flex gap-1">
              <Button size="sm" variant="default" className="h-6 text-xs" onClick={() => { onEdit(comment.id, editContent); setEditing(false); }}>Save</Button>
              <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => { setEditContent(comment.content); setEditing(false); }}>Cancel</Button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-foreground mt-0.5 whitespace-pre-wrap">{comment.content}</p>
        )}
      </div>
    </div>
  );
};

// ─── Main Dialog ───
const PurchaseTaskDetailDialog: React.FC<Props> = ({ activity, open, onOpenChange }) => {
  const { user, role } = useAuth();
  const { update } = usePurchaseActivities();
  const { data: members = [] } = useTeamMembers();
  const isAdmin = role === 'admin' || role === 'tenant_admin';

  // Comments
  const { comments, isLoading: commentsLoading, addComment, updateComment, deleteComment } = usePurchaseTaskComments(activity?.id || null);
  const [newComment, setNewComment] = useState('');

  // Subtasks
  const { subtasks, isLoading: subtasksLoading, create: createSubtask, update: updateSubtask, remove: removeSubtask } = usePurchaseSubtasks(activity?.id || null);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  // Attachments
  const { attachments, isLoading: attachmentsLoading, upload: uploadAttachment, remove: removeAttachment } = usePurchaseAttachments(activity?.id || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // History
  const { data: history = [], isLoading: historyLoading } = usePurchaseActivityHistory(activity?.id || null);

  if (!activity) return null;

  const handleStatusChange = (status: string) => {
    const updates: Record<string, any> = { status };
    if (status === 'in_progress') updates.started_at = new Date().toISOString();
    if (status === 'completed') updates.completed_at = new Date().toISOString();
    update.mutate({ id: activity.id, ...updates });
  };

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    addComment.mutate(newComment.trim(), { onSuccess: () => setNewComment('') });
  };

  const handleAddSubtask = () => {
    if (!newSubtaskTitle.trim()) return;
    createSubtask.mutate({ title: newSubtaskTitle.trim() }, { onSuccess: () => setNewSubtaskTitle('') });
  };

  const toggleSubtaskStatus = (subtask: any) => {
    const newStatus = subtask.status === 'completed' ? 'pending' : 'completed';
    updateSubtask.mutate({
      id: subtask.id, status: newStatus,
      completed_at: newStatus === 'completed' ? new Date().toISOString() : null,
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach(f => uploadAttachment.mutate(f));
    e.target.value = '';
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  const completedSubtasks = subtasks.filter(s => s.status === 'completed').length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
       <DialogContent className="max-w-3xl h-[85vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-2 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-base font-bold leading-tight truncate">{activity.title}</DialogTitle>
              <DialogDescription className="mt-1 line-clamp-2 text-xs">
                {activity.description || 'No description provided'}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
              <Badge className={cn('text-[10px]', PURCHASE_ACTIVITY_STATUS_COLORS[activity.status])}>
                {PURCHASE_ACTIVITY_STATUS_LABELS[activity.status]}
              </Badge>
              <Badge className={cn('text-[10px]', priorityColors[activity.priority])}>
                {activity.priority}
              </Badge>
            </div>
          </div>

          {/* Key Details Row */}
          <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-muted-foreground">
            {activity.assigned_user && (
              <span className="flex items-center gap-1">
                <User className="w-3 h-3" /> {activity.assigned_user.full_name}
              </span>
            )}
            {activity.creator && (
              <span className="flex items-center gap-1">Created by: {activity.creator.full_name}</span>
            )}
            {activity.purchase_request && (
              <span className="flex items-center gap-1">PR: {activity.purchase_request.item_name}</span>
            )}
            {activity.due_date && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Due: {format(parseISO(activity.due_date), 'dd MMM yyyy')}
              </span>
            )}
            {activity.sla_hours > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" /> SLA: {activity.sla_hours}h
              </span>
            )}
          </div>

          {/* Status Change + Time Tracker */}
          <div className="flex items-center gap-3 mt-3">
            <Select value={activity.status} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(PURCHASE_ACTIVITY_STATUS_LABELS).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <EntityTimeTracker entityType="purchase_task" entityId={activity.id} entityName={activity.title} compact />
          </div>
          <div className="mt-3">
            <AssignedUsersSection entityType="purchase_task" entityId={activity.id} />
          </div>
        </DialogHeader>

        <Separator />

        {/* Tabs */}
        <Tabs defaultValue="comments" className="flex-1 overflow-hidden flex flex-col min-h-0">
          <div className="mx-6 mt-2 overflow-x-auto shrink-0">
            <TabsList className="w-max">
              <TabsTrigger value="comments" className="text-xs gap-1"><MessageSquare className="w-3 h-3" />Comments ({comments.length})</TabsTrigger>
              <TabsTrigger value="subtasks" className="text-xs gap-1"><ListChecks className="w-3 h-3" />Subtasks ({completedSubtasks}/{subtasks.length})</TabsTrigger>
              <TabsTrigger value="attachments" className="text-xs gap-1"><Paperclip className="w-3 h-3" />Files ({attachments.length})</TabsTrigger>
              <TabsTrigger value="time" className="text-xs gap-1"><Clock className="w-3 h-3" />Time</TabsTrigger>
              <TabsTrigger value="history" className="text-xs gap-1"><History className="w-3 h-3" />History</TabsTrigger>
            </TabsList>
          </div>

          <ScrollArea className="flex-1 min-h-0 px-6 pb-6">
            {/* ─── Comments ─── */}
            <TabsContent value="comments" className="mt-3 space-y-3">
              <div className="space-y-4 pr-1">
                {commentsLoading ? (
                  <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
                ) : comments.length === 0 ? (
                  <div className="text-center py-8">
                    <MessageSquare className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                    <p className="text-sm text-muted-foreground">No comments yet. Start the conversation!</p>
                  </div>
                ) : (
                  comments.map(c => (
                    <CommentItem
                      key={c.id} comment={c} isOwner={c.user_id === user?.id || isAdmin}
                      onEdit={(id, content) => updateComment.mutate({ id, content })}
                      onDelete={id => deleteComment.mutate(id)}
                    />
                  ))
                )}
              </div>
              <div className="flex gap-2 pt-2 border-t">
                <Textarea
                  value={newComment} onChange={e => setNewComment(e.target.value)}
                  placeholder="Add a comment... (Ctrl+Enter to send)"
                  className="min-h-[50px] text-sm flex-1 resize-none"
                  onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); handleAddComment(); } }}
                />
                <Button size="icon" onClick={handleAddComment} disabled={!newComment.trim() || addComment.isPending} className="shrink-0 self-end">
                  {addComment.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            </TabsContent>

            {/* ─── Subtasks ─── */}
            <TabsContent value="subtasks" className="mt-3 space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Add a subtask..."
                  value={newSubtaskTitle} onChange={e => setNewSubtaskTitle(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleAddSubtask(); }}
                  className="text-sm"
                />
                <Button size="sm" onClick={handleAddSubtask} disabled={!newSubtaskTitle.trim() || createSubtask.isPending}>
                  <Plus className="w-4 h-4 mr-1" />Add
                </Button>
              </div>
              {subtasksLoading ? (
                <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
              ) : subtasks.length === 0 ? (
                <div className="text-center py-8">
                  <ListChecks className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                  <p className="text-sm text-muted-foreground">No subtasks yet. Break down this task into smaller steps.</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {subtasks.map(s => (
                    <div key={s.id} className={cn(
                      'flex items-center gap-3 p-2 rounded-md border transition-colors',
                      s.status === 'completed' ? 'bg-muted/50 border-border/30' : 'border-border/50 hover:bg-muted/30'
                    )}>
                      <Checkbox
                        checked={s.status === 'completed'}
                        onCheckedChange={() => toggleSubtaskStatus(s)}
                      />
                      <span className={cn('flex-1 text-sm', s.status === 'completed' && 'line-through text-muted-foreground')}>
                        {s.title}
                      </span>
                      {s.assigned_user && (
                        <Avatar className="h-5 w-5">
                          <AvatarFallback className="text-[8px] bg-primary/10 text-primary">{getInitials(s.assigned_user.full_name)}</AvatarFallback>
                        </Avatar>
                      )}
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeSubtask.mutate(s.id)}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* ─── Attachments ─── */}
            <TabsContent value="attachments" className="mt-3 space-y-3">
              <div>
                <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileUpload} />
                <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploadAttachment.isPending}>
                  {uploadAttachment.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Paperclip className="w-4 h-4 mr-1" />}
                  Upload Files
                </Button>
              </div>
              {attachmentsLoading ? (
                <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
              ) : attachments.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                  <p className="text-sm text-muted-foreground">No attachments yet. Upload quotations, invoices, or vendor documents.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {attachments.map(a => (
                    <div key={a.id} className="flex items-center gap-3 p-2 rounded-md border border-border/50">
                      <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{a.file_name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatFileSize(a.file_size)} · {a.uploader?.full_name || 'Unknown'} · {formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                          <a href={a.file_url} target="_blank" rel="noopener noreferrer"><Download className="h-3.5 w-3.5" /></a>
                        </Button>
                        {(a.uploaded_by === user?.id || isAdmin) && (
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeAttachment.mutate(a.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* ─── Time Tracking ─── */}
            <TabsContent value="time" className="mt-3">
              <EntityTimeTracker
                entityType="purchase_task"
                entityId={activity.id}
                entityName={activity.title}
              />
            </TabsContent>

            {/* ─── Activity History ─── */}
            <TabsContent value="history" className="mt-3">
              {historyLoading ? (
                <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
              ) : history.length === 0 ? (
                <div className="text-center py-8">
                  <History className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                  <p className="text-sm text-muted-foreground">No activity history yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map(h => (
                    <div key={h.id} className="flex gap-3 text-xs">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                      <div className="flex-1">
                        <p className="text-foreground">
                          <span className="font-medium">{h.performer?.full_name || 'System'}</span>
                          {' '}{formatAction(h.action)}
                          {h.field_changed && <> · <span className="text-muted-foreground">{h.field_changed}: {h.old_value} → {h.new_value}</span></>}
                          {!h.field_changed && h.new_value && <> · <span className="text-muted-foreground">{h.new_value}</span></>}
                        </p>
                        <p className="text-[10px] text-muted-foreground">{format(new Date(h.created_at), 'dd MMM yyyy, HH:mm')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

function formatAction(action: string): string {
  const map: Record<string, string> = {
    comment_added: 'added a comment',
    subtask_created: 'created a subtask',
    attachment_uploaded: 'uploaded a file',
    status_changed: 'changed status',
    assigned: 'assigned task',
    priority_changed: 'changed priority',
  };
  return map[action] || action.replace(/_/g, ' ');
}

export default PurchaseTaskDetailDialog;
