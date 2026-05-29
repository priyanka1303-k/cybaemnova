import React from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useChatRooms, ChatRoom } from '@/hooks/useChat';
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
  const { rooms: allRooms, isLoading } = useChatRooms();
  const { users } = useUsers();
  const rooms = allRooms.filter((r: any) => {
    if (r.room_type !== 'direct' && r.room_type !== 'group') return false;
    if (r.closure_id || r.lead_id || r.client_id || r.prospect_id || r.delivery_id || r.ticket_id || r.task_id) return false;
    return true;
  });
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
      const otherParticipant = room.participants.find(p => p.user_id !== currentUserId);
      return otherParticipant ? getUserName(otherParticipant.user_id) : 'Direct Chat';
    }
    return room.room_type === 'group' ? 'Group Chat' : 'Chat';
  };

  return (
    <div className="flex flex-col bg-card w-full">
      <div className="border-b flex items-center justify-between px-2 py-1.5">
        <h2 className="text-sm font-semibold">Chats</h2>
        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onNewChat}>
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : rooms.length === 0 ? (
          <div className="text-center text-muted-foreground p-3 text-xs">
            No conversations yet
          </div>
        ) : (
          <div className="p-1 space-y-0.5">
            {rooms.map((room) => {
              const displayName = getRoomDisplayName(room);
              const isSelected = room.id === selectedRoomId;
              const isGroup = room.room_type === 'group';

              return (
                <button
                  key={room.id}
                  onClick={() => onSelectRoom(room.id, displayName)}
                  className={cn(
                    'w-full flex items-center gap-2 rounded-lg text-left transition-colors p-2',
                    isSelected ? 'bg-primary/10' : 'hover:bg-muted'
                  )}
                >
                  <Avatar className="w-8 h-8 shrink-0">
                    <AvatarFallback className="text-xs">
                      {isGroup ? <Users className="w-3 h-3" /> : displayName[0]?.toUpperCase() || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-sm font-medium truncate">{displayName}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {formatDistanceToNow(new Date(room.updated_at), { addSuffix: false })}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      {isGroup ? <Users className="w-2.5 h-2.5" /> : <MessageCircle className="w-2.5 h-2.5" />}
                      <span className="truncate">
                        {isGroup ? `${room.participants?.length || 0} members` : 'Direct'}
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
