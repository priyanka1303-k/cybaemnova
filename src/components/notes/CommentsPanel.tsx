import { useState, useRef, useEffect, useMemo } from 'react';
import { useNoteComments } from '@/hooks/useNoteComments';
import { useMentionableUsers, MentionableUser } from '@/hooks/useMentionableUsers';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MessageSquare, Send, Trash2, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface Props {
  noteId: string;
  onClose: () => void;
}

const toHandle = (u: MentionableUser) =>
  (u.full_name || u.email?.split('@')[0] || 'user').trim().replace(/\s+/g, '_');

const CommentsPanel = ({ noteId, onClose }: Props) => {
  const { user } = useAuth();
  const { comments, isLoading, addComment, deleteComment } = useNoteComments(noteId);
  const { data: users = [] } = useMentionableUsers();
  const [body, setBody] = useState('');
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const suggestions = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return users
      .filter(u =>
        !q ||
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [users, mentionQuery]);

  useEffect(() => { setActiveIndex(0); }, [mentionQuery]);

  const detectMention = (value: string, caret: number) => {
    const before = value.slice(0, caret);
    const at = before.lastIndexOf('@');
    if (at === -1) return setMentionQuery(null);
    const between = before.slice(at + 1);
    if (/\s/.test(between)) return setMentionQuery(null);
    if (at > 0 && !/\s/.test(before[at - 1])) return setMentionQuery(null);
    setMentionQuery(between);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setBody(e.target.value);
    detectMention(e.target.value, e.target.selectionStart ?? e.target.value.length);
  };

  const insertMention = (u: MentionableUser) => {
    const ta = textareaRef.current;
    const caret = ta?.selectionStart ?? body.length;
    const before = body.slice(0, caret);
    const after = body.slice(caret);
    const at = before.lastIndexOf('@');
    if (at === -1) return;
    const handle = toHandle(u);
    const newBefore = before.slice(0, at) + `@${handle} `;
    const newValue = newBefore + after;
    setBody(newValue);
    setMentionQuery(null);
    requestAnimationFrame(() => {
      ta?.focus();
      const pos = newBefore.length;
      ta?.setSelectionRange(pos, pos);
    });
  };

  const extractMentions = (text: string): string[] => {
    const matches = text.match(/@([\w.\-]+)/g) || [];
    const ids: string[] = [];
    matches.forEach(m => {
      const handle = m.slice(1).toLowerCase();
      const found = users.find(u => toHandle(u).toLowerCase() === handle
        || (u.email || '').toLowerCase().split('@')[0] === handle);
      if (found) ids.push(found.id);
    });
    return Array.from(new Set(ids));
  };

  const submit = () => {
    const trimmed = body.trim();
    if (!trimmed) return;
    addComment.mutate({ body: trimmed, mentioned_user_ids: extractMentions(trimmed) }, {
      onSuccess: () => setBody(''),
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionQuery !== null && suggestions.length > 0) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex(i => (i + 1) % suggestions.length); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex(i => (i - 1 + suggestions.length) % suggestions.length); return; }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        insertMention(suggestions[activeIndex]);
        return;
      }
      if (e.key === 'Escape') { setMentionQuery(null); return; }
    }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault(); submit();
    }
  };

  const initials = (name?: string | null, email?: string | null) =>
    (name || email || '?').slice(0, 2).toUpperCase();

  return (
    <div className="flex flex-col h-full bg-muted/10 border-l border-border w-80">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-background">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          Comments {comments.length > 0 && <span className="text-muted-foreground">({comments.length})</span>}
        </h3>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-auto p-3 space-y-3">
        {isLoading && <div className="text-sm text-muted-foreground text-center py-6">Loading...</div>}
        {!isLoading && comments.length === 0 && (
          <div className="text-sm text-muted-foreground text-center py-12">
            <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-30" />
            No comments yet.<br />Start the conversation.
          </div>
        )}
        {comments.map(c => (
          <div key={c.id} className="bg-background rounded-lg border border-border p-3 group">
            <div className="flex items-start gap-2">
              <Avatar className="h-7 w-7 shrink-0">
                <AvatarImage src={c.author?.avatar_url || undefined} />
                <AvatarFallback className="text-[10px]">{initials(c.author?.full_name, c.author?.email)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-medium truncate">{c.author?.full_name || c.author?.email || 'User'}</div>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</span>
                    {c.created_by === user?.id && (
                      <button onClick={() => deleteComment.mutate(c.id)} className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-sm mt-1 whitespace-pre-wrap break-words">
                  {c.body.split(/(@[\w.\-]+)/g).map((part, i) =>
                    part.startsWith('@')
                      ? <span key={i} className="text-primary font-medium">{part}</span>
                      : <span key={i}>{part}</span>,
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-border p-3 bg-background space-y-2 relative">
        {mentionQuery !== null && suggestions.length > 0 && (
          <div className="absolute bottom-full left-3 right-3 mb-1 bg-popover border border-border rounded-md shadow-lg z-50 max-h-56 overflow-y-auto">
            {suggestions.map((u, i) => (
              <button
                key={u.id}
                type="button"
                onMouseDown={e => { e.preventDefault(); insertMention(u); }}
                onMouseEnter={() => setActiveIndex(i)}
                className={cn(
                  'w-full flex items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted transition-colors',
                  i === activeIndex && 'bg-muted',
                )}
              >
                <Avatar className="h-6 w-6">
                  <AvatarImage src={u.avatar_url || undefined} />
                  <AvatarFallback className="text-[10px]">{initials(u.full_name, u.email)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium truncate">{u.full_name || u.email}</div>
                  {u.email && <div className="text-[10px] text-muted-foreground truncate">{u.email}</div>}
                </div>
              </button>
            ))}
          </div>
        )}
        <Textarea
          ref={textareaRef}
          value={body}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={() => setTimeout(() => setMentionQuery(null), 150)}
          placeholder="Add a comment... (use @ to mention)"
          className="min-h-[64px] text-sm resize-none"
        />
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground">⌘ + Enter to send</span>
          <Button size="sm" onClick={submit} disabled={!body.trim() || addComment.isPending}>
            <Send className="h-3 w-3 mr-1" />
            {addComment.isPending ? 'Posting...' : 'Comment'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CommentsPanel;
