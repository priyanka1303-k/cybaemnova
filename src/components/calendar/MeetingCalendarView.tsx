import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Plus, ChevronLeft, ChevronRight, Clock, Users, MapPin,
  Video, Phone, CalendarIcon, Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  format, startOfWeek, endOfWeek, startOfMonth, endOfMonth,
  eachDayOfInterval, addDays, addWeeks, addMonths, subDays, subWeeks, subMonths,
  isSameDay, isSameMonth, isToday, parseISO, setHours, setMinutes,
} from 'date-fns';
import { useMeetings, Meeting } from '@/hooks/useMeetings';

const HOURS = Array.from({ length: 14 }, (_, i) => i + 7); // 7am to 8pm

const meetingTypeColors: Record<string, string> = {
  call: 'bg-blue-500/15 text-blue-700 border-blue-300 dark:text-blue-400',
  video: 'bg-purple-500/15 text-purple-700 border-purple-300 dark:text-purple-400',
  'in-person': 'bg-emerald-500/15 text-emerald-700 border-emerald-300 dark:text-emerald-400',
  other: 'bg-muted text-muted-foreground border-border',
};

const MeetingCalendarView: React.FC = () => {
  const [view, setView] = useState<'day' | 'week' | 'month'>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);

  const { meetings, isLoading, createMeeting, updateMeeting, deleteMeeting } = useMeetings(currentDate, view);

  const navigate = (direction: 'prev' | 'next') => {
    const fn = direction === 'next'
      ? (view === 'day' ? addDays : view === 'week' ? addWeeks : addMonths)
      : (view === 'day' ? subDays : view === 'week' ? subWeeks : subMonths);
    setCurrentDate(prev => fn(prev, 1));
  };

  const headerLabel = useMemo(() => {
    if (view === 'day') return format(currentDate, 'EEEE, MMMM d, yyyy');
    if (view === 'week') {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      return `${format(start, 'MMM d')} – ${format(end, 'MMM d, yyyy')}`;
    }
    return format(currentDate, 'MMMM yyyy');
  }, [currentDate, view]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end: addDays(start, 6) });
  }, [currentDate]);

  const monthDays = useMemo(() => {
    const start = startOfMonth(currentDate);
    const end = endOfMonth(currentDate);
    const weekStart = startOfWeek(start, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(end, { weekStartsOn: 1 });
    return eachDayOfInterval({ start: weekStart, end: weekEnd });
  }, [currentDate]);

  const getMeetingsForDay = (day: Date) =>
    meetings.filter(m => isSameDay(parseISO(m.start_time), day));

  const getMeetingPosition = (meeting: Meeting) => {
    const start = parseISO(meeting.start_time);
    const end = meeting.end_time ? parseISO(meeting.end_time) : addDays(start, 0);
    const startHour = start.getHours() + start.getMinutes() / 60;
    const endHour = end.getHours() + end.getMinutes() / 60;
    const top = (startHour - 7) * 60;
    const height = Math.max((endHour - startHour) * 60, 24);
    return { top, height };
  };

  const MeetingChip: React.FC<{ meeting: Meeting; compact?: boolean }> = ({ meeting, compact }) => {
    const colorClass = meetingTypeColors[meeting.meeting_type] || meetingTypeColors.other;
    return (
      <button
        onClick={() => setSelectedMeeting(meeting)}
        className={cn(
          'w-full text-left rounded-md border px-2 py-1 text-xs font-medium truncate transition-opacity hover:opacity-80',
          colorClass, compact && 'py-0.5'
        )}
      >
        {!compact && <span className="opacity-70 mr-1">{format(parseISO(meeting.start_time), 'HH:mm')}</span>}
        {meeting.title}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => navigate('prev')}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>Today</Button>
          <Button variant="outline" size="icon" onClick={() => navigate('next')}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h2 className="text-lg font-semibold ml-2">{headerLabel}</h2>
        </div>
        <div className="flex items-center gap-2">
          <Tabs value={view} onValueChange={v => setView(v as any)}>
            <TabsList className="h-8">
              <TabsTrigger value="day" className="text-xs px-3 h-7">Day</TabsTrigger>
              <TabsTrigger value="week" className="text-xs px-3 h-7">Week</TabsTrigger>
              <TabsTrigger value="month" className="text-xs px-3 h-7">Month</TabsTrigger>
            </TabsList>
          </Tabs>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="h-4 w-4 mr-1" />Meeting</Button>
            </DialogTrigger>
            <DialogContent>
              <CreateMeetingForm
                initialDate={currentDate}
                onCreate={(data) => { createMeeting(data); setShowCreateDialog(false); }}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          {/* Day View */}
          {view === 'day' && (
            <Card>
              <CardContent className="p-0">
                <ScrollArea className="h-[600px]">
                  <div className="relative" style={{ height: HOURS.length * 60 }}>
                    {HOURS.map(hour => (
                      <div key={hour} className="absolute left-0 right-0 border-t border-border/50" style={{ top: (hour - 7) * 60 }}>
                        <span className="text-[10px] text-muted-foreground px-2 -mt-2 block">{`${hour}:00`}</span>
                      </div>
                    ))}
                    <div className="ml-14 relative">
                      {getMeetingsForDay(currentDate).map(m => {
                        const { top, height } = getMeetingPosition(m);
                        return (
                          <div key={m.id} className="absolute left-1 right-4" style={{ top, height }}>
                            <MeetingChip meeting={m} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Week View */}
          {view === 'week' && (
            <Card>
              <CardContent className="p-0">
                <div className="grid grid-cols-8 border-b">
                  <div className="p-2 text-xs text-muted-foreground" />
                  {weekDays.map(day => (
                    <div key={day.toISOString()} className={cn(
                      'p-2 text-center border-l',
                      isToday(day) && 'bg-primary/5'
                    )}>
                      <div className="text-xs text-muted-foreground">{format(day, 'EEE')}</div>
                      <div className={cn(
                        'text-sm font-medium',
                        isToday(day) && 'text-primary'
                      )}>{format(day, 'd')}</div>
                    </div>
                  ))}
                </div>
                <ScrollArea className="h-[550px]">
                  <div className="grid grid-cols-8" style={{ height: HOURS.length * 60 }}>
                    <div className="relative">
                      {HOURS.map(hour => (
                        <div key={hour} className="absolute left-0 right-0 border-t border-border/30" style={{ top: (hour - 7) * 60 }}>
                          <span className="text-[10px] text-muted-foreground px-1">{`${hour}:00`}</span>
                        </div>
                      ))}
                    </div>
                    {weekDays.map(day => (
                      <div key={day.toISOString()} className="relative border-l">
                        {HOURS.map(hour => (
                          <div key={hour} className="absolute left-0 right-0 border-t border-border/20" style={{ top: (hour - 7) * 60 }} />
                        ))}
                        {getMeetingsForDay(day).map(m => {
                          const { top, height } = getMeetingPosition(m);
                          return (
                            <div key={m.id} className="absolute left-0.5 right-0.5" style={{ top, height }}>
                              <MeetingChip meeting={m} compact={height < 30} />
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Month View */}
          {view === 'month' && (
            <Card>
              <CardContent className="p-0">
                <div className="grid grid-cols-7 border-b">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                    <div key={d} className="p-2 text-xs font-medium text-muted-foreground text-center">{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {monthDays.map(day => {
                    const dayMeetings = getMeetingsForDay(day);
                    return (
                      <div
                        key={day.toISOString()}
                        className={cn(
                          'min-h-[100px] border-b border-r p-1',
                          !isSameMonth(day, currentDate) && 'bg-muted/30',
                          isToday(day) && 'bg-primary/5'
                        )}
                      >
                        <span className={cn(
                          'text-xs font-medium',
                          isToday(day) ? 'text-primary font-bold' : !isSameMonth(day, currentDate) ? 'text-muted-foreground/50' : 'text-foreground'
                        )}>{format(day, 'd')}</span>
                        <div className="space-y-0.5 mt-1">
                          {dayMeetings.slice(0, 3).map(m => (
                            <MeetingChip key={m.id} meeting={m} compact />
                          ))}
                          {dayMeetings.length > 3 && (
                            <span className="text-[10px] text-muted-foreground pl-1">+{dayMeetings.length - 3} more</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Meeting Detail Dialog */}
      <Dialog open={!!selectedMeeting} onOpenChange={() => setSelectedMeeting(null)}>
        <DialogContent>
          {selectedMeeting && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {selectedMeeting.meeting_type === 'video' ? <Video className="h-4 w-4" /> :
                   selectedMeeting.meeting_type === 'call' ? <Phone className="h-4 w-4" /> :
                   <Users className="h-4 w-4" />}
                  {selectedMeeting.title}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  {format(parseISO(selectedMeeting.start_time), 'PPP p')}
                  {selectedMeeting.end_time && ` – ${format(parseISO(selectedMeeting.end_time), 'p')}`}
                </div>
                {selectedMeeting.location && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="h-4 w-4" />
                    {selectedMeeting.location}
                  </div>
                )}
                {selectedMeeting.description && (
                  <p className="text-muted-foreground">{selectedMeeting.description}</p>
                )}
                {selectedMeeting.participants && (selectedMeeting.participants as string[]).length > 0 && (
                  <div>
                    <span className="font-medium text-xs">Participants:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {(selectedMeeting.participants as string[]).map((p, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">{p}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  <Button variant="destructive" size="sm" onClick={() => { deleteMeeting(selectedMeeting.id); setSelectedMeeting(null); }}>
                    Delete
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

interface CreateMeetingFormProps {
  initialDate: Date;
  onCreate: (data: any) => void;
}

const CreateMeetingForm: React.FC<CreateMeetingFormProps> = ({ initialDate, onCreate }) => {
  const [title, setTitle] = useState('');
  const [meetingType, setMeetingType] = useState('call');
  const [date, setDate] = useState<Date | undefined>(initialDate);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('10:30');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [participants, setParticipants] = useState('');

  const handleSubmit = () => {
    if (!title || !date) return;
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const startDate = setMinutes(setHours(date, sh), sm);
    const endDate = setMinutes(setHours(date, eh), em);
    onCreate({
      title,
      meeting_type: meetingType,
      start_time: startDate.toISOString(),
      end_time: endDate.toISOString(),
      location: location || null,
      description: description || null,
      participants: participants ? participants.split(',').map(p => p.trim()) : [],
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Schedule Meeting</DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        <div>
          <Label>Title *</Label>
          <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Meeting title" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Type</Label>
            <Select value={meetingType} onValueChange={setMeetingType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="call">Phone Call</SelectItem>
                <SelectItem value="video">Video Call</SelectItem>
                <SelectItem value="in-person">In Person</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Date *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn('w-full justify-start text-left', !date && 'text-muted-foreground')}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, 'PP') : 'Pick date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={date} onSelect={setDate} className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Start Time</Label>
            <Input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
          </div>
          <div>
            <Label>End Time</Label>
            <Input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
          </div>
        </div>
        <div>
          <Label>Location</Label>
          <Input value={location} onChange={e => setLocation(e.target.value)} placeholder="Room / link" />
        </div>
        <div>
          <Label>Participants (comma-separated)</Label>
          <Input value={participants} onChange={e => setParticipants(e.target.value)} placeholder="john@email.com, jane@email.com" />
        </div>
        <div>
          <Label>Description</Label>
          <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} />
        </div>
        <Button onClick={handleSubmit} disabled={!title || !date} className="w-full">
          Schedule Meeting
        </Button>
      </div>
    </>
  );
};

export default MeetingCalendarView;
