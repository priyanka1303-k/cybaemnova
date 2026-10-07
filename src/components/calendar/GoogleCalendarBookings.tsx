import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Video, Phone, MapPin, Mail, Clock, User,
  Search, ExternalLink, Calendar, Loader2,
  PhoneCall, Briefcase, Building2,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { format, parseISO, isAfter, isBefore, addDays } from 'date-fns';
import { cn } from '@/lib/utils';

interface GoogleBooking {
  id:                 string;
  title:              string;
  start_time:         string;
  end_time:           string | null;
  attendee_name:      string | null;
  attendee_email:     string | null;
  phone:              string | null;
  solutions_required: string | null;
  location:           string | null;
  google_meet_link:   string | null;
  google_html_link:   string | null;
  google_event_id:    string | null;
  google_status:      string | null;
  booking_source:     string | null;
  lead_id:            string | null;
  description:        string | null;
}

// ── Hook ─────────────────────────────────────────────────────────────────────
function useGoogleBookings() {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['google_calendar_bookings', tenant?.id],
    queryFn: async () => {
      if (!tenant?.id) return [];
      // Past 30 days + next 90 days
      const from = addDays(new Date(), -30).toISOString();
      const to   = addDays(new Date(), 90).toISOString();

      const { data, error } = await (supabase as any)
        .from('meetings')
        .select('*')
        .eq('tenant_id', tenant.id)
        .eq('booking_source', 'Google Calendar')
        .gte('start_time', from)
        .lte('start_time', to)
        .order('start_time', { ascending: true });

      if (error) throw error;
      return (data || []) as GoogleBooking[];
    },
    enabled:         !!tenant?.id,
    refetchInterval: 60_000,
  });
}

// ── Status badge helpers ──────────────────────────────────────────────────────
function statusBadge(googleStatus: string | null, startTime: string) {
  const isPast = isBefore(parseISO(startTime), new Date());
  if (googleStatus === 'cancelled') {
    return <Badge className="bg-red-100 text-red-700 border-red-300 text-[10px]">Cancelled</Badge>;
  }
  if (isPast) {
    return <Badge className="bg-slate-100 text-slate-600 border-slate-300 text-[10px]">Completed</Badge>;
  }
  return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-300 text-[10px]">Upcoming</Badge>;
}

