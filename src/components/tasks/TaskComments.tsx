import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Pencil, Trash2, Send } from 'lucide-react';
import { TaskComment } from '@/hooks/useTaskDetail';
import { useAuth } from '@/contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';

interface TaskCommentsProps {
  comments: TaskComment[];
  onAddComment: (content: string) => void;
  onUpdateComment: (id: string, content: string) => void;
  onDeleteComment: (id: string) => void;
  isLoading?: boolean;
}

const TaskComments = ({ comments, onAddComment, onUpdateComment, onDeleteComment }: TaskCommentsProps) => {
  const [newComment, setNewComment] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const { user, role } = useAuth();

  const handleSubmit = () => {
    if (!newComment.trim()) return;
    onAddComment(newComment);
    setNewComment('');
  };

  const handleEdit = (comment: TaskComment) => {
    setEditingId(comment.id);
    setEditContent(comment.content);
  };

  const handleSaveEdit = () => {
    if (!editingId || !editContent.trim()) return;
    onUpdateComment(editingId, editContent);
    setEditingId(null);
    setEditContent('');
  };

  const canEdit = (comment: TaskComment) => {
    if (comment.user_id !== user?.id) return false;
    const created = new Date(comment.created_at);
    const diff = Date.now() - created.getTime();
    return diff < 15 * 60 * 1000; // 15 min window
  };

  const canDelete = (comment: TaskComment) => {
    return role === 'admin' || role === 'super_admin' || role === 'founder';
  };

  const getInitials = (name?: string) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Comments</h3>

      <div className="space-y-3">
        {comments.map((comment) => (
          <div key={comment.id} className="flex gap-3 group">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">{getInitials(comment.user?.full_name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{comment.user?.full_name || 'Unknown'}</span>
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                </span>
                {comment.is_edited && <span className="text-xs text-muted-foreground">(edited)</span>}
              </div>

              {editingId === comment.id ? (
                <div className="mt-1 space-y-2">
                  <Textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={2} />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSaveEdit}>Save</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground mt-0.5 whitespace-pre-wrap">{comment.content}</p>
              )}
            </div>

            {editingId !== comment.id && (
              <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 shrink-0">
                {canEdit(comment) && (
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleEdit(comment)}>
                    <Pencil className="h-3 w-3" />
                  </Button>
                )}
                {canDelete(comment) && (
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => onDeleteComment(comment.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                )}
              </div>
            )}
          </div>
        ))}

        {comments.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">No comments yet</p>
        )}
      </div>

      <div className="flex gap-2 items-end">
        <Textarea
          placeholder="Write a comment..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          rows={2}
          className="flex-1"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit();
          }}
        />
        <Button size="icon" onClick={handleSubmit} disabled={!newComment.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export default TaskComments;
