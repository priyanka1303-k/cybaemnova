import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft, Building2, Globe, MapPin, Users, Mail, Phone, Linkedin,
  ExternalLink, Calendar, TrendingUp, Zap, Brain, Shield, Server, Cloud,
} from 'lucide-react';
import { format } from 'date-fns';
import { useIntelligenceProspects, useProspectSignals } from '@/hooks/useIntelligenceProspects';
import { EntityComments } from '@/components/shared/EntityComments';
import { IntentBadge, AccountHeatMeter } from '@/components/intelligence/IntentComponents';
import { ProspectTierBadge } from '@/components/intelligence/ProspectTierBadge';
import { EnrichmentStatusPanel } from '@/components/intelligence/EnrichmentStatusPanel';

const ProspectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { prospects, isLoading } = useIntelligenceProspects({});
  const prospect = prospects.find(p => p.id === id);
  const { signals, isLoading: signalsLoading } = useProspectSignals(id || '');

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </MainLayout>
    );
  }

  if (!prospect) {
    return (
      <MainLayout>
        <div className="text-center py-20">
          <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-lg font-semibold mb-2">Prospect Not Found</h2>
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Prospects
          </Button>
        </div>
      </MainLayout>
    );
  }

  const InfoRow = ({ label, value, icon: Icon }: { label: string; value: string | number | null | undefined; icon?: React.ElementType }) => {
    if (!value) return null;
    return (
      <div className="flex items-start gap-3 py-2">
        {Icon && <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />}
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-sm font-medium">{value}</p>
        </div>
      </div>
    );
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
                <Building2 className="w-6 h-6 text-primary" />
                {prospect.company_name}
              </h1>
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <IntentBadge level={prospect.intent_level} score={prospect.intent_score} />
                <ProspectTierBadge score={prospect.intent_score} />
                {prospect.domain && (
                  <a href={`https://${prospect.domain}`} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Globe className="w-3 h-3" /> {prospect.domain}
                  </a>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {prospect.website && (
              <Button variant="outline" size="sm" asChild>
                <a href={prospect.website} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="w-4 h-4 mr-2" /> Visit Website
                </a>
              </Button>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Intent Score</p>
              <p className="text-2xl font-bold">{prospect.intent_score}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Buying Probability</p>
              <p className="text-2xl font-bold">{prospect.buying_probability}%</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Account Heat</p>
              <AccountHeatMeter heat={prospect.account_heat} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">Signals</p>
              <p className="text-2xl font-bold">{prospect.intent_signals?.length || 0}</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabbed Content */}
        <Tabs defaultValue="profile" className="space-y-4">
          <TabsList className="grid grid-cols-6 w-full max-w-3xl">
            <TabsTrigger value="profile">Company</TabsTrigger>
            <TabsTrigger value="tech">Tech Stack</TabsTrigger>
            <TabsTrigger value="signals">Signals</TabsTrigger>
            <TabsTrigger value="ai">AI Insights</TabsTrigger>
            <TabsTrigger value="comments">Comments</TabsTrigger>
            <TabsTrigger value="enrichment">Enrichment</TabsTrigger>
          </TabsList>

          {/* Company Profile */}
          <TabsContent value="profile">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle className="text-sm">Company Details</CardTitle></CardHeader>
                <CardContent className="space-y-0 divide-y">
                  <InfoRow label="Industry" value={prospect.industry} icon={Building2} />
                  <InfoRow label="Sub-Industry" value={prospect.sub_industry} />
                  <InfoRow label="Company Type" value={prospect.company_type} />
                  <InfoRow label="Employees" value={prospect.employee_range} icon={Users} />
                  <InfoRow label="Revenue" value={prospect.revenue_range} icon={TrendingUp} />
                  <InfoRow label="Founded" value={prospect.founding_year} icon={Calendar} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-sm">Location & Contact</CardTitle></CardHeader>
                <CardContent className="space-y-0 divide-y">
                  <InfoRow label="Location" value={[prospect.city, prospect.state, prospect.country].filter(Boolean).join(', ')} icon={MapPin} />
                  <InfoRow label="Address" value={prospect.address} />
                  {prospect.primary_contact_name && (
                    <div className="py-3 space-y-2">
                      <p className="text-xs text-muted-foreground">Primary Contact</p>
                      <div className="p-3 rounded-lg bg-muted/50 space-y-1">
                        <p className="font-medium text-sm">{prospect.primary_contact_name}</p>
                        {prospect.primary_contact_title && (
                          <p className="text-xs text-muted-foreground">{prospect.primary_contact_title}</p>
                        )}
                        <div className="flex gap-2 mt-2 flex-wrap">
                          {prospect.primary_contact_email && (
                            <Button size="sm" variant="outline" asChild className="h-6 text-xs">
                              <a href={`mailto:${prospect.primary_contact_email}`}><Mail className="w-3 h-3 mr-1" /> Email</a>
                            </Button>
                          )}
                          {prospect.primary_contact_phone && (
                            <Button size="sm" variant="outline" asChild className="h-6 text-xs">
                              <a href={`tel:${prospect.primary_contact_phone}`}><Phone className="w-3 h-3 mr-1" /> Call</a>
                            </Button>
                          )}
                          {prospect.primary_contact_linkedin && (
                            <Button size="sm" variant="outline" asChild className="h-6 text-xs">
                              <a href={prospect.primary_contact_linkedin} target="_blank" rel="noopener noreferrer">
                                <Linkedin className="w-3 h-3 mr-1" /> LinkedIn
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tech Stack */}
          <TabsContent value="tech">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Server className="w-4 h-4" /> Technology Stack</CardTitle></CardHeader>
                <CardContent>
                  {prospect.tech_stack?.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {prospect.tech_stack.map((tech, i) => (
                        <Badge key={i} variant="secondary" className="text-xs px-2 py-1">{tech}</Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">Not Available</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Cloud className="w-4 h-4" /> Infrastructure</CardTitle></CardHeader>
                <CardContent className="space-y-0 divide-y">
                  <InfoRow label="CMS" value={prospect.detected_cms} />
                  <InfoRow label="Cloud Provider" value={prospect.detected_cloud} icon={Cloud} />
                  {!prospect.detected_cms && !prospect.detected_cloud && (
                    <p className="text-sm text-muted-foreground italic py-2">Not Available</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Buying Signals */}
          <TabsContent value="signals">
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Zap className="w-4 h-4" /> Buying Signals & Intent</CardTitle></CardHeader>
              <CardContent>
                {prospect.intent_signals?.length > 0 ? (
                  <div className="space-y-3">
                    {prospect.intent_signals.map((signal, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-muted/30 transition-colors">
                        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 text-primary font-bold text-sm shrink-0">
                          +{signal.score_impact}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-sm">{signal.title}</p>
                            <Badge variant="outline" className="text-[10px] px-1 py-0">{signal.type}</Badge>
                          </div>
                          {signal.description && (
                            <p className="text-xs text-muted-foreground mt-0.5">{signal.description}</p>
                          )}
                          {signal.detected_at && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Detected {format(new Date(signal.detected_at), 'MMM d, yyyy')}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground italic">No buying signals detected yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI Insights */}
          <TabsContent value="ai">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Brain className="w-4 h-4" /> AI Intelligence Summary</CardTitle></CardHeader>
                <CardContent>
                  {prospect.ai_summary ? (
                    <p className="text-sm leading-relaxed">{prospect.ai_summary}</p>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">Not Available</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-sm">Recommended Service</CardTitle></CardHeader>
                <CardContent>
                  {prospect.ai_recommended_service ? (
                    <div className="p-3 rounded-lg border border-primary/20 bg-primary/5">
                      <p className="text-sm font-medium">{prospect.ai_recommended_service}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">Not Available</p>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader><CardTitle className="text-sm">AI Talking Points</CardTitle></CardHeader>
                <CardContent>
                  {prospect.ai_talking_points?.length > 0 ? (
                    <ul className="space-y-2">
                      {prospect.ai_talking_points.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-primary font-bold mt-0.5">•</span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">Not Available</p>
                  )}
                </CardContent>
              </Card>

              {prospect.ai_cold_email && (
                <Card>
                  <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Mail className="w-4 h-4" /> AI Cold Email Draft</CardTitle></CardHeader>
                  <CardContent>
                    <pre className="text-xs whitespace-pre-wrap bg-muted/50 p-3 rounded-lg">{prospect.ai_cold_email}</pre>
                  </CardContent>
                </Card>
              )}

              {prospect.ai_linkedin_opener && (
                <Card>
                  <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Linkedin className="w-4 h-4" /> LinkedIn Opener</CardTitle></CardHeader>
                  <CardContent>
                    <pre className="text-xs whitespace-pre-wrap bg-muted/50 p-3 rounded-lg">{prospect.ai_linkedin_opener}</pre>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Comments */}
          <TabsContent value="comments">
            <EntityComments entityType="prospect" entityId={prospect.id} relatedEntityId={prospect.converted_lead_id} />
          </TabsContent>

          {/* Enrichment */}
          <TabsContent value="enrichment">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <EnrichmentStatusPanel
                status={prospect.enrichment_status}
                lastEnrichedAt={prospect.updated_at}
              />
              <Card>
                <CardHeader><CardTitle className="text-sm">Metadata</CardTitle></CardHeader>
                <CardContent className="space-y-0 divide-y text-sm">
                  <InfoRow label="Source" value={prospect.source} />
                  <InfoRow label="Outreach Status" value={prospect.outreach_status} />
                  <InfoRow label="Created" value={format(new Date(prospect.created_at), 'MMM d, yyyy HH:mm')} icon={Calendar} />
                  <InfoRow label="Last Updated" value={format(new Date(prospect.updated_at), 'MMM d, yyyy HH:mm')} />
                  {prospect.converted_lead_id && (
                    <InfoRow label="Converted to Prospect" value={prospect.converted_at ? format(new Date(prospect.converted_at), 'MMM d, yyyy') : 'Yes'} />
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default ProspectDetail;