// ── Component ─────────────────────────────────────────────────────────────────
const GoogleCalendarBookings: React.FC = () => {
  const { data: bookings = [], isLoading } = useGoogleBookings();
  const [search,   setSearch]   = useState('');
  const [selected, setSelected] = useState<GoogleBooking | null>(null);

  const filtered = bookings.filter(b => {
    const q = search.toLowerCase();
    return (
      b.title?.toLowerCase().includes(q) ||
      b.attendee_name?.toLowerCase().includes(q) ||
      b.attendee_email?.toLowerCase().includes(q) ||
      b.phone?.includes(q) ||
      b.solutions_required?.toLowerCase().includes(q)
    );
  });

  const upcoming  = filtered.filter(b => isAfter(parseISO(b.start_time), new Date()) && b.google_status !== 'cancelled');
  const past      = filtered.filter(b => !isAfter(parseISO(b.start_time), new Date()) || b.google_status === 'cancelled');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground gap-3">
        <Calendar className="h-10 w-10 opacity-30" />
        <div>
          <p className="font-medium">No Google Calendar bookings yet</p>
          <p className="text-xs mt-1">After connecting, bookings appear here automatically</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          id="gc-bookings-search"
          placeholder="Search bookings…"
          className="pl-9"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <ScrollArea className="h-[480px] pr-1">
        <div className="space-y-4">
          {/* Upcoming */}
          {upcoming.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1">
                Upcoming ({upcoming.length})
              </p>
              {upcoming.map(b => (
                <BookingCard key={b.id} booking={b} onSelect={setSelected} />
              ))}
            </div>
          )}

          {/* Past */}
          {past.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-1">
                Past / Cancelled ({past.length})
              </p>
              {past.map(b => (
                <BookingCard key={b.id} booking={b} onSelect={setSelected} dimmed />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Detail dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-md">
          {selected && <BookingDetailDialog booking={selected} />}
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ── Individual booking card ───────────────────────────────────────────────────
const BookingCard: React.FC<{
  booking:  GoogleBooking;
  onSelect: (b: GoogleBooking) => void;
  dimmed?:  boolean;
}> = ({ booking: b, onSelect, dimmed }) => (
  <button
    id={`gc-booking-${b.id}`}
    onClick={() => onSelect(b)}
    className={cn(
      'w-full text-left rounded-xl border bg-card p-3 hover:border-primary/40 hover:shadow-sm transition-all',
      dimmed && 'opacity-60'
    )}
  >
    <div className="flex items-start justify-between gap-2">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          {b.google_meet_link
            ? <Video className="h-3.5 w-3.5 text-purple-500 shrink-0" />
            : <Calendar className="h-3.5 w-3.5 text-blue-500 shrink-0" />}
          <span className="text-sm font-medium truncate">{b.title}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>{format(parseISO(b.start_time), 'dd MMM yyyy, h:mm a')}</span>
          {b.end_time && <span>– {format(parseISO(b.end_time), 'h:mm a')}</span>}
        </div>
        {b.attendee_name && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
            <User className="h-3 w-3" />
            <span className="truncate">{b.attendee_name}</span>
          </div>
        )}
        {b.attendee_email && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
            <Mail className="h-3 w-3" />
            <span className="truncate">{b.attendee_email}</span>
          </div>
        )}
      </div>
      <div className="flex flex-col items-end gap-1.5 shrink-0">
        {statusBadge(b.google_status, b.start_time)}
        {b.lead_id && (
          <Badge className="bg-blue-100 text-blue-700 border-blue-300 text-[10px]">
            Lead ✓
          </Badge>
        )}
      </div>
    </div>
  </button>
);

// ── Booking detail dialog ────────────────────────────────────────────────────
const BookingDetailDialog: React.FC<{ booking: GoogleBooking }> = ({ booking: b }) => (
  <>
    <DialogHeader>
      <DialogTitle className="flex items-center gap-2 text-base">
        {b.google_meet_link
          ? <Video className="h-4 w-4 text-purple-500" />
          : <Calendar className="h-4 w-4 text-blue-500" />}
        {b.title}
      </DialogTitle>
    </DialogHeader>
    <div className="space-y-3 text-sm mt-2">
      {/* Time */}
      <Row icon={<Clock className="h-4 w-4" />} label="Time">
        {format(parseISO(b.start_time), 'EEEE, dd MMMM yyyy – h:mm a')}
        {b.end_time && ` → ${format(parseISO(b.end_time), 'h:mm a')}`}
      </Row>

      {/* Customer */}
      {b.attendee_name && <Row icon={<User className="h-4 w-4" />} label="Name">{b.attendee_name}</Row>}
      {b.attendee_email && (
        <Row icon={<Mail className="h-4 w-4" />} label="Email">
          <a href={`mailto:${b.attendee_email}`} className="text-primary hover:underline">{b.attendee_email}</a>
        </Row>
      )}
      {b.phone && (
        <Row icon={<PhoneCall className="h-4 w-4" />} label="Phone">
          <a href={`tel:${b.phone}`} className="text-primary hover:underline">{b.phone}</a>
        </Row>
      )}

      {/* Solutions */}
      {b.solutions_required && (
        <Row icon={<Briefcase className="h-4 w-4" />} label="Solutions Required">
          {b.solutions_required}
        </Row>
      )}

      {/* Location */}
      {b.location && !b.google_meet_link && (
        <Row icon={<MapPin className="h-4 w-4" />} label="Location">{b.location}</Row>
      )}

      {/* Meet link */}
      {b.google_meet_link && (
        <Row icon={<Video className="h-4 w-4 text-purple-500" />} label="Google Meet">
          <a
            href={b.google_meet_link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline flex items-center gap-1"
          >
            Join Meeting <ExternalLink className="h-3 w-3" />
          </a>
        </Row>
      )}

      {/* Event ID */}
      {b.google_event_id && (
        <Row icon={<Building2 className="h-4 w-4" />} label="Event ID">
          <span className="font-mono text-xs text-muted-foreground">{b.google_event_id}</span>
        </Row>
      )}

      {/* Status */}
      <Row icon={<Calendar className="h-4 w-4" />} label="Status">
        {statusBadge(b.google_status, b.start_time)}
        {b.lead_id && <Badge className="ml-1 bg-blue-100 text-blue-700 border-blue-300 text-[10px]">Lead Created</Badge>}
      </Row>

      {/* Calendar link */}
      {b.google_html_link && (
        <Button asChild variant="outline" size="sm" className="w-full gap-2 mt-2">
          <a href={b.google_html_link} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-3.5 w-3.5" /> View in Google Calendar
          </a>
        </Button>
      )}
    </div>
  </>
);

const Row: React.FC<{ icon: React.ReactNode; label: string; children: React.ReactNode }> = ({
  icon, label, children,
}) => (
  <div className="flex gap-3">
    <span className="text-muted-foreground shrink-0 mt-0.5">{icon}</span>
    <div className="min-w-0">
      <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
      <div className="text-foreground mt-0.5">{children}</div>
    </div>
  </div>
);

export default GoogleCalendarBookings;
