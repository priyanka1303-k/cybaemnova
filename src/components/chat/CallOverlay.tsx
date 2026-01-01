import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useUsers } from '@/hooks/useUsers';
import { Phone, PhoneOff, Mic, MicOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CallOverlayProps {
  callId: string;
  receiverId: string | null;
  onEnd: () => void;
}

const CallOverlay: React.FC<CallOverlayProps> = ({ callId, receiverId, onEnd }) => {
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const { users } = useUsers();

  const receiver = users.find(u => u.id === receiverId);
  const receiverName = receiver?.full_name || 'Unknown';

  // Call timer
  useEffect(() => {
    const timer = setInterval(() => {
      setDuration(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed bottom-24 right-6 w-64 bg-card border rounded-lg shadow-xl z-[60] overflow-hidden animate-scale-in">
      {/* Header */}
      <div className="bg-primary/10 px-4 py-3 flex items-center gap-3">
        <div className="relative">
          <Avatar className="w-10 h-10">
            <AvatarFallback>{receiverName[0]?.toUpperCase() || '?'}</AvatarFallback>
          </Avatar>
          <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-background animate-pulse" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm truncate">{receiverName}</div>
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <Phone className="w-3 h-3 text-green-500" />
            <span>{formatDuration(duration)}</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3 p-3 bg-muted/30">
        <Button
          size="icon"
          variant={isMuted ? "destructive" : "outline"}
          className="h-10 w-10 rounded-full"
          onClick={() => setIsMuted(!isMuted)}
        >
          {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </Button>
        <Button
          size="icon"
          variant="destructive"
          className="h-12 w-12 rounded-full"
          onClick={onEnd}
        >
          <PhoneOff className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
};

export default CallOverlay;
