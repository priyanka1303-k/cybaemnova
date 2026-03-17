import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Mail, MessageSquare, Clock, ArrowRight, Users, Zap } from 'lucide-react';

const NURTURE_STAGES = [
  {
    stage: 'Awareness',
    description: 'New leads who just entered the funnel',
    actions: ['Welcome email', 'Blog content', 'Social media engagement'],
    statusRange: 'New',
    color: 'bg-blue-500/10 text-blue-600',
  },
  {
    stage: 'Engagement',
    description: 'Leads showing interest through interactions',
    actions: ['Case studies', 'Webinar invites', 'Product newsletters'],
    statusRange: 'Engaged',
    color: 'bg-amber-500/10 text-amber-600',
  },
  {
    stage: 'Consideration',
    description: 'MQL leads evaluating solutions',
    actions: ['Product demos', 'ROI calculators', 'Comparison guides'],
    statusRange: 'MQL',
    color: 'bg-orange-500/10 text-orange-600',
  },
  {
    stage: 'Decision',
    description: 'SQL leads ready for sales handoff',
    actions: ['Personalized proposals', 'Free trial offers', 'Sales call scheduling'],
    statusRange: 'SQL',
    color: 'bg-green-500/10 text-green-600',
  },
];

const MarketingLeadNurturing: React.FC = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="w-4 h-4 text-primary" /> Lead Nurturing Pipeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {NURTURE_STAGES.map((stage, i) => (
              <div key={stage.stage} className="relative">
                <Card className="h-full">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <Badge className={stage.color}>{stage.stage}</Badge>
                      <Badge variant="outline" className="text-xs">{stage.statusRange}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{stage.description}</p>
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium">Nurture Actions:</p>
                      {stage.actions.map(action => (
                        <div key={action} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Zap className="w-3 h-3 text-primary" />
                          {action}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
                {i < NURTURE_STAGES.length - 1 && (
                  <ArrowRight className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground z-10" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Mail className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">Email Sequences</p>
              <p className="text-xs text-muted-foreground">Automated drip campaigns for each stage</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <MessageSquare className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">Content Delivery</p>
              <p className="text-xs text-muted-foreground">Stage-appropriate content recommendations</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Clock className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">Timing Optimization</p>
              <p className="text-xs text-muted-foreground">AI-optimized send times & intervals</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MarketingLeadNurturing;
