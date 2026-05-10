import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2, Tag, Wrench, BookOpen, Brain } from 'lucide-react';
import { useItsmAiAssist, type ItsmAiMode } from '@/hooks/useItsmAiAssist';

interface AiAssistPanelProps {
  subject?: string;
  description?: string;
  context?: string;
  modes?: ItsmAiMode[];
  title?: string;
}

const MODE_META: Record<ItsmAiMode, { label: string; icon: any }> = {
  categorize: { label: 'Categorize', icon: Tag },
  resolve: { label: 'Suggest Resolution', icon: Wrench },
  kb_suggest: { label: 'Suggest KB', icon: BookOpen },
  rca: { label: 'Draft RCA', icon: Brain },
};

export const AiAssistPanel = ({
  subject,
  description,
  context,
  modes = ['categorize', 'resolve', 'kb_suggest'],
  title = 'AI Assist',
}: AiAssistPanelProps) => {
  const assist = useItsmAiAssist();
  const [activeMode, setActiveMode] = useState<ItsmAiMode | null>(null);

  const run = (mode: ItsmAiMode) => {
    setActiveMode(mode);
    assist.mutate({ mode, subject, description, context });
  };

  return (
    <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {modes.map((m) => {
            const Meta = MODE_META[m];
            const Icon = Meta.icon;
            return (
              <Button
                key={m}
                size="sm"
                variant={activeMode === m ? 'default' : 'outline'}
                onClick={() => run(m)}
                disabled={assist.isPending}
              >
                {assist.isPending && activeMode === m ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Icon className="h-3.5 w-3.5 mr-1.5" />
                )}
                {Meta.label}
              </Button>
            );
          })}
        </div>
        {assist.data && (
          <div className="rounded-md border bg-background/60 p-3 text-sm whitespace-pre-wrap max-h-80 overflow-auto">
            {assist.data.text}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AiAssistPanel;
