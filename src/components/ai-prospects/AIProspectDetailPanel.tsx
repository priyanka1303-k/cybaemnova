import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { 
  X, 
  Building2, 
  Globe, 
  MapPin, 
  Users, 
  Mail, 
  Phone, 
  Linkedin,
  Sparkles,
  Brain,
  Target,
  TrendingUp,
  Lightbulb,
  MessageSquare,
  ArrowUpRight,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { AIProspect } from '@/hooks/useAIProspects';
import { format } from 'date-fns';

interface AIProspectDetailPanelProps {
  prospect: AIProspect;
  onClose: () => void;
  onEnrich: () => void;
  isEnriching: boolean;
}

const AIProspectDetailPanel: React.FC<AIProspectDetailPanelProps> = ({
  prospect,
  onClose,
  onEnrich,
  isEnriching,
}) => {
  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-green-600';
    if (score >= 40) return 'text-amber-600';
    return 'text-slate-600';
  };

  const getClassificationStyle = (classification: string) => {
    const styles: Record<string, string> = {
      hot: 'bg-gradient-to-r from-orange-500 to-red-500 text-white',
      warm: 'bg-gradient-to-r from-amber-400 to-orange-400 text-white',
      cold: 'bg-slate-200 text-slate-700',
    };
    return styles[classification] || styles.cold;
  };

  const getIntentStyle = (level: string) => {
    const styles: Record<string, string> = {
      high: 'border-red-300 bg-red-50 text-red-700',
      medium: 'border-amber-300 bg-amber-50 text-amber-700',
      low: 'border-slate-300 bg-slate-50 text-slate-600',
    };
    return styles[level] || styles.low;
  };

  const aiChallenges = prospect.ai_business_challenges as string[] | null;
  const aiGrowthAreas = prospect.ai_growth_focus_areas as string[] | null;
  const aiServiceNeeds = prospect.ai_likely_service_needs as string[] | null;
  const aiTalkingPoints = prospect.ai_sales_talking_points as string[] | null;

  return (
    <Card className="h-[600px] flex flex-col">
      <CardHeader className="pb-2 shrink-0">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              {prospect.company_name}
            </CardTitle>
            {prospect.industry && (
              <p className="text-sm text-muted-foreground mt-1">{prospect.industry}</p>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>

      <ScrollArea className="flex-1">
        <CardContent className="space-y-4">
          {/* Score & Classification */}
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">Lead Score</span>
                <span className={`text-2xl font-bold ${getScoreColor(prospect.lead_score)}`}>
                  {prospect.lead_score}
                </span>
              </div>
              <Progress value={prospect.lead_score} className="h-2" />
            </div>
            <Badge className={getClassificationStyle(prospect.lead_classification)}>
              {prospect.lead_classification.toUpperCase()}
            </Badge>
          </div>

          <div className="flex gap-2">
            <Badge variant="outline" className={getIntentStyle(prospect.intent_level)}>
              <Target className="w-3 h-3 mr-1" />
              {prospect.intent_level} intent
            </Badge>
            <Badge variant="secondary">
              {prospect.conversion_probability}% conversion
            </Badge>
          </div>

          <Separator />

          {/* Company Info */}
          <div className="space-y-2">
            {prospect.website && (
              <a 
                href={prospect.website} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Globe className="w-4 h-4" />
                {prospect.website}
              </a>
            )}
            {(prospect.city || prospect.country) && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4" />
                {[prospect.city, prospect.country].filter(Boolean).join(', ')}
              </div>
            )}
            {prospect.employee_size_label && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                {prospect.employee_size_label} employees
              </div>
            )}
          </div>

          <Separator />

          {/* Primary Contact */}
          <div>
            <h4 className="font-medium mb-2">Primary Contact</h4>
            {prospect.primary_contact_name ? (
              <div className="space-y-1">
                <p className="font-medium">{prospect.primary_contact_name}</p>
                {prospect.primary_contact_title && (
                  <p className="text-sm text-muted-foreground">{prospect.primary_contact_title}</p>
                )}
                <div className="flex flex-wrap gap-2 mt-2">
                  {prospect.primary_contact_email && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={`mailto:${prospect.primary_contact_email}`}>
                        <Mail className="w-3 h-3 mr-1" />
                        Email
                      </a>
                    </Button>
                  )}
                  {prospect.primary_contact_phone && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={`tel:${prospect.primary_contact_phone}`}>
                        <Phone className="w-3 h-3 mr-1" />
                        Call
                      </a>
                    </Button>
                  )}
                  {prospect.primary_contact_linkedin && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={prospect.primary_contact_linkedin} target="_blank" rel="noopener noreferrer">
                        <Linkedin className="w-3 h-3 mr-1" />
                        LinkedIn
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No contact information available</p>
            )}
          </div>

          <Separator />

          {/* AI Insights Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium flex items-center gap-2">
                <Brain className="w-4 h-4 text-primary" />
                AI Insights
              </h4>
              <Button 
                size="sm" 
                onClick={onEnrich}
                disabled={isEnriching}
              >
                <Sparkles className="w-3 h-3 mr-1" />
                {isEnriching ? 'Enriching...' : prospect.ai_research_summary ? 'Re-enrich' : 'Enrich'}
              </Button>
            </div>

            {prospect.ai_research_summary ? (
              <div className="space-y-4">
                {/* Research Summary */}
                <div className="rounded-lg bg-muted/50 p-3">
                  <h5 className="text-sm font-medium mb-2 flex items-center gap-1">
                    <Lightbulb className="w-3 h-3" />
                    Research Summary
                  </h5>
                  <p className="text-sm text-muted-foreground">{prospect.ai_research_summary}</p>
                </div>

                {/* Business Challenges */}
                {aiChallenges && aiChallenges.length > 0 && (
                  <div>
                    <h5 className="text-sm font-medium mb-2 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 text-amber-500" />
                      Business Challenges
                    </h5>
                    <ul className="space-y-1">
                      {aiChallenges.map((challenge, i) => (
                        <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                          <span className="text-amber-500">•</span>
                          {challenge}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Growth Focus Areas */}
                {aiGrowthAreas && aiGrowthAreas.length > 0 && (
                  <div>
                    <h5 className="text-sm font-medium mb-2 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-green-500" />
                      Growth Focus Areas
                    </h5>
                    <div className="flex flex-wrap gap-1">
                      {aiGrowthAreas.map((area, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {area}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Service Needs */}
                {aiServiceNeeds && aiServiceNeeds.length > 0 && (
                  <div>
                    <h5 className="text-sm font-medium mb-2 flex items-center gap-1">
                      <Target className="w-3 h-3 text-blue-500" />
                      Likely Service Needs
                    </h5>
                    <div className="flex flex-wrap gap-1">
                      {aiServiceNeeds.map((need, i) => (
                        <Badge key={i} variant="outline" className="text-xs">
                          {need}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sales Talking Points */}
                {aiTalkingPoints && aiTalkingPoints.length > 0 && (
                  <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                    <h5 className="text-sm font-medium mb-2 flex items-center gap-1">
                      <MessageSquare className="w-3 h-3 text-primary" />
                      Sales Talking Points
                    </h5>
                    <ul className="space-y-2">
                      {aiTalkingPoints.map((point, i) => (
                        <li key={i} className="text-sm flex items-start gap-2">
                          <span className="text-primary font-bold">{i + 1}.</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Last Enriched */}
                {prospect.last_enriched_at && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Last enriched: {format(new Date(prospect.last_enriched_at), 'MMM d, yyyy h:mm a')}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-lg border-2 border-dashed p-6 text-center">
                <Brain className="w-8 h-8 mx-auto mb-2 text-muted-foreground opacity-50" />
                <p className="text-sm text-muted-foreground mb-3">
                  No AI insights yet. Click "Enrich" to generate insights using AI.
                </p>
                <Button onClick={onEnrich} disabled={isEnriching}>
                  <Sparkles className="w-4 h-4 mr-2" />
                  {isEnriching ? 'Generating...' : 'Generate AI Insights'}
                </Button>
              </div>
            )}
          </div>

          <Separator />

          {/* Actions */}
          <div className="flex gap-2">
            <Button className="flex-1" variant="default">
              <ArrowUpRight className="w-4 h-4 mr-2" />
              Convert to Lead
            </Button>
          </div>
        </CardContent>
      </ScrollArea>
    </Card>
  );
};

export default AIProspectDetailPanel;
