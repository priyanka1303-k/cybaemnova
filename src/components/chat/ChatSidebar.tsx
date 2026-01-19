import React from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useChatRooms, ChatRoom } from '@/hooks/useChat';
import { useUserStatus } from '@/hooks/useUserStatus';
import { useUsers } from '@/hooks/useUsers';
import { cn } from '@/lib/utils';
import { Plus, Users, MessageCircle, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ChatSidebarProps {
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string, roomName: string) => void;
  onNewChat: () => void;
  compact?: boolean;
}

const ChatSidebar: React.FC<ChatSidebarProps> = ({ selectedRoomId, onSelectRoom, onNewChat, compact = false }) => {
  const { rooms, isLoading } = useChatRooms();
  const { getStatusForUser, getStatusColor } = useUserStatus();
  const { users } = useUsers();
  const [currentUserId, setCurrentUserId] = React.useState<string | null>(null);

  React.useEffect(() => {
    import('@/integrations/supabase/client').then(({ supabase }) => {
      supabase.auth.getUser().then(({ data }) => {
        setCurrentUserId(data.user?.id || null);
      });
    });
  }, []);

  const getUserName = (userId: string) => {
    return users.find(u => u.id === userId)?.full_name || 'Unknown';
  };

  const getRoomDisplayName = (room: ChatRoom) => {
    if (room.name) return room.name;
    if (room.room_type === 'direct' && room.participants) {
      // Find the OTHER participant (not current user)
      const otherParticipant = room.participants.find(p => p.user_id !== currentUserId);
      return otherParticipant ? getUserName(otherParticipant.user_id) : 'Direct Chat';
    }
    return room.room_type === 'group' ? 'Group Chat' : 'Chat';
  };

  const getOtherParticipant = (room: ChatRoom) => {
    if (room.room_type === 'direct' && room.participants) {
      return room.participants.find(p => p.user_id !== currentUserId);
    }
    return null;
  };

  const getRoomIcon = (room: ChatRoom) => {
    switch (room.room_type) {
      case 'group':
      case 'deal':
        return <Users className="w-3 h-3" />;
      default:
        return <MessageCircle className="w-3 h-3" />;
    }
  };

  return (
    <div className={cn("flex flex-col bg-card", compact ? "w-full" : "w-80 border-r")}>
      <div className={cn("border-b flex items-center justify-between", compact ? "px-2 py-1.5" : "p-4")}>
        <h2 className={cn("font-semibold", compact ? "text-sm" : "")}>Chats</h2>
        <Button size="icon" variant="ghost" className={cn(compact ? "h-7 w-7" : "")} onClick={onNewChat}>
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : rooms.length === 0 ? (
          <div className={cn("text-center text-muted-foreground", compact ? "p-3 text-xs" : "p-4 text-sm")}>
            No conversations yet
          </div>
        ) : (
          <div className={cn(compact ? "p-1 space-y-0.5" : "p-2 space-y-1")}>
            {rooms.map((room) => {
              const displayName = getRoomDisplayName(room);
              const isSelected = room.id === selectedRoomId;
              const otherParticipant = getOtherParticipant(room);
              const status = otherParticipant ? getStatusForUser(otherParticipant.user_id) : 'offline';

              return (
                <button
                  key={room.id}
                  onClick={() => onSelectRoom(room.id, displayName)}
                  className={cn(
                    'w-full flex items-center gap-2 rounded-lg text-left transition-colors',
                    compact ? 'p-2' : 'p-3 gap-3',
                    isSelected ? 'bg-primary/10' : 'hover:bg-muted'
                  )}
                >
                  <div className="relative flex-shrink-0">
                    <Avatar className={cn(compact ? "w-8 h-8" : "w-10 h-10")}>
                      <AvatarFallback className="text-xs">
                        {room.room_type === 'group' ? (
                          <Users className="w-3 h-3" />
                        ) : (
                          displayName[0]?.toUpperCase() || '?'
                        )}
                      </AvatarFallback>
                    </Avatar>
                    {room.room_type === 'direct' && (
                      <div className={cn(
                        'absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-background',
                        compact ? 'w-2.5 h-2.5' : 'w-3 h-3',
                        getStatusColor(status)
                      )} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className={cn("font-medium truncate", compact ? "text-sm" : "")}>{displayName}</span>
                      <span className={cn("text-muted-foreground flex-shrink-0", compact ? "text-[10px]" : "text-xs")}>
                        {formatDistanceToNow(new Date(room.updated_at), { addSuffix: false })}
                      </span>
                    </div>
                    <div className={cn("flex items-center gap-1 text-muted-foreground", compact ? "text-[10px]" : "text-xs")}>
                      {getRoomIcon(room)}
                      <span className="truncate">
                        {room.room_type === 'deal' ? 'Deal' : 
                         room.room_type === 'group' ? `${room.participants?.length || 0} members` : 
                         'Direct'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
};

export default ChatSidebar;
