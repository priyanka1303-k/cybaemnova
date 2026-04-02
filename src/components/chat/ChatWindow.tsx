import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { useChatMessages, ChatMessage, useChatRooms } from '@/hooks/useChat';
import { supabase } from '@/integrations/supabase/client';
import { Send, Loader2, ArrowLeft, ChevronUp, MessageCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface ChatWindowProps {
  roomId: string | null;
  roomName?: string;
  onBack?: () => void;
  onCall?: (userId: string) => void;
  compact?: boolean;
}

const MESSAGES_PER_PAGE = 30;

const ChatWindow: React.FC<ChatWindowProps> = ({ roomId, roomName, onBack, compact = false }) => {
  const [message, setMessage] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [visibleMessages, setVisibleMessages] = useState(MESSAGES_PER_PAGE);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { messages, isLoading, sendMessage, markAsRead } = useChatMessages(roomId);
  const { rooms } = useChatRooms();

  const displayedMessages = messages.slice(-visibleMessages);
  const hasMoreMessages = messages.length > visibleMessages;

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
    });
  }, []);

  useEffect(() => {
    if (roomId) setVisibleMessages(MESSAGES_PER_PAGE);
  }, [roomId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
    if (roomId) markAsRead();
  }, [messages, roomId]);

  const loadMoreMessages = useCallback(() => {
    setVisibleMessages((prev) => Math.min(prev + MESSAGES_PER_PAGE, messages.length));
  }, [messages.length]);

  const handleSend = async () => {
    if (!message.trim() || !roomId) return;
    const trimmed = message.trim();
    setMessage('');
    try {
      await sendMessage.mutateAsync({ content: trimmed, message_type: 'text' });
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!roomId) {
    return (
      <div className="flex-1 flex items-center justify-center bg-muted/30">
        <div className="text-center text-muted-foreground p-4">
          <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-xs">Select a conversation</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-background">
      {/* Header */}
      <div className="border-b flex items-center gap-2 px-2 py-1.5 bg-muted/30 shrink-0">
        {onBack && (
          <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
        )}
        <Avatar className="w-7 h-7 shrink-0">
          <AvatarFallback className="text-xs">{roomName?.[0]?.toUpperCase() || '?'}</AvatarFallback>
        </Avatar>
        <span className="text-sm font-medium truncate">{roomName || 'Chat'}</span>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-2 py-2" ref={scrollRef}>
        {isLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-2">
            {hasMoreMessages && (
              <div className="flex justify-center py-1">
                <Button variant="ghost" size="sm" onClick={loadMoreMessages} className="text-[10px] h-6">
                  <ChevronUp className="w-3 h-3 mr-1" />
                  Load more ({messages.length - visibleMessages})
                </Button>
              </div>
            )}
            {displayedMessages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} isOwn={msg.sender_id === currentUserId} />
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Input */}
      <div className="border-t p-2">
        <div className="flex gap-1.5">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type a message..."
            className="h-8 text-xs"
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!message.trim() || sendMessage.isPending}
            className="h-8 w-8 shrink-0"
          >
            {sendMessage.isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isOwn }) => {
  return (
    <div className={cn('flex gap-1.5', isOwn && 'flex-row-reverse')}>
      <Avatar className="w-6 h-6 shrink-0">
        <AvatarFallback className="text-[10px]">
          {message.sender?.full_name?.[0] || '?'}
        </AvatarFallback>
      </Avatar>
      <div className={cn('max-w-[75%]', isOwn && 'items-end')}>
        <div className={cn('flex items-center gap-1 mb-0.5', isOwn && 'flex-row-reverse')}>
          <span className="text-[10px] font-medium text-foreground">
            {message.sender?.full_name?.split(' ')[0] || 'Unknown'}
          </span>
          <span className="text-[9px] text-muted-foreground">
            {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
          </span>
        </div>
        <div className={cn(
          'rounded-lg px-2.5 py-1.5 shadow-sm',
          isOwn ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
        )}>
          <p className="text-[13px] whitespace-pre-wrap leading-relaxed">{message.content}</p>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
