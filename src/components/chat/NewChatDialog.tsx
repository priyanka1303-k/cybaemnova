import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useChatRooms } from '@/hooks/useChat';
import { useUsers } from '@/hooks/useUsers';
import { useClosures } from '@/hooks/useClosures';
import { Loader2, Users, MessageCircle } from 'lucide-react';

interface NewChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChatCreated: (roomId: string, roomName: string) => void;
}

const NewChatDialog: React.FC<NewChatDialogProps> = ({ open, onOpenChange, onChatCreated }) => {
  const [chatType, setChatType] = useState<'direct' | 'group' | 'deal'>('direct');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [selectedDeal, setSelectedDeal] = useState<string>('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  
  const { createRoom, getOrCreateDirectRoom } = useChatRooms();
  const { users } = useUsers();
  const { closures } = useClosures();
  const [isCreating, setIsCreating] = useState(false);

  // Get current user ID
  React.useEffect(() => {
    import('@/integrations/supabase/client').then(({ supabase }) => {
      supabase.auth.getUser().then(({ data }) => {
        setCurrentUserId(data.user?.id || null);
      });
    });
  }, []);

  // STEP 4: Filter out current user AND inactive/exited/disabled users
  // Only show active users who can participate in chat
  const availableUsers = users.filter(u => {
    if (u.id === currentUserId) return false;
    if (!u.is_active) return false;
    // Filter out exited/disabled users based on lifecycle_state
    if (u.lifecycle_state === 'exited' || u.lifecycle_state === 'disabled') {
      return false;
    }
    return true;
  });

  const handleCreate = async () => {
    if (selectedUsers.length === 0) return;
    
    setIsCreating(true);
    try {
      let room;
      
      if (chatType === 'direct' && selectedUsers.length === 1) {
        room = await getOrCreateDirectRoom(selectedUsers[0]);
      } else {
        room = await createRoom.mutateAsync({
          name: chatType === 'group' ? groupName : undefined,
          room_type: chatType,
          participant_ids: selectedUsers,
          closure_id: chatType === 'deal' ? selectedDeal : undefined,
        });
      }
      
      if (room) {
        const displayName = chatType === 'group' ? groupName : 
                           chatType === 'deal' ? `Deal #${closures.find(c => c.id === selectedDeal)?.deal_number}` :
                           users.find(u => u.id === selectedUsers[0])?.full_name || 'Chat';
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
    setSelectedDeal('');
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New Conversation</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2">
            <Button
              variant={chatType === 'direct' ? 'default' : 'outline'}
              size="sm"
              onClick={() => { setChatType('direct'); setSelectedUsers([]); }}
              className="flex-1"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              Direct
            </Button>
            <Button
              variant={chatType === 'group' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChatType('group')}
              className="flex-1"
            >
              <Users className="w-4 h-4 mr-2" />
              Group
            </Button>
            <Button
              variant={chatType === 'deal' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChatType('deal')}
              className="flex-1"
            >
              Deal
            </Button>
          </div>

          {chatType === 'group' && (
            <div className="space-y-2">
              <Label>Group Name</Label>
              <Input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Enter group name"
              />
            </div>
          )}

          {chatType === 'deal' && (
            <div className="space-y-2">
              <Label>Select Deal</Label>
              <Select value={selectedDeal} onValueChange={setSelectedDeal}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a deal" />
                </SelectTrigger>
                <SelectContent>
                  {closures.map((closure) => (
                    <SelectItem key={closure.id} value={closure.id}>
                      #{closure.deal_number} - {closure.business_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>
              {chatType === 'direct' ? 'Select User' : 'Select Participants'}
            </Label>
            <ScrollArea className="h-48 border rounded-lg p-2">
              {availableUsers.length === 0 ? (
                <div className="text-center text-muted-foreground py-4">
                  No other users available
                </div>
              ) : (
                availableUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-3 p-2 hover:bg-muted rounded cursor-pointer"
                    onClick={() => toggleUser(user.id)}
                  >
                    {chatType !== 'direct' && (
                      <Checkbox checked={selectedUsers.includes(user.id)} />
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{user.full_name}</span>
                        {user.role && (
                          <Badge variant="outline" className="text-[10px] h-4 px-1">
                            {user.role}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">{user.email}</div>
                    </div>
                    {chatType === 'direct' && selectedUsers.includes(user.id) && (
                      <div className="w-2 h-2 bg-primary rounded-full" />
                    )}
                  </div>
                ))
              )}
            </ScrollArea>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreate} 
              disabled={selectedUsers.length === 0 || isCreating || (chatType === 'group' && !groupName)}
            >
              {isCreating ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              Start Chat
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NewChatDialog;
