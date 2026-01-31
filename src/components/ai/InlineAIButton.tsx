import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAIRouter, AITask, EntityType } from '@/hooks/useAIRouter';
import { 
  Brain, 
  Sparkles, 
  Loader2, 
  Copy, 
  Check,
  Search,
  MessageSquare,
  Mail,
  Target,
  Briefcase,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface InlineAIButtonProps {
  entityType: EntityType;
  entityId: string;
  entityName?: string;
  size?: 'sm' | 'default' | 'icon';
  variant?: 'default' | 'outline' | 'ghost';
  className?: string;
  defaultPrompt?: string;
}

interface QuickAction {
  id: AITask;
  label: string;
  icon: React.ReactNode;
  prompt: (name: string) => string;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'research',
    label: 'Research',
    icon: <Search className="w-3 h-3" />,
    prompt: (name) => `Research ${name} and identify their IT needs`,
  },
  {
    id: 'intent',
    label: 'Intent',
    icon: <Target className="w-3 h-3" />,
    prompt: (name) => `Analyze buying intent for ${name}`,
  },
  {
    id: 'service_match',
    label: 'Services',
    icon: <Briefcase className="w-3 h-3" />,
    prompt: (name) => `What Cybaem Tech services match ${name}'s needs?`,
  },
  {
    id: 'pitch',
    label: 'Pitch',
    icon: <Sparkles className="w-3 h-3" />,
    prompt: (name) => `Generate a sales pitch for ${name}`,
  },
  {
    id: 'email',
    label: 'Email',
    icon: <Mail className="w-3 h-3" />,
    prompt: (name) => `Draft a cold email to ${name}`,
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    icon: <MessageSquare className="w-3 h-3" />,
    prompt: (name) => `Write a WhatsApp intro message for ${name}`,
  },
];

export const InlineAIButton: React.FC<InlineAIButtonProps> = ({
  entityType,
  entityId,
  entityName = 'this company',
  size = 'sm',
  variant = 'outline',
  className,
  defaultPrompt,
}) => {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState(defaultPrompt || '');
  const [activeTask, setActiveTask] = useState<AITask>('research');
  const [response, setResponse] = useState<unknown>(null);
  const [copied, setCopied] = useState(false);
  const { askAI, isLoading } = useAIRouter();

  const handleQuickAction = async (action: QuickAction) => {
    setActiveTask(action.id);
    const actionPrompt = action.prompt(entityName);
    setPrompt(actionPrompt);
    
    try {
      const result = await askAI.mutateAsync({
        task: action.id,
        prompt: actionPrompt,
        entityType,
        entityId,
      });
      setResponse(result.response);
    } catch {
      // Error handled by hook
    }
  };

  const handleCustomSubmit = async () => {
    if (!prompt.trim()) return;

    try {
      const result = await askAI.mutateAsync({
        task: activeTask,
        prompt,
        entityType,
        entityId,
      });
      setResponse(result.response);
    } catch {
      // Error handled by hook
    }
  };

  const handleCopy = () => {
    const text = typeof response === 'string' 
      ? response 
      : JSON.stringify(response, null, 2);
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Copied to clipboard');
  };

  const handleClose = () => {
    setOpen(false);
    setResponse(null);
    setPrompt('');
  };

  const renderResponse = () => {
    if (!response) return null;

    if (typeof response === 'string') {
      return (
        <pre className="whitespace-pre-wrap text-xs text-foreground">{response}</pre>
      );
    }

    const resp = response as Record<string, unknown>;

    if (resp.pitch) {
      return (
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">{resp.pitch as string}</p>
          {resp.recommended_service && (
            <Badge variant="outline" className="text-xs">
              {resp.recommended_service as string}
            </Badge>
          )}
        </div>
      );
    }

    if (resp.subject && resp.body) {
      return (
        <div className="space-y-2">
          <p className="text-xs font-medium text-foreground">Subject: {resp.subject as string}</p>
          <p className="text-xs text-muted-foreground whitespace-pre-wrap">{resp.body as string}</p>
        </div>
      );
    }

    if (resp.message) {
      return (
        <p className="text-sm text-foreground">{resp.message as string}</p>
      );
    }

    if (resp.intent_level) {
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs">Intent:</span>
            <Badge variant={
              resp.intent_level === 'high' ? 'destructive' :
              resp.intent_level === 'medium' ? 'default' : 'secondary'
            } className="text-xs">
              {(resp.intent_level as string).toUpperCase()}
            </Badge>
          </div>
          {resp.recommended_action && (
            <p className="text-xs text-muted-foreground">{resp.recommended_action as string}</p>
          )}
        </div>
      );
    }

    return (
      <pre className="text-xs overflow-auto bg-muted/50 p-2 rounded">
        {JSON.stringify(response, null, 2)}
      </pre>
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button 
          size={size} 
          variant={variant} 
          className={cn("gap-1", className)}
        >
          <Brain className="w-3 h-3" />
          {size !== 'icon' && 'Ask AI'}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="p-3 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">AI Assistant</span>
            </div>
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={handleClose}>
              <X className="w-3 h-3" />
            </Button>
          </div>
        </div>

        <div className="p-3 space-y-3">
          {/* Quick Actions */}
          <div className="flex flex-wrap gap-1">
            {QUICK_ACTIONS.map((action) => (
              <Button
                key={action.id}
                size="sm"
                variant={activeTask === action.id ? 'default' : 'outline'}
                className="gap-1 text-xs h-7"
                onClick={() => handleQuickAction(action)}
                disabled={isLoading}
              >
                {action.icon}
                {action.label}
              </Button>
            ))}
          </div>

          {/* Custom Prompt */}
          <div className="space-y-2">
            <Textarea
              placeholder="Or ask anything..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="min-h-[60px] text-xs"
            />
            <Button 
              size="sm" 
              onClick={handleCustomSubmit} 
              disabled={isLoading || !prompt.trim()}
              className="w-full"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                  Thinking...
                </>
              ) : (
                <>
                  <Sparkles className="w-3 h-3 mr-1" />
                  Ask
                </>
              )}
            </Button>
          </div>

          {/* Response */}
          {response && (
            <div className="border rounded-lg p-2 relative bg-muted/30">
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-1 right-1 h-5 w-5"
                onClick={handleCopy}
              >
                {copied ? <Check className="w-2 h-2" /> : <Copy className="w-2 h-2" />}
              </Button>
              <ScrollArea className="max-h-[200px] pr-6">
                {renderResponse()}
              </ScrollArea>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default InlineAIButton;
