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
}

const ChatSidebar: React.FC<ChatSidebarProps> = ({ selectedRoomId, onSelectRoom, onNewChat }) => {
  const { rooms, isLoading } = useChatRooms();
  const { getStatusForUser, getStatusColor } = useUserStatus();
  const { users } = useUsers();

  const getUserName = (userId: string) => {
    return users.find(u => u.id === userId)?.full_name || 'Unknown';
  };

  const getRoomDisplayName = (room: ChatRoom) => {
    if (room.name) return room.name;
    if (room.room_type === 'direct' && room.participants) {
      // Get the other participant's name
      const otherParticipant = room.participants[0];
      return otherParticipant ? getUserName(otherParticipant.user_id) : 'Direct Chat';
    }
    return room.room_type === 'group' ? 'Group Chat' : 'Chat';
  };

  const getRoomIcon = (room: ChatRoom) => {
    switch (room.room_type) {
      case 'group':
      case 'deal':
        return <Users className="w-4 h-4" />;
      default:
        return <MessageCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="w-80 border-r flex flex-col bg-card">
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="font-semibold">Chats</h2>
        <Button size="sm" variant="ghost" onClick={onNewChat}>
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : rooms.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground text-sm">
            No conversations yet
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {rooms.map((room) => {
              const displayName = getRoomDisplayName(room);
              const isSelected = room.id === selectedRoomId;
              const firstParticipant = room.participants?.[0];
              const status = firstParticipant ? getStatusForUser(firstParticipant.user_id) : 'offline';

              return (
                <button
                  key={room.id}
                  onClick={() => onSelectRoom(room.id, displayName)}
                  className={cn(
                    'w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors',
                    isSelected ? 'bg-primary/10' : 'hover:bg-muted'
                  )}
                >
                  <div className="relative">
                    <Avatar className="w-10 h-10">
                      <AvatarFallback>
                        {room.room_type === 'group' ? (
                          <Users className="w-4 h-4" />
                        ) : (
                          displayName[0]?.toUpperCase() || '?'
                        )}
                      </AvatarFallback>
                    </Avatar>
                    {room.room_type === 'direct' && (
                      <div className={cn(
                        'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background',
                        getStatusColor(status)
                      )} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-medium truncate">{displayName}</span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(room.updated_at), { addSuffix: false })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      {getRoomIcon(room)}
                      <span className="truncate">
                        {room.room_type === 'deal' ? 'Deal Chat' : 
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
