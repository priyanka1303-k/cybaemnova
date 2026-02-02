import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useChatRooms } from '@/hooks/useChat';
import { useEntityChat, EntityType } from '@/hooks/useEntityChat';
import { useUsers } from '@/hooks/useUsers';
import { useClosures } from '@/hooks/useClosures';
import { useClients } from '@/hooks/useClients';
import { useLeads } from '@/hooks/useLeads';
import { Loader2, Users, MessageCircle, Building2, User, Briefcase, Truck } from 'lucide-react';

interface NewChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChatCreated: (roomId: string, roomName: string) => void;
}

const NewChatDialog: React.FC<NewChatDialogProps> = ({ open, onOpenChange, onChatCreated }) => {
  const [chatTab, setChatTab] = useState<'people' | 'entity'>('people');
  const [chatType, setChatType] = useState<'direct' | 'group' | 'deal'>('direct');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [selectedDeal, setSelectedDeal] = useState<string>('');
  const [selectedEntityType, setSelectedEntityType] = useState<EntityType>('client');
  const [selectedEntityId, setSelectedEntityId] = useState<string>('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  
  const { createRoom, getOrCreateDirectRoom } = useChatRooms();
  const { getOrCreateEntityChat } = useEntityChat();
  const { users = [] } = useUsers();
  const { closures = [] } = useClosures();
  const { clients = [] } = useClients();
  const { leads = [] } = useLeads();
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
    setIsCreating(true);
    try {
      let room;
      let displayName = '';
      
      if (chatTab === 'entity' && selectedEntityId) {
        // Create entity-based chat
        const entityData = getEntityData();
        const roomId = await getOrCreateEntityChat.mutateAsync({
          entityType: selectedEntityType,
          entityId: selectedEntityId,
          entityName: entityData?.name || 'Entity Chat',
          participantIds: selectedUsers,
        });
        
        if (roomId) {
          displayName = entityData?.name || 'Entity Chat';
          onChatCreated(roomId, displayName);
          onOpenChange(false);
          resetForm();
        }
        return;
      }
      
      if (selectedUsers.length === 0) return;
      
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
        displayName = chatType === 'group' ? groupName : 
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

  const getEntityData = () => {
    switch (selectedEntityType) {
      case 'client':
        const client = clients.find(c => c.id === selectedEntityId);
        return client ? { id: client.id, name: client.business_name } : null;
      case 'lead':
        const lead = leads.find(l => l.id === selectedEntityId);
        return lead ? { id: lead.id, name: lead.business_name } : null;
      case 'closure':
        const closure = closures.find(c => c.id === selectedEntityId);
        return closure ? { id: closure.id, name: `Deal #${closure.deal_number}: ${closure.business_name}` } : null;
      default:
        return null;
    }
  };

  const resetForm = () => {
    setChatTab('people');
    setChatType('direct');
    setSelectedUsers([]);
    setGroupName('');
    setSelectedDeal('');
    setSelectedEntityType('client');
    setSelectedEntityId('');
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

        <Tabs value={chatTab} onValueChange={(v) => setChatTab(v as 'people' | 'entity')}>
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="people" className="text-xs">
              <Users className="w-3.5 h-3.5 mr-1.5" />
              People
            </TabsTrigger>
            <TabsTrigger value="entity" className="text-xs">
              <Building2 className="w-3.5 h-3.5 mr-1.5" />
              Entity
            </TabsTrigger>
          </TabsList>

          <TabsContent value="people" className="space-y-4 mt-0">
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
                <Briefcase className="w-4 h-4 mr-2" />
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
              <ScrollArea className="h-40 border rounded-lg p-2">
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
          </TabsContent>

          <TabsContent value="entity" className="space-y-4 mt-0">
            <div className="space-y-2">
              <Label>Entity Type</Label>
              <Select value={selectedEntityType} onValueChange={(v) => { setSelectedEntityType(v as EntityType); setSelectedEntityId(''); }}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="client"><Building2 className="w-3.5 h-3.5 mr-2 inline" /> Client</SelectItem>
                  <SelectItem value="lead"><User className="w-3.5 h-3.5 mr-2 inline" /> Lead</SelectItem>
                  <SelectItem value="closure"><Briefcase className="w-3.5 h-3.5 mr-2 inline" /> Deal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Select {selectedEntityType}</Label>
              <Select value={selectedEntityId} onValueChange={setSelectedEntityId}>
                <SelectTrigger>
                  <SelectValue placeholder={`Select a ${selectedEntityType}`} />
                </SelectTrigger>
                <SelectContent>
                  {selectedEntityType === 'client' && clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
                  ))}
                  {selectedEntityType === 'lead' && leads.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.business_name}</SelectItem>
                  ))}
                  {selectedEntityType === 'closure' && closures.map((c) => (
                    <SelectItem key={c.id} value={c.id}>#{c.deal_number} - {c.business_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleCreate} 
            disabled={(chatTab === 'people' && selectedUsers.length === 0) || (chatTab === 'entity' && !selectedEntityId) || isCreating || (chatType === 'group' && !groupName)}
          >
            {isCreating ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : null}
            Start Chat
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NewChatDialog;
