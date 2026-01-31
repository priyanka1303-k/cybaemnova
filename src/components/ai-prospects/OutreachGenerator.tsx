import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Mail,
  MessageSquare,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Send,
  Lightbulb,
} from 'lucide-react';
import { useAIProspectDetails } from '@/hooks/useAIProspectDetails';
import { AIProspect } from '@/hooks/useAIProspects';

interface OutreachGeneratorProps {
  prospect: AIProspect;
}

const OutreachGenerator: React.FC<OutreachGeneratorProps> = ({ prospect }) => {
  const { generateOutreach, isGeneratingOutreach } = useAIProspectDetails(prospect.id);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const hasOutreachContent = prospect.ai_personalized_opener || prospect.ai_email_template || prospect.ai_whatsapp_template;

  // Parse recommended services if available
  const recommendedServices = prospect.ai_recommended_services as Array<{
    name: string;
    match_score: number;
    pitch_angle: string;
  }> | null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <Send className="w-4 h-4 text-primary" />
            AI Outreach Generator
          </CardTitle>
          <Button 
            size="sm" 
            variant={hasOutreachContent ? 'outline' : 'default'}
            onClick={() => generateOutreach()}
            disabled={isGeneratingOutreach}
          >
            {isGeneratingOutreach ? (
              <>
                <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-3 h-3 mr-1" />
                {hasOutreachContent ? 'Regenerate' : 'Generate'}
              </>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Personalized Opener */}
        {prospect.ai_personalized_opener && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium flex items-center gap-1">
                <Lightbulb className="w-3 h-3 text-amber-500" />
                Opening Hook
              </span>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => handleCopy(prospect.ai_personalized_opener!, 'opener')}
              >
                {copiedField === 'opener' ? (
                  <Check className="w-3 h-3 text-green-500" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </Button>
            </div>
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-sm">
              {prospect.ai_personalized_opener}
            </div>
          </div>
        )}

        {/* Recommended Services */}
        {recommendedServices && recommendedServices.length > 0 && (
          <div>
            <span className="text-xs font-medium mb-2 block">Recommended Services to Pitch</span>
            <div className="space-y-2">
              {recommendedServices.slice(0, 3).map((service, i) => (
                <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-muted/50">
                  <Badge 
                    variant="outline" 
                    className={`shrink-0 ${
                      service.match_score >= 80 ? 'border-green-500 text-green-600' :
                      service.match_score >= 60 ? 'border-amber-500 text-amber-600' :
                      'border-slate-300 text-slate-600'
                    }`}
                  >
                    {service.match_score}%
                  </Badge>
                  <div>
                    <p className="text-sm font-medium">{service.name}</p>
                    <p className="text-xs text-muted-foreground">{service.pitch_angle}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <Separator />

        {/* Outreach Templates */}
        {hasOutreachContent ? (
          <Tabs defaultValue="email" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="email" className="text-xs">
                <Mail className="w-3 h-3 mr-1" />
                Email
              </TabsTrigger>
              <TabsTrigger value="whatsapp" className="text-xs">
                <MessageSquare className="w-3 h-3 mr-1" />
                WhatsApp
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="email" className="mt-2">
              {prospect.ai_email_template ? (
                <div className="space-y-2">
                  <div className="flex justify-end">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleCopy(prospect.ai_email_template!, 'email')}
                    >
                      {copiedField === 'email' ? (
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
                  <Textarea 
                    readOnly
                    value={prospect.ai_email_template}
                    className="min-h-[200px] text-sm"
                  />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No email template generated yet
                </p>
              )}
            </TabsContent>
            
            <TabsContent value="whatsapp" className="mt-2">
              {prospect.ai_whatsapp_template ? (
                <div className="space-y-2">
                  <div className="flex justify-end">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleCopy(prospect.ai_whatsapp_template!, 'whatsapp')}
                    >
                      {copiedField === 'whatsapp' ? (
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
                  <Textarea 
                    readOnly
                    value={prospect.ai_whatsapp_template}
                    className="min-h-[100px] text-sm"
                  />
                  {prospect.primary_contact_phone && (
                    <Button 
                      className="w-full" 
                      variant="outline"
                      asChild
                    >
                      <a 
                        href={`https://wa.me/${prospect.primary_contact_phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(prospect.ai_whatsapp_template)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Open in WhatsApp
                      </a>
                    </Button>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No WhatsApp template generated yet
                </p>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          <div className="text-center py-6 text-muted-foreground">
            <Send className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No outreach content generated</p>
            <p className="text-xs mb-3">Click "Generate" to create personalized templates</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default OutreachGenerator;
