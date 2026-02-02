import React from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useEntityChat, EntityType } from '@/hooks/useEntityChat';
import { MessageCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EntityChatButtonProps {
  entityType: EntityType;
  entityId: string;
  entityName: string;
  participantIds?: string[];
  onChatOpened?: (roomId: string) => void;
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  showLabel?: boolean;
}

const EntityChatButton: React.FC<EntityChatButtonProps> = ({
  entityType,
  entityId,
  entityName,
  participantIds = [],
  onChatOpened,
  variant = 'outline',
  size = 'sm',
  className,
  showLabel = true,
}) => {
  const { getOrCreateEntityChat } = useEntityChat();

  const handleClick = async () => {
    try {
      const roomId = await getOrCreateEntityChat.mutateAsync({
        entityType,
        entityId,
        entityName,
        participantIds,
      });
      
      if (onChatOpened && roomId) {
        onChatOpened(roomId);
      }
    } catch (error) {
      console.error('Failed to open entity chat:', error);
    }
  };

  const getEntityLabel = () => {
    switch (entityType) {
      case 'client': return 'Client Chat';
      case 'prospect': return 'Prospect Chat';
      case 'lead': return 'Lead Chat';
      case 'closure': return 'Deal Chat';
      case 'delivery': return 'Delivery Chat';
      case 'ticket': return 'Ticket Chat';
      case 'task': return 'Task Chat';
      default: return 'Open Chat';
    }
  };

  const isLoading = getOrCreateEntityChat.isPending;

  if (size === 'icon') {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={variant}
            size="icon"
            className={cn('h-8 w-8', className)}
            onClick={handleClick}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <MessageCircle className="w-4 h-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{getEntityLabel()}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      onClick={handleClick}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
      ) : (
        <MessageCircle className="w-4 h-4 mr-2" />
      )}
      {showLabel && getEntityLabel()}
    </Button>
  );
};

export default EntityChatButton;
