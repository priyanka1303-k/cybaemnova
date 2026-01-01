import React, { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ChatSidebar from './ChatSidebar';
import ChatWindow from './ChatWindow';
import NewChatDialog from './NewChatDialog';
import { useUserStatus, useUserPresence, UserStatusType } from '@/hooks/useUserStatus';
import { MessageCircle, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

const ChatPanel: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedRoomName, setSelectedRoomName] = useState<string>('');
  const [showNewChat, setShowNewChat] = useState(false);
  const { updateStatus, getStatusColor } = useUserStatus();

  // Set user presence when chat panel mounts
  useUserPresence();

  const handleSelectRoom = (roomId: string, roomName: string) => {
    setSelectedRoomId(roomId);
    setSelectedRoomName(roomName);
  };

  const handleChatCreated = (roomId: string, roomName: string) => {
    setSelectedRoomId(roomId);
    setSelectedRoomName(roomName);
    setShowNewChat(false);
  };

  const statusOptions: { value: UserStatusType; label: string }[] = [
    { value: 'available', label: 'Available' },
    { value: 'busy', label: 'Busy' },
    { value: 'away', label: 'Away' },
    { value: 'offline', label: 'Appear Offline' },
  ];

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button 
            size="icon" 
            variant="outline"
            className="fixed bottom-6 right-6 w-14 h-14 rounded-full shadow-lg z-50"
          >
            <MessageCircle className="w-6 h-6" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-full sm:w-[600px] lg:w-[800px] p-0 flex flex-col">
          <SheetHeader className="p-4 border-b">
            <div className="flex items-center justify-between">
              <SheetTitle>Messages</SheetTitle>
              <div className="flex items-center gap-2">
                <Select
                  onValueChange={(value) => updateStatus.mutate(value as UserStatusType)}
                  defaultValue="available"
                >
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        <div className="flex items-center gap-2">
                          <Circle className={cn('w-2 h-2 fill-current', getStatusColor(option.value).replace('bg-', 'text-'))} />
                          {option.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </SheetHeader>
          
          <div className="flex-1 flex overflow-hidden">
            <ChatSidebar
              selectedRoomId={selectedRoomId}
              onSelectRoom={handleSelectRoom}
              onNewChat={() => setShowNewChat(true)}
            />
            <ChatWindow
              roomId={selectedRoomId}
              roomName={selectedRoomName}
            />
          </div>
        </SheetContent>
      </Sheet>

      <NewChatDialog
        open={showNewChat}
        onOpenChange={setShowNewChat}
        onChatCreated={handleChatCreated}
      />
    </>
  );
};

export default ChatPanel;
