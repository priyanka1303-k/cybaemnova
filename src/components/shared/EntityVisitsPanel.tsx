import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  MapPin,
  Calendar,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
  Truck,
  Wrench,
  ArrowRight,
} from 'lucide-react';
import { formatDate, formatDateTime } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';

interface EntityVisitsPanelProps {
  entityType: 'lead' | 'deal';
  entityId: string;
}

const STATUS_CONFIG: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: React.ElementType }> = {
  scheduled: { label: 'Scheduled', variant: 'outline', icon: Calendar },
  assigned: { label: 'Assigned', variant: 'secondary', icon: User },
  in_transit: { label: 'In Transit', variant: 'default', icon: Truck },
  on_site: { label: 'On Site', variant: 'default', icon: MapPin },
  completed: { label: 'Completed', variant: 'secondary', icon: CheckCircle2 },
  cancelled: { label: 'Cancelled', variant: 'destructive', icon: AlertCircle },
  rescheduled: { label: 'Rescheduled', variant: 'outline', icon: Clock },
};

const PRIORITY_COLORS: Record<string, string> = {
  high: 'text-destructive',
  medium: 'text-amber-500',
  low: 'text-muted-foreground',
  urgent: 'text-destructive font-bold',
};

const EntityVisitsPanel: React.FC<EntityVisitsPanelProps> = ({ entityType, entityId }) => {
  const { tenant } = useTenant();

  const { data: visits = [], isLoading } = useQuery({
    queryKey: ['entity-visits', entityType, entityId, tenant?.id],
    queryFn: async () => {
      if (!tenant?.id || !entityId) return [];

      const column = entityType === 'lead' ? 'lead_id' : 'deal_id';
      const { data, error } = await supabase
        .from('field_service_visits')
        .select('id, visit_title, visit_date, scheduled_time, status, priority, visit_type, location, assigned_user_id, check_in_time, check_out_time, problem_description, work_done_summary, issue_resolved')
        .eq('tenant_id', tenant.id)
        .eq(column, entityId)
        .order('visit_date', { ascending: false });

      if (error) throw error;

      // Fetch engineer names
      const userIds = [...new Set((data || []).filter(v => v.assigned_user_id).map(v => v.assigned_user_id!))];
      const userMap = new Map<string, string>();
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', userIds);
        (profiles || []).forEach(p => userMap.set(p.id, p.full_name || 'Unknown'));
      }

      return (data || []).map(v => ({
        ...v,
        engineer_name: v.assigned_user_id ? userMap.get(v.assigned_user_id) || null : null,
      }));
    },
    enabled: !!tenant?.id && !!entityId,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map(i => (
          <Card key={i}><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
        ))}
      </div>
    );
  }

  if (visits.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          <Wrench className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No visits scheduled</p>
          <p className="text-xs mt-1">Visits linked to this {entityType} will appear here</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {visits.length} visit{visits.length !== 1 ? 's' : ''} linked
        </p>
        <div className="flex gap-2 text-xs">
          <Badge variant="outline" className="text-xs">
            {visits.filter(v => v.status === 'completed').length} completed
          </Badge>
          <Badge variant="outline" className="text-xs">
            {visits.filter(v => !['completed', 'cancelled'].includes(v.status)).length} active
          </Badge>
        </div>
      </div>

      {visits.map((visit) => {
        const config = STATUS_CONFIG[visit.status] || STATUS_CONFIG.scheduled;
        const StatusIcon = config.icon;

        return (
          <Card key={visit.id} className="overflow-hidden">
            <div className="flex items-stretch">
              {/* Status stripe */}
              <div className={`w-1.5 shrink-0 ${
                visit.status === 'completed' ? 'bg-emerald-500' :
                visit.status === 'cancelled' ? 'bg-destructive' :
                visit.status === 'in_transit' || visit.status === 'on_site' ? 'bg-primary' :
                'bg-muted-foreground/30'
              }`} />

              <CardContent className="p-3 flex-1 space-y-2">
                {/* Header row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate">
                      {visit.visit_title || 'Service Visit'}
                    </p>
                    {visit.visit_type && (
                      <span className="text-xs text-muted-foreground capitalize">{visit.visit_type.replace(/_/g, ' ')}</span>
                    )}
                  </div>
                  <Badge variant={config.variant} className="text-xs shrink-0 gap-1">
                    <StatusIcon className="h-3 w-3" />
                    {config.label}
                  </Badge>
                </div>

                {/* Meta row */}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDate(visit.visit_date)}
                  </span>
                  {visit.scheduled_time && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {visit.scheduled_time}
                    </span>
                  )}
                  {visit.engineer_name && (
                    <span className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      {visit.engineer_name}
                    </span>
                  )}
                  {visit.priority && (
                    <span className={`capitalize ${PRIORITY_COLORS[visit.priority] || ''}`}>
                      {visit.priority}
                    </span>
                  )}
                </div>

                {visit.location && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{visit.location}</span>
                  </p>
                )}

                {/* Problem / Resolution summary for completed visits */}
                {visit.status === 'completed' && (visit.problem_description || visit.work_done_summary) && (
                  <>
                    <Separator />
                    <div className="space-y-1 text-xs">
                      {visit.problem_description && (
                        <p><span className="font-medium text-foreground">Problem:</span> <span className="text-muted-foreground line-clamp-1">{visit.problem_description}</span></p>
                      )}
                      {visit.work_done_summary && (
                        <p><span className="font-medium text-foreground">Resolution:</span> <span className="text-muted-foreground line-clamp-1">{visit.work_done_summary}</span></p>
                      )}
                      {visit.issue_resolved !== null && (
                        <p className="flex items-center gap-1">
                          {visit.issue_resolved ? (
                            <><CheckCircle2 className="h-3 w-3 text-emerald-500" /> <span className="text-emerald-600">Issue Resolved</span></>
                          ) : (
                            <><AlertCircle className="h-3 w-3 text-amber-500" /> <span className="text-amber-600">Follow-up Required</span></>
                          )}
                        </p>
                      )}
                    </div>
                  </>
                )}

                {/* Time tracking for in-progress / completed */}
                {(visit.check_in_time || visit.check_out_time) && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
                    <span>In: {visit.check_in_time ? formatDateTime(visit.check_in_time) : '—'}</span>
                    <ArrowRight className="h-3 w-3" />
                    <span>Out: {visit.check_out_time ? formatDateTime(visit.check_out_time) : '—'}</span>
                  </div>
                )}
              </CardContent>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

export default EntityVisitsPanel;
