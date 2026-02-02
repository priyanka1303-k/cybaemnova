import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

interface VoiceCommand {
  phrases: string[];
  action: () => void;
  description: string;
  requiresConfirmation?: boolean;
}

export function useVoiceCommands() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isListening, setIsListening] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [pendingCommand, setPendingCommand] = useState<VoiceCommand | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  

  // Check if speech recognition is available
  const isSupported = typeof window !== 'undefined' && 
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  // Define available commands
  const commands: VoiceCommand[] = [
    {
      phrases: ['show my leads', 'open leads', 'go to leads', 'my leads'],
      action: () => navigate('/leads'),
      description: 'Navigate to My Leads',
    },
    {
      phrases: ['show my deals', 'open deals', 'go to deals', 'my deals'],
      action: () => navigate('/closures'),
      description: 'Navigate to My Deals',
    },
    {
      phrases: ['show tasks', 'open tasks', 'go to tasks', 'my tasks'],
      action: () => navigate('/tasks'),
      description: 'Navigate to Tasks',
    },
    {
      phrases: ['open dashboard', 'go to dashboard', 'show dashboard'],
      action: () => navigate('/dashboard'),
      description: 'Navigate to Dashboard',
    },
    {
      phrases: ['open prospects', 'show prospects', 'ai prospects'],
      action: () => navigate('/ai-prospects'),
      description: 'Navigate to AI Prospects',
    },
    {
      phrases: ['what should i do', 'what should i do today', 'whats next', "what's next"],
      action: () => {
        toast({
          title: "Opening Action Planner",
          description: "Generating your daily action plan...",
        });
        // Dispatch custom event for action planner
        window.dispatchEvent(new CustomEvent('open-action-planner'));
      },
      description: 'Open AI Action Planner',
    },
    {
      phrases: ['open chat', 'show chat', 'start chat'],
      action: () => {
        window.dispatchEvent(new CustomEvent('open-chat-panel'));
      },
      description: 'Open Chat Panel',
    },
    {
      phrases: ['open search', 'search', 'find'],
      action: () => {
        window.dispatchEvent(new CustomEvent('open-global-search'));
      },
      description: 'Open Global Search',
    },
  ];

  const initRecognition = useCallback(() => {
    if (!isSupported) return null;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const current = event.resultIndex;
      const result = event.results[current];
      const text = result[0].transcript.toLowerCase().trim();
      setTranscript(text);

      if (result.isFinal) {
        processCommand(text);
      }
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      
      if (event.error !== 'aborted') {
        toast({
          title: "Voice Command Error",
          description: `Could not process voice: ${event.error}`,
          variant: "destructive",
        });
      }
    };

    return recognition;
  }, [isSupported, toast]);

  const processCommand = useCallback((text: string) => {
    const matchedCommand = commands.find(cmd =>
      cmd.phrases.some(phrase => text.includes(phrase))
    );

    if (matchedCommand) {
      if (matchedCommand.requiresConfirmation) {
        setPendingCommand(matchedCommand);
        toast({
          title: "Confirm Action",
          description: `Say "yes" to confirm: ${matchedCommand.description}`,
        });
      } else {
        matchedCommand.action();
        toast({
          title: "Command Executed",
          description: matchedCommand.description,
        });
      }
    } else {
      toast({
        title: "Command Not Recognized",
        description: `"${text}" - Try saying "Show my leads" or "What should I do today?"`,
        variant: "destructive",
      });
    }
    setTranscript('');
  }, [commands, toast]);

  const confirmPendingCommand = useCallback(() => {
    if (pendingCommand) {
      pendingCommand.action();
      toast({
        title: "Command Confirmed",
        description: pendingCommand.description,
      });
      setPendingCommand(null);
    }
  }, [pendingCommand, toast]);

  const cancelPendingCommand = useCallback(() => {
    setPendingCommand(null);
    toast({
      title: "Command Cancelled",
    });
  }, [toast]);

  const startListening = useCallback(() => {
    if (!isSupported) {
      toast({
        title: "Not Supported",
        description: "Voice commands are not supported in this browser",
        variant: "destructive",
      });
      return;
    }

    if (!recognitionRef.current) {
      recognitionRef.current = initRecognition();
    }

    try {
      recognitionRef.current?.start();
    } catch (err) {
      console.error('Failed to start recognition:', err);
    }
  }, [isSupported, initRecognition, toast]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const toggleEnabled = useCallback(() => {
    setIsEnabled(prev => !prev);
    if (isListening) {
      stopListening();
    }
  }, [isListening, stopListening]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  return {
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
  };
}

// Type declarations for Speech Recognition API
declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    SpeechRecognition: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    webkitSpeechRecognition: any;
  }
}
