import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import ChatSidebar from './ChatSidebar';
import ChatWindow from './ChatWindow';
import NewChatDialog from './NewChatDialog';
import { useAuth } from '@/contexts/AuthContext';
import { MessageCircle, Minus, X, Maximize2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const ChatPanel: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedRoomName, setSelectedRoomName] = useState<string>('');
  const [showNewChat, setShowNewChat] = useState(false);
  const { user, isActive, lifecycleState } = useAuth();

  const canAccessChat = user && isActive && lifecycleState !== 'exited' && lifecycleState !== 'disabled';

  if (!canAccessChat) return null;

  const handleSelectRoom = (roomId: string, roomName: string) => {
    setSelectedRoomId(roomId);
    setSelectedRoomName(roomName);
  };

  const handleChatCreated = (roomId: string, roomName: string) => {
    setSelectedRoomId(roomId);
    setSelectedRoomName(roomName);
    setShowNewChat(false);
  };

  // Floating button (closed state) — positioned above typical pagination/buttons
  if (!isOpen) {
    return (
      <Button
        size="icon"
        className="fixed bottom-20 right-5 z-50 w-12 h-12 rounded-full shadow-lg bg-primary hover:bg-primary/90"
        onClick={() => setIsOpen(true)}
      >
        <MessageCircle className="w-5 h-5" />
      </Button>
    );
  }

  // Minimized bar (bottom-right)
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
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setIsOpen(false); setIsMinimized(false); }}>
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Full chat panel (fixed right side)
  return (
    <>
      <div className={cn(
        "fixed top-0 right-0 z-50 h-full w-full sm:w-[340px] bg-card border-l border-border shadow-xl flex flex-col",
        "animate-in slide-in-from-right duration-200"
      )}>
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2.5 border-b bg-muted/30 shrink-0">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold">Chat</span>
          </div>
          <div className="flex items-center gap-0.5">
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIsMinimized(true)}>
              <Minus className="w-3.5 h-3.5" />
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIsOpen(false)}>
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* Content */}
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
