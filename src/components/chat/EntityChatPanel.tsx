import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MessageCircle, Loader2 } from 'lucide-react';
import { useEntityChat, EntityType } from '@/hooks/useEntityChat';
import ChatWindow from './ChatWindow';

interface EntityChatPanelProps {
  entityType: EntityType;
  entityId: string;
  entityName: string;
  participantIds?: string[];
}

const EntityChatPanel: React.FC<EntityChatPanelProps> = ({
  entityType,
  entityId,
  entityName,
  participantIds = [],
}) => {
  const { getOrCreateEntityChat } = useEntityChat();
  const [roomId, setRoomId] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const initChat = async () => {
    if (isInitializing || initialized) return;
    setIsInitializing(true);
    try {
      const id = await getOrCreateEntityChat.mutateAsync({
        entityType,
        entityId,
        entityName,
        participantIds,
      });
      setRoomId(id);
      setInitialized(true);
    } catch (e) {
      console.error('Failed to initialize chat:', e);
    } finally {
      setIsInitializing(false);
    }
  };

  // Auto-initialize when the panel mounts
  useEffect(() => {
    initChat();
  }, [entityId]);

  if (!initialized && !isInitializing) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <MessageCircle className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-50" />
          <p className="text-sm text-muted-foreground mb-3">Start a conversation about this record</p>
          <Button variant="outline" size="sm" onClick={initChat}>
            <MessageCircle className="w-4 h-4 mr-2" />
            Open Chat
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (isInitializing) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Loader2 className="w-6 h-6 mx-auto animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground mt-2">Loading conversation...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-0 pt-3 px-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <MessageCircle className="w-4 h-4" />
          Internal Conversation
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="h-[400px] flex flex-col">
          <ChatWindow roomId={roomId} roomName={entityName} compact />
        </div>
      </CardContent>
    </Card>
  );
};

export default EntityChatPanel;
