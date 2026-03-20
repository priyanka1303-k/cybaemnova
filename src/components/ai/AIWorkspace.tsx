import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAIRouter, AITask, AI_TASK_LABELS } from '@/hooks/useAIRouter';
import { 
  Brain, 
  Search, 
  MessageSquare, 
  Mail, 
  Sparkles, 
  Loader2, 
  Copy, 
  Check,
  Target,
  Users,
  Briefcase,
  Zap
} from 'lucide-react';
import { toast } from 'sonner';

interface QuickAction {
  id: AITask;
  label: string;
  icon: React.ReactNode;
  placeholder: string;
  examples: string[];
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'research',
    label: 'Research',
    icon: <Search className="w-4 h-4" />,
    placeholder: 'Enter company name or URL to research...',
    examples: [
      'What does TechCorp India do?',
      'Analyze IT needs for a 50-employee fintech startup',
      'Research this company: example.com',
    ],
  },
  {
    id: 'intent',
    label: 'Detect Intent',
    icon: <Target className="w-4 h-4" />,
    placeholder: 'Describe the company signals...',
    examples: [
      'Company is hiring 3 DevOps engineers',
      'Startup just raised Series A funding',
      'Opening new office in Bangalore',
    ],
  },
  {
    id: 'service_match',
    label: 'Match Services',
    icon: <Briefcase className="w-4 h-4" />,
    placeholder: 'Describe the company needs...',
    examples: [
      'Manufacturing company with 100 employees needs IT support',
      'SaaS startup looking to scale cloud infrastructure',
      'Healthcare company worried about cybersecurity',
    ],
  },
  {
    id: 'decision_maker',
    label: 'Find Contacts',
    icon: <Users className="w-4 h-4" />,
    placeholder: 'Enter company details...',
    examples: [
      'Who should I contact at a 50-person software company?',
      'Decision makers for IT purchases at manufacturing firm',
      'Find CTO or IT Head for startup',
    ],
  },
  {
    id: 'pitch',
    label: 'Generate Pitch',
    icon: <Sparkles className="w-4 h-4" />,
    placeholder: 'Describe the prospect...',
    examples: [
      'Pitch managed IT services to growing ecommerce company',
      'Cloud migration pitch for legacy software company',
      'Cybersecurity pitch for fintech startup',
    ],
  },
  {
    id: 'email',
    label: 'Draft Email',
    icon: <Mail className="w-4 h-4" />,
    placeholder: 'Describe the context...',
    examples: [
      'Cold email to CTO of cloud-native startup',
      'Follow-up email after demo call',
      'Introduction email for IT staff augmentation',
    ],
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    icon: <MessageSquare className="w-4 h-4" />,
    placeholder: 'Describe the situation...',
    examples: [
      'First WhatsApp to IT manager',
      'Follow-up message after missed call',
      'Quick intro for managed services',
    ],
  },
];

interface AIWorkspaceProps {
  entityType?: 'prospect' | 'lead' | 'client' | 'deal' | 'delivery';
  entityId?: string;
  entityContext?: Record<string, unknown>;
  compact?: boolean;
}

