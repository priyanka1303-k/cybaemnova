import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useChatRooms } from '@/hooks/useChat';
import { useUsers } from '@/hooks/useUsers';
import { Loader2, Users, MessageCircle } from 'lucide-react';

interface NewChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChatCreated: (roomId: string, roomName: string) => void;
}

const NewChatDialog: React.FC<NewChatDialogProps> = ({ open, onOpenChange, onChatCreated }) => {
  const [chatType, setChatType] = useState<'direct' | 'group'>('direct');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const { createRoom, getOrCreateDirectRoom } = useChatRooms();
  const { users = [] } = useUsers();

  React.useEffect(() => {
    import('@/integrations/supabase/client').then(({ supabase }) => {
      supabase.auth.getUser().then(({ data }) => {
        setCurrentUserId(data.user?.id || null);
      });
    });
  }, []);

  // Only show active, non-exited users from same tenant (useUsers already filters by tenant)
  const availableUsers = users.filter(u => {
    if (u.id === currentUserId) return false;
    if (!u.is_active) return false;
    if (u.lifecycle_state === 'exited' || u.lifecycle_state === 'disabled') return false;
    return true;
  });

  const handleCreate = async () => {
    if (selectedUsers.length === 0) return;
    setIsCreating(true);
    try {
      let room;
      let displayName = '';

      if (chatType === 'direct' && selectedUsers.length === 1) {
        room = await getOrCreateDirectRoom(selectedUsers[0]);
        displayName = users.find(u => u.id === selectedUsers[0])?.full_name || 'Chat';
      } else {
        room = await createRoom.mutateAsync({
          name: groupName || undefined,
          room_type: 'group',
          participant_ids: selectedUsers,
        });
        displayName = groupName || 'Group Chat';
      }

      if (room) {
        onChatCreated(room.id, displayName);
        onOpenChange(false);
        resetForm();
      }
    } catch (error) {
      console.error('Failed to create chat:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const resetForm = () => {
    setChatType('direct');
    setSelectedUsers([]);
    setGroupName('');
  };

  const toggleUser = (userId: string) => {
    if (chatType === 'direct') {
      setSelectedUsers([userId]);
    } else {
      setSelectedUsers(prev =>
        prev.includes(userId)
          ? prev.filter(id => id !== userId)
          : [...prev, userId]
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-sm">New Conversation</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {/* Type toggle */}
          <div className="flex gap-2">
            <Button
              variant={chatType === 'direct' ? 'default' : 'outline'}
              size="sm"
              onClick={() => { setChatType('direct'); setSelectedUsers([]); }}
              className="flex-1 h-8 text-xs"
            >
              <MessageCircle className="w-3.5 h-3.5 mr-1.5" />
              Direct
            </Button>
            <Button
              variant={chatType === 'group' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChatType('group')}
              className="flex-1 h-8 text-xs"
            >
              <Users className="w-3.5 h-3.5 mr-1.5" />
              Group
            </Button>
          </div>

          {/* Group name */}
          {chatType === 'group' && (
            <div>
              <Label className="text-xs">Group Name</Label>
              <Input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Enter group name"
                className="h-8 text-xs"
              />
            </div>
          )}

          {/* User list */}
          <div>
            <Label className="text-xs">
              {chatType === 'direct' ? 'Select Person' : 'Select Members'}
            </Label>
            <ScrollArea className="h-48 border rounded-lg p-1 mt-1">
              {availableUsers.length === 0 ? (
                <div className="text-center text-muted-foreground py-6 text-xs">
                  No users available
                </div>
              ) : (
                availableUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-2.5 p-2 hover:bg-muted rounded cursor-pointer"
                    onClick={() => toggleUser(user.id)}
                  >
                    {chatType === 'group' && (
                      <Checkbox checked={selectedUsers.includes(user.id)} />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium truncate">{user.full_name}</span>
                        {user.role && (
                          <Badge variant="outline" className="text-[9px] h-3.5 px-1">
                            {user.role}
                          </Badge>
                        )}
                      </div>
                      <div className="text-[10px] text-muted-foreground truncate">{user.email}</div>
                    </div>
                    {chatType === 'direct' && selectedUsers.includes(user.id) && (
                      <div className="w-2 h-2 bg-primary rounded-full shrink-0" />
                    )}
                  </div>
                ))
              )}
            </ScrollArea>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="text-xs h-8">
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreate}
              disabled={selectedUsers.length === 0 || isCreating || (chatType === 'group' && !groupName)}
              className="text-xs h-8"
            >
              {isCreating && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
              Start Chat
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NewChatDialog;
