import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import ChatSidebar from './ChatSidebar';
import ChatWindow from './ChatWindow';
import NewChatDialog from './NewChatDialog';
import { useAuth } from '@/contexts/AuthContext';
import { MessageCircle, Minus, X, Maximize2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ChatPanel: React.FC<ChatPanelProps> = ({ open, onOpenChange }) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedRoomName, setSelectedRoomName] = useState<string>('');
  const [showNewChat, setShowNewChat] = useState(false);
  const { user, isActive, lifecycleState } = useAuth();

  const canAccessChat = user && isActive && lifecycleState !== 'exited' && lifecycleState !== 'disabled';
  if (!canAccessChat || !open) return null;

  const handleSelectRoom = (roomId: string, roomName: string) => {
    setSelectedRoomId(roomId);
    setSelectedRoomName(roomName);
  };

  const handleChatCreated = (roomId: string, roomName: string) => {
    setSelectedRoomId(roomId);
    setSelectedRoomName(roomName);
    setShowNewChat(false);
  };

  const close = () => { onOpenChange(false); setIsMinimized(false); };

  if (isMinimized) {
    return (
      <div className="fixed bottom-5 right-5 z-50 w-64 bg-card border border-border rounded-lg shadow-xl">
        <div className="flex items-center justify-between px-3 py-2">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">Chat</span>
          </div>
          <div className="flex items-center gap-0.5">
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIsMinimized(false)}>
              <Maximize2 className="w-3.5 h-3.5" />
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={close}>
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={cn(
        "fixed top-0 right-0 z-50 h-full w-full sm:w-[360px] bg-card border-l border-border shadow-xl flex flex-col",
        "animate-in slide-in-from-right duration-200"
      )}>
        <div className="flex items-center justify-between px-3 py-2.5 border-b bg-muted/30 shrink-0">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold">Team Chat</span>
          </div>
          <div className="flex items-center gap-0.5">
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIsMinimized(true)}>
              <Minus className="w-3.5 h-3.5" />
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={close}>
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {!selectedRoomId ? (
            <ChatSidebar
              selectedRoomId={selectedRoomId}
              onSelectRoom={handleSelectRoom}
              onNewChat={() => setShowNewChat(true)}
              compact
            />
          ) : (
            <ChatWindow
              roomId={selectedRoomId}
              roomName={selectedRoomName}
              onBack={() => setSelectedRoomId(null)}
              onCall={() => {}}
              compact
            />
          )}
        </div>
      </div>

      <NewChatDialog
        open={showNewChat}
        onOpenChange={setShowNewChat}
        onChatCreated={handleChatCreated}
      />
    </>
  );
};

export default ChatPanel;
