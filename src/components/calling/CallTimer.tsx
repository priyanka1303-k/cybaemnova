import React from 'react';
import { Button } from '@/components/ui/button';
import { Play, Square, Timer } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CallTimerProps {
  callId: string;
  callStatus: 'idle' | 'in_progress' | 'completed';
  callStartTime: string | null;
  callDurationSeconds: number | null;
  onStartCall: (id: string) => void;
  onStopCall: (id: string) => void;
  isStarting?: boolean;
  isStopping?: boolean;
}

export const CallTimer: React.FC<CallTimerProps> = ({
  callId,
  callStatus,
  callStartTime,
  callDurationSeconds,
  onStartCall,
  onStopCall,
  isStarting,
  isStopping,
}) => {
  const [elapsed, setElapsed] = React.useState(0);

  // Resume timer from stored start time
  React.useEffect(() => {
    if (callStatus === 'in_progress' && callStartTime) {
      const startTime = new Date(callStartTime).getTime();
      
      const updateElapsed = () => {
        const now = Date.now();
        setElapsed(Math.floor((now - startTime) / 1000));
      };
      
      updateElapsed();
      const interval = setInterval(updateElapsed, 1000);
      return () => clearInterval(interval);
    } else if (callStatus === 'completed' && callDurationSeconds) {
      setElapsed(callDurationSeconds);
    } else {
      setElapsed(0);
    }
  }, [callStatus, callStartTime, callDurationSeconds]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (callStatus === 'idle') {
    return (
      <Button
        size="lg"
        variant="default"
        onClick={() => onStartCall(callId)}
        disabled={isStarting}
        className="gap-2 bg-green-600 hover:bg-green-700"
      >
        <Play className="w-4 h-4" />
        Start Call
      </Button>
    );
  }

  if (callStatus === 'in_progress') {
    return (
      <div className="flex items-center gap-3">
        <div className={cn(
          "flex items-center gap-2 px-3 py-2 rounded-lg font-mono text-lg",
          "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 animate-pulse"
        )}>
          <Timer className="w-4 h-4" />
          {formatDuration(elapsed)}
        </div>
        <Button
          size="lg"
          variant="destructive"
          onClick={() => onStopCall(callId)}
          disabled={isStopping}
          className="gap-2"
        >
          <Square className="w-4 h-4" />
          Stop Call
        </Button>
      </div>
    );
  }

  // Completed status
  return (
    <div className="flex items-center gap-2 text-muted-foreground">
      <Timer className="w-4 h-4" />
      <span className="font-mono">{formatDuration(callDurationSeconds || 0)}</span>
    </div>
  );
};
