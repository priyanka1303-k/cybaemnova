import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { 
  Flame, 
  Phone, 
  Mail, 
  MessageSquare, 
  Clock, 
  ArrowRight,
  Building2,
  User,
  Zap,
  Target,
  ChevronRight,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { useDailyHotLeads, HotLeadWithRecommendations } from '@/hooks/useDailyHotLeads';
import HotLeadActionDialog from './HotLeadActionDialog';

interface DailyHotLeadsQueueProps {
  onSelectProspect?: (prospect: HotLeadWithRecommendations) => void;
}

const DailyHotLeadsQueue: React.FC<DailyHotLeadsQueueProps> = ({ onSelectProspect }) => {
  const { hotLeads, isLoading, dailyStats } = useDailyHotLeads();
  const [selectedLead, setSelectedLead] = useState<HotLeadWithRecommendations | null>(null);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);

  const handleAction = (lead: HotLeadWithRecommendations) => {
    setSelectedLead(lead);
    setActionDialogOpen(true);
  };

  const progressPercentage = dailyStats?.totalHotLeads 
    ? ((dailyStats.actioned / dailyStats.totalHotLeads) * 100) 
    : 0;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-muted rounded w-1/3" />
            <div className="h-20 bg-muted rounded" />
            <div className="h-20 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-orange-200 bg-gradient-to-br from-orange-50/50 to-red-50/50 dark:from-orange-950/20 dark:to-red-950/20">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Flame className="w-5 h-5 text-orange-500" />
              <span>Today's HOT Leads</span>
              <Badge variant="secondary" className="bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300">
                {hotLeads?.length || 0}
              </Badge>
            </CardTitle>
            <div className="text-xs text-muted-foreground">
              Max 20 leads/day
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">
                {dailyStats?.actioned || 0} / {dailyStats?.totalHotLeads || 0} actioned
              </span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-4 gap-2 mt-3">
            <div className="text-center p-2 rounded-lg bg-background/50">
              <p className="text-lg font-bold text-orange-600">{dailyStats?.pending || 0}</p>
              <p className="text-[10px] text-muted-foreground">Pending</p>
            </div>
            <div className="text-center p-2 rounded-lg bg-background/50">
              <p className="text-lg font-bold text-blue-600">{dailyStats?.actioned || 0}</p>
              <p className="text-[10px] text-muted-foreground">Actioned</p>
            </div>
            <div className="text-center p-2 rounded-lg bg-background/50">
              <p className="text-lg font-bold text-green-600">{dailyStats?.converted || 0}</p>
              <p className="text-[10px] text-muted-foreground">Converted</p>
            </div>
            <div className="text-center p-2 rounded-lg bg-background/50">
              <p className="text-lg font-bold text-slate-600">{dailyStats?.skipped || 0}</p>
              <p className="text-[10px] text-muted-foreground">Skipped</p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <ScrollArea className="h-[400px]">
            {!hotLeads?.length ? (
              <div className="p-6 text-center text-muted-foreground">
                <Target className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="font-medium">No HOT leads today</p>
                <p className="text-xs">Check back when new high-intent prospects are detected</p>
              </div>
            ) : (
              <div className="divide-y">
                {hotLeads.map((lead, index) => (
                  <div 
                    key={lead.id}
                    className="p-3 hover:bg-background/50 transition-colors cursor-pointer"
                    onClick={() => onSelectProspect?.(lead)}
                  >
                    <div className="flex items-start gap-3">
                      {/* Priority Number */}
                      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
                        <span className="text-xs font-bold text-white">{index + 1}</span>
                      </div>

                      <div className="flex-1 min-w-0">
                        {/* Company & Contact */}
                        <div className="flex items-center gap-2">
                          <Building2 className="w-3 h-3 text-muted-foreground" />
                          <span className="font-medium text-sm truncate">{lead.company_name}</span>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                            {lead.lead_score}
                          </Badge>
                        </div>

                        {lead.primary_contact_name && (
                          <div className="flex items-center gap-1 mt-0.5 text-xs text-muted-foreground">
                            <User className="w-3 h-3" />
                            <span>{lead.primary_contact_name}</span>
                            {lead.primary_contact_title && (
                              <span className="text-muted-foreground">• {lead.primary_contact_title}</span>
                            )}
                          </div>
                        )}

                        {/* Service Recommendation */}
                        {lead.serviceRecommendations?.[0] && (
                          <div className="mt-1.5 flex items-center gap-1">
                            <Target className="w-3 h-3 text-primary" />
                            <span className="text-xs font-medium text-primary">
                              {lead.serviceRecommendations[0].service}
                            </span>
                            <Badge 
                              variant="secondary" 
                              className="text-[9px] px-1 py-0 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                            >
                              {lead.serviceRecommendations[0].matchScore}% match
                            </Badge>
                          </div>
                        )}

                        {/* Primary Signal */}
                        {lead.primarySignals?.[0] && (
                          <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                            <Zap className="w-3 h-3 text-amber-500" />
                            <span className="truncate">{lead.primarySignals[0].title}</span>
                          </div>
                        )}
                      </div>

                      {/* Action Button */}
                      <Button 
                        size="sm" 
                        className="shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAction(lead);
                        }}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {selectedLead && (
        <HotLeadActionDialog
          open={actionDialogOpen}
          onOpenChange={setActionDialogOpen}
          lead={selectedLead}
        />
      )}
    </>
  );
};

export default DailyHotLeadsQueue;
