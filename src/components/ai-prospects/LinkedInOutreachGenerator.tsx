import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Linkedin,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  MessageCircle,
  UserPlus,
  Calendar,
  Target,
  Edit3,
  AlertCircle,
} from 'lucide-react';
import { useLinkedInOutreach } from '@/hooks/useLinkedInOutreach';
import { AIProspect } from '@/hooks/useAIProspects';
import { Skeleton } from '@/components/ui/skeleton';

interface LinkedInOutreachGeneratorProps {
  prospect: AIProspect;
  decisionMakerId?: string;
  decisionMakerName?: string;
  decisionMakerTitle?: string;
}

const LinkedInOutreachGenerator: React.FC<LinkedInOutreachGeneratorProps> = ({ 
  prospect, 
  decisionMakerId,
  decisionMakerName,
  decisionMakerTitle,
}) => {
  const [tone, setTone] = useState<'formal' | 'friendly' | 'direct'>('friendly');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState<Record<string, string>>({});
  
  const { 
    sequence, 
    isLoading, 
    generateSequence, 
    isGenerating,
    markCopied,
  } = useLinkedInOutreach(prospect.id, decisionMakerId);

  const handleCopy = async (text: string, field: string) => {
    const content = editedContent[field] || text;
    await navigator.clipboard.writeText(content);
    setCopiedField(field);
    markCopied(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleEdit = (field: string, originalText: string) => {
    setEditingField(field);
    if (!editedContent[field]) {
      setEditedContent(prev => ({ ...prev, [field]: originalText }));
    }
  };

  const handleSaveEdit = () => {
    setEditingField(null);
  };

  const messages = [
    { 
      key: 'connection_request', 
      label: 'Connection Request', 
      icon: UserPlus,
      day: 'Day 1',
      content: sequence?.connection_request,
    },
    { 
      key: 'day2_followup', 
      label: 'Follow-up Message', 
      icon: MessageCircle,
      day: 'Day 2',
      content: sequence?.day2_followup,
    },
    { 
      key: 'day5_value_message', 
      label: 'Value Message', 
      icon: Calendar,
      day: 'Day 5',
      content: sequence?.day5_value_message,
    },
    { 
      key: 'soft_pitch_message', 
      label: 'Soft Pitch', 
      icon: Target,
      day: 'Day 7+',
      content: sequence?.soft_pitch_message,
    },
  ];

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-48" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <Linkedin className="w-4 h-4 text-[#0A66C2]" />
            LinkedIn Outreach Sequence
          </CardTitle>
          <div className="flex items-center gap-2">
            <Select value={tone} onValueChange={(v: 'formal' | 'friendly' | 'direct') => setTone(v)}>
              <SelectTrigger className="w-28 h-8 text-xs">
                <SelectValue placeholder="Tone" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="formal">Formal</SelectItem>
                <SelectItem value="friendly">Friendly</SelectItem>
                <SelectItem value="direct">Direct</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              size="sm" 
              variant={sequence ? 'outline' : 'default'}
              onClick={() => generateSequence({ 
                tone, 
                targetName: decisionMakerName,
                targetTitle: decisionMakerTitle,
              })}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-3 h-3 mr-1" />
                  {sequence ? 'Regenerate' : 'Generate'}
                </>
              )}
            </Button>
          </div>
        </div>
        {decisionMakerName && (
          <p className="text-xs text-muted-foreground mt-1">
            Target: {decisionMakerName} {decisionMakerTitle && `• ${decisionMakerTitle}`}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Personalization Points */}
        {sequence?.personalization_points && (sequence.personalization_points as string[]).length > 0 && (
          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1">
              🎯 Personalization Points
            </p>
            <ul className="text-xs text-blue-600 dark:text-blue-300 space-y-0.5">
              {(sequence.personalization_points as string[]).slice(0, 3).map((point, i) => (
                <li key={i}>• {point}</li>
              ))}
            </ul>
          </div>
        )}

        {sequence ? (
          <Tabs defaultValue="connection_request" className="w-full">
            <TabsList className="grid w-full grid-cols-4 h-auto">
              {messages.map(msg => (
                <TabsTrigger 
                  key={msg.key} 
                  value={msg.key} 
                  className="text-[10px] py-1.5 flex flex-col gap-0.5"
                >
                  <msg.icon className="w-3 h-3" />
                  <span>{msg.day}</span>
                </TabsTrigger>
              ))}
            </TabsList>
            
            {messages.map(msg => (
              <TabsContent key={msg.key} value={msg.key} className="mt-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-xs">
                      {msg.label}
                    </Badge>
                    <div className="flex gap-1">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleEdit(msg.key, msg.content || '')}
                      >
                        <Edit3 className="w-3 h-3" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleCopy(msg.content || '', msg.key)}
                        disabled={!msg.content}
                      >
                        {copiedField === msg.key ? (
                          <>
                            <Check className="w-3 h-3 mr-1 text-green-500" />
                            Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 mr-1" />
                            Copy
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                  
                  {editingField === msg.key ? (
                    <div className="space-y-2">
                      <Textarea 
                        value={editedContent[msg.key] || msg.content || ''}
                        onChange={(e) => setEditedContent(prev => ({ ...prev, [msg.key]: e.target.value }))}
                        className="min-h-[150px] text-sm"
                      />
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => setEditingField(null)}>
                          Cancel
                        </Button>
                        <Button size="sm" onClick={handleSaveEdit}>
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-muted/50 border text-sm whitespace-pre-wrap min-h-[150px]">
                      {editedContent[msg.key] || msg.content || 'No message generated'}
                    </div>
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Linkedin className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p className="text-sm mb-1">No outreach sequence generated</p>
            <p className="text-xs mb-4">Click "Generate" to create personalized LinkedIn messages</p>
          </div>
        )}

        <Separator />

        {/* Compliance Notice */}
        <div className="flex items-start gap-2 p-2 rounded bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-[10px] text-amber-700 dark:text-amber-300">
            <strong>Manual Action Required:</strong> These messages are suggestions only. 
            Copy and send manually via LinkedIn. No automated sending is performed.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default LinkedInOutreachGenerator;
