import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useChatMessages, ChatMessage } from '@/hooks/useChat';
import { useUserStatus } from '@/hooks/useUserStatus';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Send, Paperclip, Bot, Phone, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface ChatWindowProps {
  roomId: string | null;
  roomName?: string;
  onCall?: (userId: string) => void;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ roomId, roomName, onCall }) => {
  const [message, setMessage] = useState('');
  const [isAskingAI, setIsAskingAI] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { messages, isLoading, sendMessage, markAsRead } = useChatMessages(roomId);
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
    });
  }, []);

  useEffect(() => {
    // Scroll to bottom on new messages
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
    // Mark messages as read
    if (roomId) markAsRead();
  }, [messages, roomId]);

  const handleSend = async () => {
    if (!message.trim() || !roomId) return;
    
    const trimmedMessage = message.trim();
    setMessage('');
    
    // Check if asking AI
    if (trimmedMessage.toLowerCase().startsWith('@ai ') || trimmedMessage.toLowerCase().startsWith('/ai ')) {
      const question = trimmedMessage.replace(/^(@ai |\/ai )/i, '');
      await handleAIQuestion(question);
    } else {
      await sendMessage.mutateAsync({ content: trimmedMessage });
    }
  };

  const handleAIQuestion = async (question: string) => {
    if (!roomId || !currentUserId) return;
    
    // First send the user's question
    await sendMessage.mutateAsync({ content: `🤖 AI Query: ${question}` });
    
    setIsAskingAI(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-faq', {
        body: { question, room_id: roomId, user_id: currentUserId },
      });

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.error || 'Failed to get AI response');
      }
      
      // AI response is automatically inserted by the edge function
    } catch (error: any) {
      toast({ 
        title: 'AI Error', 
        description: error.message, 
        variant: 'destructive' 
      });
    } finally {
      setIsAskingAI(false);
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
        <div className="text-center text-muted-foreground">
          <Bot className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>Select a conversation to start chatting</p>
          <p className="text-sm mt-2">Type @ai or /ai to ask the AI assistant</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-background">
      {/* Header */}
      <div className="border-b p-4 flex items-center justify-between">
        <div className="font-semibold">{roomName || 'Chat'}</div>
        {onCall && (
          <Button size="sm" variant="ghost" onClick={() => onCall('')}>
            <Phone className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <MessageBubble 
                key={msg.id} 
                message={msg} 
                isOwn={msg.sender_id === currentUserId}
              />
            ))}
            {isAskingAI && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Bot className="w-4 h-4" />
                <span className="text-sm">AI is thinking...</span>
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Input */}
      <div className="border-t p-4">
        <div className="flex gap-2">
          <Button size="icon" variant="ghost">
            <Paperclip className="w-4 h-4" />
          </Button>
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type a message... (Use @ai to ask AI)"
            className="flex-1"
          />
          <Button 
            onClick={handleSend} 
            disabled={!message.trim() || sendMessage.isPending}
          >
            {sendMessage.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Type @ai or /ai followed by your question to ask the AI assistant
        </p>
      </div>
    </div>
  );
};

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isOwn }) => {
  const isAI = message.is_ai_response || message.message_type === 'ai_response';

  return (
    <div className={cn('flex gap-3', isOwn && 'flex-row-reverse')}>
      <Avatar className="w-8 h-8">
        <AvatarFallback className={cn(isAI && 'bg-primary text-primary-foreground')}>
          {isAI ? <Bot className="w-4 h-4" /> : (message.sender?.full_name?.[0] || '?')}
        </AvatarFallback>
      </Avatar>
      <div className={cn('max-w-[70%]', isOwn && 'items-end')}>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-medium">
            {isAI ? 'AI Assistant' : (message.sender?.full_name || 'Unknown')}
          </span>
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
          </span>
        </div>
        <div className={cn(
          'rounded-lg px-4 py-2',
          isAI ? 'bg-primary/10 border border-primary/20' : (isOwn ? 'bg-primary text-primary-foreground' : 'bg-muted')
        )}>
          {isAI && (
            <div className="flex items-center gap-1 text-xs text-primary mb-1">
              <Bot className="w-3 h-3" />
              AI Response
            </div>
          )}
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
