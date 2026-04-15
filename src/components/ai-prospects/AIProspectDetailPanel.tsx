import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Flame,
  Shield,
  Cloud,
  Loader2,
} from 'lucide-react';
import { AIProspect } from '@/hooks/useAIProspects';
import { format } from 'date-fns';
import DecisionMakersCard from './DecisionMakersCard';
import ITSignalsCard from './ITSignalsCard';
import OutreachGenerator from './OutreachGenerator';
import ServiceRecommendationCard from './ServiceRecommendationCard';
import UnifiedIntentScoreCard from './UnifiedIntentScoreCard';
import LinkedInOutreachGenerator from './LinkedInOutreachGenerator';
import { useAIProspectDetails } from '@/hooks/useAIProspectDetails';
import EmailComposer from '@/components/email/EmailComposer';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';

interface AIProspectDetailPanelProps {
  prospect: AIProspect;
  onClose: () => void;
  onEnrich: () => void;
  onConvertToLead: (prospectId: string) => void;
  isEnriching: boolean;
  isConverting?: boolean;
}

const AIProspectDetailPanel: React.FC<AIProspectDetailPanelProps> = ({
  prospect,
  onClose,
  onEnrich,
  onConvertToLead,
  isEnriching,
  isConverting = false,
}) => {
  const { analyzeITNeeds, isAnalyzing } = useAIProspectDetails(prospect.id);
  const { companyInfo } = useOrganizationSettings();
  const companyEmail = companyInfo?.email || '';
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
      <CardHeader className="pb-2 shrink-0 px-3 pt-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base flex items-center gap-1.5 truncate">
              <Building2 className="w-4 h-4 text-primary shrink-0" />
              <span className="truncate">{prospect.company_name}</span>
            </CardTitle>
            {prospect.industry && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate">{prospect.industry}</p>
            )}
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={onClose}>
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      </CardHeader>

      <ScrollArea className="flex-1">
        <CardContent className="space-y-3 px-3">
          {/* Score & Classification */}
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium">Lead Score</span>
                <span className={`text-lg font-bold ${getScoreColor(prospect.lead_score || 0)}`}>
                  {prospect.lead_score || 0}
                </span>
              </div>
              <Progress value={prospect.lead_score || 0} className="h-1.5" />
            </div>
            <Badge className={`text-[10px] px-2 py-0.5 ${getClassificationStyle(prospect.lead_classification || 'cold')}`}>
              {(prospect.lead_classification || 'cold').toUpperCase()}
            </Badge>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className={getIntentStyle(prospect.intent_level || 'low')}>
              <Target className="w-3 h-3 mr-1" />
              {prospect.intent_level || 'low'} intent
            </Badge>
            {(prospect as any).call_immediately && (
              <Badge className="bg-red-500 text-white">
                <Flame className="w-3 h-3 mr-1" />
                Call Now!
              </Badge>
            )}
            {(prospect as any).detected_cloud_platform && (
              <Badge variant="secondary">
                <Cloud className="w-3 h-3 mr-1" />
                {(prospect as any).detected_cloud_platform}
              </Badge>
            )}
            {(prospect as any).has_security_concern && (
              <Badge variant="outline" className="border-red-300 text-red-600">
                <Shield className="w-3 h-3 mr-1" />
                Security Need
              </Badge>
            )}
          </div>

          <Separator />

          {/* Company Info */}
          <div className="space-y-2">
            {prospect.website ? (
              <a 
                href={prospect.website} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Globe className="w-4 h-4" />
                {prospect.website}
              </a>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Globe className="w-4 h-4" />
                <span className="italic">Not Available</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="w-4 h-4" />
              {(prospect.city || prospect.country) 
                ? [prospect.city, prospect.country].filter(Boolean).join(', ')
                : <span className="italic">Not Available</span>}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="w-4 h-4" />
              {prospect.employee_size_label 
                ? `${prospect.employee_size_label} employees`
                : <span className="italic">Not Available</span>}
            </div>
            {prospect.revenue_range_label && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <TrendingUp className="w-4 h-4" />
                Revenue: {prospect.revenue_range_label}
              </div>
            )}
            {(prospect as any).company_type && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Building2 className="w-4 h-4" />
                Type: {(prospect as any).company_type}
              </div>
            )}
            {prospect.tech_stack && prospect.tech_stack.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {prospect.tech_stack.map((tech, i) => (
                  <Badge key={i} variant="secondary" className="text-[10px]">{tech}</Badge>
                ))}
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
                    <EmailComposer
                      defaultTo={prospect.primary_contact_email}
                      defaultCc={companyEmail}
                      prospectId={prospect.id}
                      contactName={prospect.primary_contact_name || prospect.company_name}
                      emailType="prospect_outreach"
                      trigger={
                        <Button variant="outline" size="sm">
                          <Mail className="w-3 h-3 mr-1" />
                          Email
                        </Button>
                      }
                    />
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
            <div className="flex items-center justify-between mb-2 flex-wrap gap-1">
              <h4 className="text-sm font-medium flex items-center gap-1.5">
                <Brain className="w-3.5 h-3.5 text-primary" />
                AI Insights
              </h4>
              <div className="flex gap-1.5">
                <Button 
                  size="sm" 
                  variant="outline"
                  className="h-7 text-xs px-2"
                  onClick={() => analyzeITNeeds()}
                  disabled={isAnalyzing}
                >
                  <Target className="w-3 h-3 mr-1" />
                  {isAnalyzing ? 'Analyzing...' : 'IT Analysis'}
                </Button>
                <Button 
                  size="sm" 
                  className="h-7 text-xs px-2"
                  onClick={onEnrich}
                  disabled={isEnriching}
                >
                  <Sparkles className="w-3 h-3 mr-1" />
                  {isEnriching ? 'Enriching...' : 'Enrich'}
                </Button>
              </div>
            </div>

            <Tabs defaultValue="intent" className="w-full">
              <TabsList className="flex w-full overflow-x-auto text-[10px] h-8 p-0.5 gap-0">
                <TabsTrigger value="intent" className="flex-1 min-w-0 px-1.5 py-1 text-[10px]">Intent</TabsTrigger>
                <TabsTrigger value="services" className="flex-1 min-w-0 px-1.5 py-1 text-[10px]">Services</TabsTrigger>
                <TabsTrigger value="insights" className="flex-1 min-w-0 px-1.5 py-1 text-[10px]">Insights</TabsTrigger>
                <TabsTrigger value="signals" className="flex-1 min-w-0 px-1.5 py-1 text-[10px]">Signals</TabsTrigger>
                <TabsTrigger value="contacts" className="flex-1 min-w-0 px-1.5 py-1 text-[10px]">Contacts</TabsTrigger>
                <TabsTrigger value="outreach" className="flex-1 min-w-0 px-1.5 py-1 text-[10px]">Outreach</TabsTrigger>
              </TabsList>
              
              <TabsContent value="intent" className="mt-2">
                <UnifiedIntentScoreCard prospectId={prospect.id} />
              </TabsContent>
              
              <TabsContent value="services" className="mt-2">
                <ServiceRecommendationCard 
                  signals={[]}
                  companyName={prospect.company_name}
                  aiRecommendedServices={prospect.ai_recommended_services as Array<{ name: string; match_score: number; pitch_angle: string }> | undefined}
                />
              </TabsContent>
              
              <TabsContent value="insights" className="mt-2 space-y-3">
                {/* Enrichment status-based UI */}
                {(prospect as any).enrichment_status === 'in_progress' ? (
                  <div className="rounded-lg border-2 border-dashed border-primary/30 p-6 text-center">
                    <Loader2 className="w-8 h-8 mx-auto mb-2 text-primary animate-spin" />
                    <p className="text-sm font-medium text-primary">Enrichment in progress...</p>
                    <p className="text-xs text-muted-foreground mt-1">AI is analyzing this prospect. Results will appear shortly.</p>
                  </div>
                ) : (prospect as any).enrichment_status === 'failed' ? (
                  <div className="rounded-lg border-2 border-dashed border-destructive/30 p-6 text-center">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 text-destructive opacity-60" />
                    <p className="text-sm font-medium text-destructive">Enrichment failed</p>
                    <p className="text-xs text-muted-foreground mt-1 mb-3">An error occurred during AI analysis.</p>
                    <Button size="sm" variant="outline" onClick={onEnrich} disabled={isEnriching}>
                      <Sparkles className="w-3 h-3 mr-1" />
                      Retry Enrichment
                    </Button>
                  </div>
                ) : prospect.ai_research_summary ? (
                  <>
                    <div className="rounded-lg bg-muted/50 p-3">
                      <h5 className="text-sm font-medium mb-2 flex items-center gap-1">
                        <Lightbulb className="w-3 h-3" />
                        Research Summary
                      </h5>
                      <p className="text-sm text-muted-foreground">{prospect.ai_research_summary}</p>
                    </div>

                    {(prospect as any).ai_it_needs_summary && (
                      <div className="rounded-lg bg-primary/5 border border-primary/20 p-3">
                        <h5 className="text-sm font-medium mb-2 flex items-center gap-1 text-primary">
                          <Target className="w-3 h-3" />
                          IT Needs Summary
                        </h5>
                        <p className="text-sm">{(prospect as any).ai_it_needs_summary}</p>
                      </div>
                    )}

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
                  </>
                ) : (
                  <div className="rounded-lg border-2 border-dashed p-6 text-center">
                    <Brain className="w-8 h-8 mx-auto mb-2 text-muted-foreground opacity-50" />
                    <p className="text-sm text-muted-foreground mb-3">
                      No AI insights yet. Click "Enrich" or "IT Analysis" to generate.
                    </p>
                    <Button size="sm" onClick={onEnrich} disabled={isEnriching}>
                      <Sparkles className="w-3 h-3 mr-1" />
                      {isEnriching ? 'Enriching...' : 'Generate AI Profile'}
                    </Button>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="signals" className="mt-2">
                <ITSignalsCard prospectId={prospect.id} />
              </TabsContent>
              
              <TabsContent value="contacts" className="mt-2">
                <DecisionMakersCard prospectId={prospect.id} />
              </TabsContent>
              
              <TabsContent value="outreach" className="mt-2 space-y-4">
                <OutreachGenerator prospect={prospect} />
                <LinkedInOutreachGenerator prospect={prospect} />
              </TabsContent>
            </Tabs>

            {prospect.last_enriched_at ? (
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-3">
                <Clock className="w-3 h-3" />
                Last enriched: {format(new Date(prospect.last_enriched_at), 'MMM d, yyyy h:mm a')}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-3">
                <Clock className="w-3 h-3" />
                <span className="italic">Not yet enriched</span>
              </p>
            )}
          </div>

          <Separator />

          {/* Actions */}
          <div className="flex gap-2">
            <Button 
              className="flex-1" 
              variant="default"
              onClick={() => onConvertToLead(prospect.id)}
              disabled={isConverting || prospect.status === 'converted'}
            >
              <ArrowUpRight className="w-4 h-4 mr-2" />
              {isConverting ? 'Converting...' : prospect.status === 'converted' ? 'Already Converted' : 'Convert to Lead'}
            </Button>
          </div>
        </CardContent>
      </ScrollArea>
    </Card>
  );
};

export default AIProspectDetailPanel;
