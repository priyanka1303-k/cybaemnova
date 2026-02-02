import React, { useState } from 'react';
import { useVoiceCommands } from '@/hooks/useVoiceCommands';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Mic, MicOff, Settings, Volume2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export const VoiceCommandButton: React.FC = () => {
  const {
    isSupported,
    isEnabled,
    isListening,
    transcript,
    pendingCommand,
    commands,
    startListening,
    stopListening,
    toggleEnabled,
    confirmPendingCommand,
    cancelPendingCommand,
  } = useVoiceCommands();

  const [showSettings, setShowSettings] = useState(false);

  if (!isSupported) {
    return null; // Don't render if not supported
  }

  return (
    <>
      {/* Main Voice Button */}
      <Sheet>
        <SheetTrigger asChild>
          <Button
            variant={isEnabled ? "default" : "ghost"}
            size="icon"
            className={cn(
              "relative h-9 w-9 rounded-full transition-all",
              isListening && "bg-primary animate-pulse"
            )}
          >
            {isListening ? (
              <Mic className="h-4 w-4 text-primary-foreground" />
            ) : (
              <MicOff className="h-4 w-4" />
            )}
            {isEnabled && !isListening && (
              <span className="absolute -top-1 -right-1 h-2 w-2 bg-green-500 rounded-full" />
            )}
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="h-[400px]">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Volume2 className="h-5 w-5" />
              Voice Commands
            </SheetTitle>
            <SheetDescription>
              {isEnabled 
                ? "Tap the microphone to give a voice command"
                : "Enable voice commands to control the CRM hands-free"
              }
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-6">
            {/* Enable Toggle */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="voice-enabled">Voice Commands</Label>
                <p className="text-sm text-muted-foreground">
                  {isEnabled ? "Enabled" : "Disabled"}
                </p>
              </div>
              <Switch
                id="voice-enabled"
                checked={isEnabled}
                onCheckedChange={toggleEnabled}
              />
            </div>

            {isEnabled && (
              <>
                {/* Microphone Button */}
                <div className="flex justify-center">
                  <Button
                    size="lg"
                    variant={isListening ? "default" : "outline"}
                    className={cn(
                      "h-20 w-20 rounded-full",
                      isListening && "bg-primary animate-pulse"
                    )}
                    onClick={isListening ? stopListening : startListening}
                  >
                    {isListening ? (
                      <Loader2 className="h-8 w-8 animate-spin" />
                    ) : (
                      <Mic className="h-8 w-8" />
                    )}
                  </Button>
                </div>

                {/* Transcript Display */}
                {transcript && (
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">Heard:</p>
                    <p className="font-medium">"{transcript}"</p>
                  </div>
                )}

                {/* Available Commands */}
                <div>
                  <h4 className="text-sm font-medium mb-2">Available Commands</h4>
                  <ScrollArea className="h-[150px]">
                    <div className="space-y-2">
                      {commands.map((cmd, index) => (
                        <div key={index} className="flex items-center gap-2 text-sm">
                          <Badge variant="outline" className="text-xs">
                            {cmd.phrases[0]}
                          </Badge>
                          <span className="text-muted-foreground">
                            {cmd.description}
                          </span>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Confirmation Dialog */}
      <Dialog open={!!pendingCommand} onOpenChange={() => cancelPendingCommand()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Action</DialogTitle>
            <DialogDescription>
              {pendingCommand?.description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={cancelPendingCommand}>
              Cancel
            </Button>
            <Button onClick={confirmPendingCommand}>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
