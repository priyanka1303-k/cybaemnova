import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ChatSidebar from './ChatSidebar';
import ChatWindow from './ChatWindow';
import NewChatDialog from './NewChatDialog';
import CallOverlay from './CallOverlay';
import { useUserStatus, useUserPresence, UserStatusType } from '@/hooks/useUserStatus';
import { useCallLogs } from '@/hooks/useCallLogs';
import { useAuth } from '@/contexts/AuthContext';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useDraggable } from '@/hooks/useDraggable';
import { MessageCircle, Circle, Minus, X, GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

const ChatPanel: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedRoomName, setSelectedRoomName] = useState<string>('');
  const [showNewChat, setShowNewChat] = useState(false);
  const [activeCallId, setActiveCallId] = useState<string | null>(null);
  const [callReceiverId, setCallReceiverId] = useState<string | null>(null);
  const { updateStatus, getStatusColor } = useUserStatus();
  const { initiateCall, endCall } = useCallLogs();
  const { user, isActive, lifecycleState } = useAuth();
  const { hasModuleAccess } = useAccessControl();
  const { position, isDragging, hasMoved, handlers } = useDraggable();

  // Set user presence when chat panel mounts
  useUserPresence();

  // ROLE-BASED ACCESS: Hide chat for unauthenticated, inactive, or exited users
  // Also check module access if configured
  const canAccessChat = user && 
    isActive && 
    lifecycleState !== 'exited' && 
    lifecycleState !== 'disabled';

  const handleSelectRoom = (roomId: string, roomName: string) => {
    setSelectedRoomId(roomId);
    setSelectedRoomName(roomName);
  };

  const handleChatCreated = (roomId: string, roomName: string) => {
    setSelectedRoomId(roomId);
    setSelectedRoomName(roomName);
    setShowNewChat(false);
  };

  const handleStartCall = async (receiverId: string) => {
    if (!receiverId) return;
    try {
      const result = await initiateCall.mutateAsync({
        receiver_id: receiverId,
        room_id: selectedRoomId || undefined,
      });
      setActiveCallId(result.id);
      setCallReceiverId(receiverId);
    } catch (error) {
      console.error('Failed to start call:', error);
    }
  };

  const handleEndCall = async () => {
    if (activeCallId) {
      await endCall(activeCallId);
      setActiveCallId(null);
      setCallReceiverId(null);
    }
  };

  const statusOptions: { value: UserStatusType; label: string }[] = [
    { value: 'available', label: 'Available' },
    { value: 'busy', label: 'Busy' },
    { value: 'away', label: 'Away' },
    { value: 'offline', label: 'Appear Offline' },
  ];

  // STEP 1: Hide chat entirely for unauthorized users
  if (!canAccessChat) {
    return null;
  }

  // Floating chat button when closed
  if (!isOpen) {
    return (
      <div
        style={{ left: position.x, top: position.y, position: 'fixed' }}
        className="z-50 touch-none"
        {...handlers}
      >
        <Button 
          size="icon" 
          className={cn(
            "w-14 h-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 transition-shadow",
            isDragging && "shadow-2xl scale-110 cursor-grabbing"
          )}
          onClick={() => {
            if (!hasMoved.current) setIsOpen(true);
          }}
        >
          <MessageCircle className="w-6 h-6" />
        </Button>
      </div>
    );
  }

  // Minimized state - just show header bar
  if (isMinimized) {
    return (
      <div className="fixed bottom-6 right-6 w-80 bg-card border rounded-lg shadow-xl z-50 animate-scale-in">
        <div className="flex items-center justify-between p-3 border-b">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-primary" />
            <span className="font-medium text-sm">Messages</span>
          </div>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIsMinimized(false)}>
              <Minus className="w-4 h-4" />
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIsOpen(false)}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Compact Chat Widget */}
      <div className="fixed bottom-0 right-0 w-full h-[100dvh] sm:bottom-6 sm:right-6 sm:w-[360px] sm:h-[480px] bg-card border rounded-none sm:rounded-lg shadow-xl z-50 flex flex-col animate-scale-in overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/30">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">Messages</span>
          </div>
          <div className="flex items-center gap-1">
            <Select
              onValueChange={(value) => updateStatus.mutate(value as UserStatusType)}
              defaultValue="available"
            >
              <SelectTrigger className="h-7 w-28 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex items-center gap-2">
                      <Circle className={cn('w-2 h-2 fill-current', getStatusColor(option.value).replace('bg-', 'text-'))} />
                      <span className="text-xs">{option.label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIsMinimized(true)}>
              <Minus className="w-4 h-4" />
            </Button>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIsOpen(false)}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        {/* Chat Content */}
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
              onCall={handleStartCall}
              compact
            />
          )}
        </div>
      </div>

      {/* Call Overlay */}
      {activeCallId && (
        <CallOverlay
          callId={activeCallId}
          receiverId={callReceiverId}
          onEnd={handleEndCall}
        />
      )}

      <NewChatDialog
        open={showNewChat}
        onOpenChange={setShowNewChat}
        onChatCreated={handleChatCreated}
      />
    </>
  );
};

export default ChatPanel;
