import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, Calendar, MapPin, Clock, CheckCircle2, Phone, Mail } from 'lucide-react';
import { format, isFuture, isToday } from 'date-fns';

const StatusColor: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-700',
  confirmed: 'bg-indigo-100 text-indigo-700',
  in_progress: 'bg-amber-100 text-amber-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-600',
  rescheduled: 'bg-purple-100 text-purple-700',
};

const VisitCard: React.FC<{ v: any }> = ({ v }) => {
  const eng = v.engineer;
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{v.visit_title || 'Service Visit'}</div>
          <div className="text-xs text-muted-foreground mt-1 flex items-center gap-3 flex-wrap">
            <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{format(new Date(v.visit_date), 'EEE, dd MMM yyyy')} {v.scheduled_time?.slice(0, 5)}</span>
            {v.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{v.location}</span>}
            {v.expected_duration && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{v.expected_duration} min</span>}
          </div>
          {v.problem_description && <p className="text-sm text-slate-700 mt-2">{v.problem_description}</p>}
        </div>
        <Badge className={StatusColor[v.status] || 'bg-slate-100 text-slate-700'}>{v.status}</Badge>
      </div>

      {eng && (
        <div className="mt-3 pt-3 border-t flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarImage src={eng.photo_url || eng.avatar_url} />
            <AvatarFallback className="text-xs">{eng.full_name?.split(' ').map((n: string) => n[0]).slice(0, 2).join('')}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 text-sm">
            <div className="font-medium truncate">{eng.full_name}</div>
            <div className="text-xs text-muted-foreground truncate flex items-center gap-3 flex-wrap">
              {eng.mobile && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{eng.mobile}</span>}
              {eng.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{eng.email}</span>}
            </div>
          </div>
        </div>
      )}

      {(v.check_in_time || v.check_out_time || v.work_done_summary) && (
        <div className="mt-3 pt-3 border-t text-xs space-y-1">
          {v.check_in_time && <div className="flex items-center gap-2 text-emerald-700"><CheckCircle2 className="h-3 w-3" />Checked in {format(new Date(v.check_in_time), 'dd MMM HH:mm')}</div>}
          {v.check_out_time && <div className="flex items-center gap-2 text-emerald-700"><CheckCircle2 className="h-3 w-3" />Checked out {format(new Date(v.check_out_time), 'dd MMM HH:mm')}</div>}
          {v.work_done_summary && <div className="italic text-slate-600 mt-1">"{v.work_done_summary}"</div>}
        </div>
      )}
    </Card>
  );
};

const SupportPortalVisits: React.FC = () => {
  const { invoke, slug } = usePortal();
  const { data, isLoading } = useQuery({
    queryKey: ['portal-visits', slug],
    queryFn: () => invoke('visits_list'),
    refetchInterval: 60000,
  });

  if (isLoading) return <div className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  const visits = data?.visits || [];
  const upcoming = visits.filter((v: any) => isFuture(new Date(v.visit_date)) || isToday(new Date(v.visit_date)));
  const past = visits.filter((v: any) => !isFuture(new Date(v.visit_date)) && !isToday(new Date(v.visit_date)));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Site Visits</h1>
        <p className="text-sm text-muted-foreground">Engineer visits scheduled at your locations.</p>
      </div>

      <div>
        <div className="text-sm font-semibold mb-2 flex items-center gap-2"><Calendar className="h-4 w-4" />Upcoming ({upcoming.length})</div>
        {upcoming.length === 0
          ? <Card className="p-6 text-center text-sm text-muted-foreground">No upcoming visits scheduled.</Card>
          : <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{upcoming.map((v: any) => <VisitCard key={v.id} v={v} />)}</div>}
      </div>

      {past.length > 0 && (
        <div>
          <div className="text-sm font-semibold mb-2 flex items-center gap-2"><CheckCircle2 className="h-4 w-4" />Past Visits ({past.length})</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{past.map((v: any) => <VisitCard key={v.id} v={v} />)}</div>
        </div>
      )}
    </div>
  );
};

export default SupportPortalVisits;