export const AIWorkspace: React.FC<AIWorkspaceProps> = ({
  entityType,
  entityId,
  entityContext,
  compact = false,
}) => {
  const [activeTask, setActiveTask] = useState<AITask>('research');
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState<unknown>(null);
  const [copied, setCopied] = useState(false);
  const { askAI, isLoading } = useAIRouter();

  const handleSubmit = async () => {
    if (!prompt.trim()) {
      toast.error('Please enter a prompt');
      return;
    }

    try {
      const result = await askAI.mutateAsync({
        task: activeTask,
        prompt,
        entityType,
        entityId,
        context: entityContext,
      });
      setResponse(result.response);
    } catch (error) {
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

  const handleExampleClick = (example: string) => {
    setPrompt(example);
  };

  const activeAction = QUICK_ACTIONS.find(a => a.id === activeTask);

  const renderResponse = () => {
    if (!response) return null;

    if (typeof response === 'string') {
      return (
        <div className="prose prose-sm dark:prose-invert max-w-none">
          <pre className="whitespace-pre-wrap text-sm">{response}</pre>
        </div>
      );
    }

    const resp = response as Record<string, unknown>;

    // Render based on task type
    if (activeTask === 'email' && resp.subject && resp.body) {
      return (
        <div className="space-y-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Subject</p>
            <p className="font-medium">{resp.subject as string}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Body</p>
            <div className="bg-muted/50 p-3 rounded-lg text-sm whitespace-pre-wrap">
              {resp.body as string}
            </div>
          </div>
          {resp.recommended_followup_days && (
            <p className="text-xs text-muted-foreground">
              Recommended follow-up: {resp.recommended_followup_days as number} days
            </p>
          )}
        </div>
      );
    }

    if (activeTask === 'whatsapp' && resp.message) {
      return (
        <div className="space-y-4">
          <div className="bg-primary/10 border border-primary/20 p-3 rounded-lg">
            <p className="text-sm whitespace-pre-wrap">{resp.message as string}</p>
          </div>
          {resp.followup_message && (
            <div>
              <p className="text-xs text-muted-foreground mb-1">Follow-up message</p>
              <div className="bg-muted/50 p-3 rounded-lg text-sm">
                {resp.followup_message as string}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (activeTask === 'pitch' && resp.pitch) {
      return (
        <div className="space-y-4">
          <div className="bg-primary/10 p-4 rounded-lg">
            <p className="text-sm font-medium">{resp.pitch as string}</p>
          </div>
          {(resp.key_points as string[])?.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-2">Key Points</p>
              <ul className="space-y-1">
                {(resp.key_points as string[]).map((point, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <Zap className="w-3 h-3 text-primary mt-1 flex-shrink-0" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {resp.recommended_service && (
            <Badge variant="outline" className="mt-2">
              Recommended: {resp.recommended_service as string}
            </Badge>
          )}
        </div>
      );
    }

    if (activeTask === 'intent' && resp.intent_level) {
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Intent Level:</span>
            <Badge variant={
              resp.intent_level === 'high' ? 'destructive' :
              resp.intent_level === 'medium' ? 'default' : 'secondary'
            }>
              {(resp.intent_level as string).toUpperCase()}
            </Badge>
          </div>
          {(resp.signals as string[])?.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-2">Signals Detected</p>
              <div className="flex flex-wrap gap-1">
                {(resp.signals as string[]).map((signal, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    {signal}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          {(resp.it_needs as string[])?.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-2">IT Needs Identified</p>
              <ul className="space-y-1">
                {(resp.it_needs as string[]).map((need, i) => (
                  <li key={i} className="text-sm flex items-start gap-2">
                    <Target className="w-3 h-3 text-primary mt-1" />
                    {need}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {resp.recommended_action && (
            <div className="bg-muted/50 p-3 rounded-lg">
              <p className="text-xs text-muted-foreground mb-1">Recommended Action</p>
              <p className="text-sm font-medium">{resp.recommended_action as string}</p>
            </div>
          )}
        </div>
      );
    }

    if (activeTask === 'service_match' && resp.matches) {
      return (
        <div className="space-y-3">
          {(resp.matches as Array<{ service: string; relevance_score: number; pitch: string; signals_matched: string[] }>).map((match, i) => (
            <div key={i} className="border rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-sm">{match.service}</span>
                <Badge variant={match.relevance_score >= 80 ? 'default' : 'secondary'}>
                  {match.relevance_score}% match
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mb-2">{match.pitch}</p>
              <div className="flex flex-wrap gap-1">
                {match.signals_matched?.map((signal, j) => (
                  <Badge key={j} variant="outline" className="text-xs">
                    {signal}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (activeTask === 'decision_maker' && resp.decision_makers) {
      return (
        <div className="space-y-3">
          {(resp.decision_makers as Array<{ name?: string; role: string; department?: string; confidence: string }>).map((dm, i) => (
            <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <p className="font-medium text-sm">{dm.name || 'Unknown'}</p>
                <p className="text-xs text-muted-foreground">{dm.role}</p>
                {dm.department && (
                  <p className="text-xs text-muted-foreground">{dm.department}</p>
                )}
              </div>
              <Badge variant="outline">{dm.confidence}</Badge>
            </div>
          ))}
          {resp.approach_strategy && (
            <div className="bg-muted/50 p-3 rounded-lg mt-4">
              <p className="text-xs text-muted-foreground mb-1">Approach Strategy</p>
              <p className="text-sm">{resp.approach_strategy as string}</p>
            </div>
          )}
        </div>
      );
    }

    // Generic JSON response
    return (
      <pre className="text-xs bg-muted/50 p-3 rounded-lg overflow-auto max-h-96">
        {JSON.stringify(response, null, 2)}
      </pre>
    );
  };

  if (compact) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            <CardTitle className="text-base">AI Assistant</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-1">
            {QUICK_ACTIONS.slice(0, 4).map((action) => (
              <Button
                key={action.id}
                size="sm"
                variant={activeTask === action.id ? 'default' : 'outline'}
                onClick={() => setActiveTask(action.id)}
                className="gap-1 text-xs"
              >
                {action.icon}
                {action.label}
              </Button>
            ))}
          </div>
          <Textarea
            placeholder={activeAction?.placeholder}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="min-h-[80px] text-sm"
          />
          <Button onClick={handleSubmit} disabled={isLoading} className="w-full">
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Ask AI
              </>
            )}
          </Button>
          {response && (
            <div className="border rounded-lg p-3 relative">
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-2 right-2 h-6 w-6"
                onClick={handleCopy}
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              </Button>
              <ScrollArea className="max-h-[300px]">
                {renderResponse()}
              </ScrollArea>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="w-6 h-6 text-primary" />
          <div>
            <h2 className="text-xl font-semibold">AI Research Assistant</h2>
            <p className="text-sm text-muted-foreground">
              Research companies, detect intent, and generate outreach
            </p>
          </div>
        </div>
        <Badge variant="outline" className="gap-1">
          <Sparkles className="w-3 h-3" />
          Powered by AI
        </Badge>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left - Input */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Quick Actions</CardTitle>
              <CardDescription>Select a task and describe what you need</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Tabs value={activeTask} onValueChange={(v) => setActiveTask(v as AITask)}>
                <TabsList className="grid grid-cols-4 lg:grid-cols-7 h-auto gap-1">
                  {QUICK_ACTIONS.map((action) => (
                    <TabsTrigger 
                      key={action.id} 
                      value={action.id}
                      className="flex flex-col gap-1 py-2 text-xs"
                    >
                      {action.icon}
                      <span className="hidden sm:inline">{action.label}</span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <div className="space-y-2">
                <Textarea
                  placeholder={activeAction?.placeholder}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="min-h-[120px]"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.metaKey) {
                      handleSubmit();
                    }
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  Press ⌘+Enter to submit
                </p>
              </div>

              <Button 
                onClick={handleSubmit} 
                disabled={isLoading || !prompt.trim()} 
                className="w-full"
                size="lg"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    AI is thinking...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    {AI_TASK_LABELS[activeTask]}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Response */}
          {response && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Zap className="w-4 h-4 text-primary" />
                    AI Response
                  </CardTitle>
                  <Button size="sm" variant="ghost" onClick={handleCopy}>
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-[500px]">
                  {renderResponse()}
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right - Examples */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Try These Examples</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {activeAction?.examples.map((example, i) => (
                <Button
                  key={i}
                  variant="ghost"
                  className="w-full justify-start text-left text-sm h-auto py-2 px-3"
                  onClick={() => handleExampleClick(example)}
                >
                  <span className="line-clamp-2">{example}</span>
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Tips</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>• Be specific about company size and industry</p>
              <p>• Mention any known signals (hiring, funding, etc.)</p>
              <p>• AI considers Cybaem Nova's full service catalog</p>
              <p>• Results are context-aware when viewing entities</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AIWorkspace;
