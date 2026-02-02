import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useChatMessages, ChatMessage, useChatRooms } from '@/hooks/useChat';
import { useUserStatus } from '@/hooks/useUserStatus';
import { useEntityChat, EntityType } from '@/hooks/useEntityChat';
import { useChatAttachments } from '@/hooks/useChatAttachments';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Send, Bot, Phone, Loader2, ArrowLeft, Circle, Building2, User, Briefcase, Truck, Ticket, ListTodo, ChevronUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import ChatActionButtons from './ChatActionButtons';
import InternalExternalToggle, { MessageVisibilityBadge } from './InternalExternalToggle';
import MentionInput from './MentionInput';
import FileAttachment, { MessageAttachment } from './FileAttachment';
import { Badge } from '@/components/ui/badge';

interface ChatWindowProps {
  roomId: string | null;
  roomName?: string;
  onBack?: () => void;
  onCall?: (userId: string) => void;
  compact?: boolean;
}

const MESSAGES_PER_PAGE = 30;

const ChatWindow: React.FC<ChatWindowProps> = ({ roomId, roomName, onBack, onCall, compact = false }) => {
  const [message, setMessage] = useState('');
  const [isAskingAI, setIsAskingAI] = useState(false);
  const [isInternal, setIsInternal] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [entityInfo, setEntityInfo] = useState<{ type: EntityType; id: string; name: string } | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [visibleMessages, setVisibleMessages] = useState(MESSAGES_PER_PAGE);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { messages, isLoading, sendMessage, markAsRead } = useChatMessages(roomId);
  const { rooms } = useChatRooms();
  const { getStatusForUser, getStatusColor } = useUserStatus();
  const { getEntityInfo } = useEntityChat();
  const { uploadFile, saveAttachment } = useChatAttachments(roomId);
  const { toast } = useToast();

  const currentRoom = rooms.find(r => r.id === roomId);
  const otherParticipant = currentRoom?.participants?.find(p => p.user_id !== currentUserId);
  const otherParticipantStatus = otherParticipant ? getStatusForUser(otherParticipant.user_id) : 'offline';

  // Lazy loading: only show recent messages, load more on scroll up
  const displayedMessages = messages.slice(-visibleMessages);
  const hasMoreMessages = messages.length > visibleMessages;

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
    });
  }, []);

  useEffect(() => {
    if (roomId) {
      getEntityInfo(roomId).then((info) => {
        if (info) {
          setEntityInfo({ type: info.entityType, id: info.entityId, name: info.entityName });
        } else {
          setEntityInfo(null);
        }
      });
      // Reset visible messages when changing rooms
      setVisibleMessages(MESSAGES_PER_PAGE);
    }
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
    if ((!message.trim() && !selectedFile) || !roomId) return;
    
    const trimmedMessage = message.trim();
    setMessage('');
    
    // Check if asking AI
    if (trimmedMessage.toLowerCase().startsWith('@ai ') || trimmedMessage.toLowerCase().startsWith('/ai ')) {
      const question = trimmedMessage.replace(/^(@ai |\/ai )/i, '');
      await handleAIQuestion(question);
      return;
    }

    try {
      // Handle file upload first
      let fileData: { url: string; name: string; type: string; size: number } | null = null;
      if (selectedFile) {
        fileData = await uploadFile.mutateAsync(selectedFile);
        setSelectedFile(null);
      }

      // Send message
      const result = await sendMessage.mutateAsync({ 
        content: trimmedMessage || (fileData ? `📎 ${fileData.name}` : ''),
        message_type: fileData ? 'file' : 'text',
        file_url: fileData?.url,
        file_name: fileData?.name,
      });

      // Save attachment record
      if (fileData && result?.id) {
        await saveAttachment.mutateAsync({
          messageId: result.id,
          fileName: fileData.name,
          fileUrl: fileData.url,
          fileType: fileData.type,
          fileSize: fileData.size,
        });
      }
    } catch (error: any) {
      toast({ 
        title: 'Failed to send', 
        description: error.message, 
        variant: 'destructive' 
      });
    }
  };

  const handleAIQuestion = async (question: string) => {
    if (!roomId || !currentUserId) return;
    
    await sendMessage.mutateAsync({ content: `🤖 AI Query: ${question}` });
    
    setIsAskingAI(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-faq', {
        body: { question, room_id: roomId, user_id: currentUserId },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Failed to get AI response');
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

  const handleCallClick = () => {
    if (onCall && otherParticipant?.user_id) {
      onCall(otherParticipant.user_id);
    }
  };

  const getEntityIcon = (type: EntityType) => {
    switch (type) {
      case 'client': return Building2;
      case 'prospect': return User;
      case 'lead': return User;
      case 'closure': return Briefcase;
      case 'delivery': return Truck;
      case 'ticket': return Ticket;
      case 'task': return ListTodo;
      default: return null;
    }
  };

  const EntityIcon = entityInfo ? getEntityIcon(entityInfo.type) : null;

  if (!roomId) {
    return (
      <div className="flex-1 flex items-center justify-center bg-muted/30">
        <div className="text-center text-muted-foreground p-4">
          <Bot className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Select a chat</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-background">
      {/* Header */}
      <div className={cn("border-b flex items-center justify-between bg-muted/30", compact ? "px-2 py-1.5" : "p-4")}>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {onBack && (
            <Button size="icon" variant="ghost" className="h-7 w-7 flex-shrink-0" onClick={onBack}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
          )}
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative flex-shrink-0">
              <Avatar className={cn(compact ? "w-7 h-7" : "w-8 h-8")}>
                <AvatarFallback className="text-xs">
                  {EntityIcon ? <EntityIcon className="w-3.5 h-3.5" /> : (roomName?.[0]?.toUpperCase() || '?')}
                </AvatarFallback>
              </Avatar>
              {otherParticipant && !entityInfo && (
                <div className={cn(
                  'absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-background',
                  getStatusColor(otherParticipantStatus)
                )} />
              )}
            </div>
            <div className="min-w-0">
              <div className={cn("font-medium leading-tight truncate", compact ? "text-sm" : "")}>{roomName || 'Chat'}</div>
              <div className="flex items-center gap-1">
                {entityInfo && entityInfo.type !== 'direct' && entityInfo.type !== 'group' && (
                  <Badge variant="outline" className="text-[9px] h-4 px-1 capitalize">
                    {entityInfo.type}
                  </Badge>
                )}
                {otherParticipant && !entityInfo && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Circle className={cn('w-1.5 h-1.5 fill-current', getStatusColor(otherParticipantStatus).replace('bg-', 'text-'))} />
                    <span className="capitalize">{otherParticipantStatus}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-1 flex-shrink-0">
          <ChatActionButtons
            roomId={roomId}
            entityType={entityInfo?.type}
            entityId={entityInfo?.id}
            entityName={entityInfo?.name}
            compact
            onAskAI={() => setMessage('@ai ')}
          />
          
          {onCall && otherParticipant && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  size="icon" 
                  variant="ghost" 
                  className={cn("text-primary hover:text-primary hover:bg-primary/10", compact ? "h-7 w-7" : "")}
                  onClick={handleCallClick}
                >
                  <Phone className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Start Call</TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>

      {/* Messages with lazy loading */}
      <ScrollArea className={cn("flex-1", compact ? "px-2 py-2" : "p-4")} ref={scrollRef}>
        {isLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className={cn(compact ? "space-y-2" : "space-y-4")}>
            {/* Load more button */}
            {hasMoreMessages && (
              <div className="flex justify-center py-2">
                <Button variant="ghost" size="sm" onClick={loadMoreMessages} className="text-xs">
                  <ChevronUp className="w-3 h-3 mr-1" />
                  Load earlier messages ({messages.length - visibleMessages} more)
                </Button>
              </div>
            )}
            
            {displayedMessages.map((msg) => (
              <MessageBubble 
                key={msg.id} 
                message={msg} 
                isOwn={msg.sender_id === currentUserId}
                compact={compact}
              />
            ))}
            {isAskingAI && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Bot className="w-3 h-3" />
                <span className="text-xs">AI thinking...</span>
                <Loader2 className="w-3 h-3 animate-spin" />
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Input with file & mentions */}
      <div className={cn("border-t", compact ? "p-2" : "p-4")}>
        {entityInfo && entityInfo.type !== 'direct' && entityInfo.type !== 'group' && (
          <div className="flex items-center justify-between mb-2">
            <InternalExternalToggle isInternal={isInternal} onToggle={setIsInternal} compact />
            <span className="text-[10px] text-muted-foreground">
              {isInternal ? 'Team only' : 'Client will see this'}
            </span>
          </div>
        )}
        
        {/* Selected file preview */}
        {selectedFile && (
          <div className="mb-2">
            <FileAttachment
              onFileSelect={() => {}}
              selectedFile={selectedFile}
              onClearFile={() => setSelectedFile(null)}
              isUploading={uploadFile.isPending}
              compact={compact}
            />
          </div>
        )}
        
        <div className="flex gap-1.5">
          <FileAttachment
            onFileSelect={setSelectedFile}
            isUploading={uploadFile.isPending}
            compact={compact}
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                size="icon" 
                variant="ghost" 
                className={cn("text-primary", compact ? "h-8 w-8" : "")}
                onClick={() => setMessage('@ai ')}
              >
                <Bot className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Ask AI</TooltipContent>
          </Tooltip>
          <MentionInput
            value={message}
            onChange={setMessage}
            onKeyPress={handleKeyPress}
            roomId={roomId}
            placeholder="Type a message... (@mention, @ai for AI)"
            compact={compact}
          />
          <Button 
            size="icon"
            onClick={handleSend} 
            disabled={(!message.trim() && !selectedFile) || sendMessage.isPending || uploadFile.isPending}
            className={cn(compact ? "h-8 w-8" : "")}
          >
            {sendMessage.isPending || uploadFile.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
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
  compact?: boolean;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isOwn, compact = false }) => {
  const isAI = message.is_ai_response || message.message_type === 'ai_response';
  const isInternal = (message as any).is_internal !== false;
  const hasFile = message.file_url && message.file_name;

  // Highlight @mentions in message content
  const renderContent = (content: string) => {
    const parts = content.split(/(@[a-zA-Z0-9_. ]+)/g);
    return parts.map((part, index) => {
      if (part.startsWith('@')) {
        return (
          <span key={index} className="text-primary font-medium">
            {part}
          </span>
        );
      }
      return part;
    });
  };

  // Bubble styling with proper contrast for light/dark modes
  const getBubbleStyles = () => {
    if (isAI) {
      return 'bg-primary/10 border border-primary/20 text-foreground';
    }
    if (isOwn) {
      // Own messages: primary background with white text
      return 'bg-primary text-primary-foreground';
    }
    // Received messages: light gray in light mode, darker gray in dark mode, always readable
    return 'bg-secondary text-secondary-foreground';
  };

  return (
    <div className={cn('flex gap-2', isOwn && 'flex-row-reverse')}>
      {!compact && (
        <Avatar className="w-6 h-6 flex-shrink-0">
          <AvatarFallback className={cn('text-xs', isAI && 'bg-primary text-primary-foreground')}>
            {isAI ? <Bot className="w-3 h-3" /> : (message.sender?.full_name?.[0] || '?')}
          </AvatarFallback>
        </Avatar>
      )}
      <div className={cn('max-w-[80%]', isOwn && 'items-end')}>
        {!compact && (
          <div className="flex items-center gap-1 mb-0.5">
            <span className="text-[11px] font-medium text-foreground">
              {isAI ? 'AI' : (message.sender?.full_name?.split(' ')[0] || 'Unknown')}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
            </span>
            {!isInternal && <MessageVisibilityBadge isInternal={false} />}
          </div>
        )}
        <div className={cn(
          'rounded-lg shadow-sm',
          compact ? 'px-2.5 py-1.5' : 'px-3 py-2',
          getBubbleStyles()
        )}>
          {isAI && (
            <div className="flex items-center gap-1 text-[10px] text-primary mb-0.5">
              <Bot className="w-2.5 h-2.5" />
              AI
            </div>
          )}
          <p className={cn(
            "whitespace-pre-wrap leading-relaxed",
            compact ? "text-[13px]" : "text-sm"
          )}>
            {renderContent(message.content)}
          </p>
          {hasFile && (
            <MessageAttachment
              fileName={message.file_name!}
              fileUrl={message.file_url!}
              fileType={message.message_type === 'file' ? undefined : message.message_type}
            />
          )}
        </div>
        {compact && (
          <span className="text-[9px] text-muted-foreground mt-0.5 block">
            {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
          </span>
        )}
      </div>
    </div>
  );
};

export default ChatWindow;
