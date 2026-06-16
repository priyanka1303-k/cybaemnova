import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { MapPin, Clock, LogIn, LogOut, Loader2, CheckCircle2, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { isManagerRole } from '@/types/crm';
import { format } from 'date-fns';

const getGeo = (): Promise<{ lat: number; lng: number } | null> =>
  new Promise((res) => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => res(null),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });

const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'outline'> = {
  scheduled: 'outline',
  assigned: 'secondary',
  in_transit: 'default',
  on_site: 'default',
  completed: 'secondary',
};

const TodayVisitsWidget: React.FC = () => {
  const { tenant } = useTenant();
  const { user, role, roles } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState<string | null>(null);

  const effectiveRoles = (roles?.length ? roles : (role ? [role] : [])) as string[];
  const isManager = effectiveRoles.some((r) => isManagerRole(r));

  const today = new Date().toISOString().split('T')[0];

  const { data: visits = [], isLoading } = useQuery({
    queryKey: ['today-visits', tenant?.id, user?.id, today, isManager],
    queryFn: async () => {
      if (!tenant?.id) return [];
      const baseSelect = 'id, visit_title, visit_date, scheduled_time, status, priority, location, assigned_user_id, check_in_time, check_out_time, lead_id, deal_id, client_id, approval_status, requires_approval';

      if (isManager || !user?.id) {
        const { data, error } = await supabase
          .from('field_service_visits')
          .select(baseSelect)
          .eq('tenant_id', tenant.id)
          .eq('visit_date', today)
          .order('scheduled_time', { ascending: true, nullsFirst: false });
        if (error) throw error;
        return data || [];
      }

      // Non-manager: include both primary assignee and secondary engineer assignments
      const [primary, engineerLinks] = await Promise.all([
        supabase
          .from('field_service_visits')
          .select(baseSelect)
          .eq('tenant_id', tenant.id)
          .eq('visit_date', today)
          .eq('assigned_user_id', user.id),
        supabase
          .from('visit_engineer_assignments')
          .select('visit_id')
          .eq('tenant_id', tenant.id)
          .eq('engineer_id', user.id),
      ]);
      if (primary.error) throw primary.error;
      const engineerVisitIds = (engineerLinks.data || []).map((r: any) => r.visit_id);
      let secondary: any[] = [];
      if (engineerVisitIds.length) {
        const { data, error } = await supabase
          .from('field_service_visits')
          .select(baseSelect)
          .eq('tenant_id', tenant.id)
          .eq('visit_date', today)
          .in('id', engineerVisitIds);
        if (error) throw error;
        secondary = data || [];
      }
      const map = new Map<string, any>();
      [...(primary.data || []), ...secondary].forEach((v) => map.set(v.id, v));
      // Non-managers: only show visits that don't require approval OR have been approved
      const accessible = Array.from(map.values()).filter(
        (v) => !v.requires_approval || v.approval_status === 'approved'
      );
      return accessible.sort((a, b) =>
        (a.scheduled_time || '').localeCompare(b.scheduled_time || '')
      );
    },
    enabled: !!tenant?.id,
    refetchInterval: 60000,
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['today-visits'] });
    qc.invalidateQueries({ queryKey: ['field-service-visits'] });
    qc.invalidateQueries({ queryKey: ['entity-visits'] });
  };

  const handleCheckIn = async (v: any) => {
    setBusyId(v.id);
    try {
      const geo = await getGeo();
      const { error } = await supabase.from('field_service_visits').update({
        status: 'on_site',
        check_in_time: new Date().toISOString(),
        check_in_lat: geo?.lat ?? null,
        check_in_lng: geo?.lng ?? null,
      }).eq('id', v.id);
      if (error) throw error;
      toast.success(geo ? 'Checked in' : 'Checked in (no GPS)');
      refresh();
    } catch (e: any) {
      toast.error(e.message || 'Check-in failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleCheckOut = async (v: any) => {
    setBusyId(v.id);
    try {
      const geo = await getGeo();
      const { error } = await supabase.from('field_service_visits').update({
        status: 'completed',
        check_out_time: new Date().toISOString(),
        check_out_lat: geo?.lat ?? null,
        check_out_lng: geo?.lng ?? null,
      }).eq('id', v.id);
      if (error) throw error;
      toast.success('Checked out');
      refresh();
    } catch (e: any) {
      toast.error(e.message || 'Check-out failed');
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) {
    return <div className="text-xs text-muted-foreground py-3">Loading today's visits…</div>;
  }

  if (visits.length === 0) {
    return (
      <div className="py-6 text-center text-xs text-muted-foreground">
        <Calendar className="h-8 w-8 mx-auto mb-2 opacity-40" />
        No visits scheduled for today
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {visits.map((v: any) => {
        const checkedIn = !!v.check_in_time;
        const checkedOut = !!v.check_out_time;
        const isPending = v.requires_approval && v.approval_status !== 'approved';
        return (
          <Card key={v.id} className="border-border/50">
            <CardContent className="p-2.5 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <button
                    onClick={() => navigate('/visit-management')}
                    className="text-xs font-medium truncate hover:text-primary text-left"
                  >
                    {v.visit_title || 'Service Visit'}
                  </button>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground mt-0.5">
                    {v.scheduled_time && (
                      <span className="flex items-center gap-0.5">
                        <Clock className="h-2.5 w-2.5" />
                        {format(new Date(v.scheduled_time.includes('T') ? v.scheduled_time : `${today}T${v.scheduled_time}`), 'HH:mm')}
                      </span>
                    )}
                    {v.location && (
                      <span className="flex items-center gap-0.5 truncate max-w-[140px]">
                        <MapPin className="h-2.5 w-2.5" /> {v.location}
                      </span>
                    )}
                  </div>
                </div>
                {isPending ? (
                  <Badge variant="outline" className="text-[10px] h-5 border-amber-500 text-amber-600">
                    Pending Approval
                  </Badge>
                ) : (
                  <Badge variant={STATUS_VARIANTS[v.status] || 'outline'} className="text-[10px] h-5 capitalize">
                    {v.status?.replace('_', ' ')}
                  </Badge>
                )}
              </div>

              <div className="flex gap-1.5 pt-0.5">
                {!checkedIn && !checkedOut && (
                  <Button
                    size="sm"
                    className="h-7 text-xs flex-1"
                    onClick={() => handleCheckIn(v)}
                    disabled={busyId === v.id || isPending}
                    title={isPending ? 'Awaiting manager approval' : undefined}
                  >
                    {busyId === v.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <LogIn className="h-3 w-3 mr-1" />}
                    {isPending ? 'Awaiting Approval' : 'Check In'}
                  </Button>
                )}
                {checkedIn && !checkedOut && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-7 text-xs flex-1"
                    onClick={() => handleCheckOut(v)}
                    disabled={busyId === v.id}
                  >
                    {busyId === v.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <LogOut className="h-3 w-3 mr-1" />}
                    Check Out
                  </Button>
                )}
                {checkedOut && (
                  <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium px-2 py-1">
                    <CheckCircle2 className="h-3 w-3" /> Completed
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};

export default TodayVisitsWidget;
