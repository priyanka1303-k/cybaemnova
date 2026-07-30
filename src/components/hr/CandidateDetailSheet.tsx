import { StorageRefLink } from '@/components/storage/StorageRefLink';
import React, { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Mail, Phone, Building2, Briefcase, Calendar, Star, FileText, Plus,
  ArrowRight, X, Clock, MessageSquare, User, ExternalLink, Pencil, Trash2, Check,
} from 'lucide-react';
import InterviewFeedbackPanel from '@/components/hr/InterviewFeedbackPanel';
import {
  HRCandidate, HRInterview, HRStatus, HR_STATUSES, HR_STATUS_LABELS, HR_STATUS_COLORS,
  INTERVIEW_TYPES, useHRCandidates, useHRInterviews,
} from '@/hooks/useHRModule';
import { useHRCandidateNotes, HRCandidateNote } from '@/hooks/useHRCandidateNotes';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

interface Props {
  candidate: HRCandidate;
  open: boolean;
  onClose: () => void;
}

const getInitials = (name: string) =>
  name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

const RatingStars: React.FC<{ rating: number | null; onChange: (r: number) => void }> = ({ rating, onChange }) => (
  <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map(i => (
      <button key={i} onClick={() => onChange(i)} className="p-0">
        <Star className={cn('w-4 h-4 transition-colors', i <= (rating || 0) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30')} />
      </button>
    ))}
  </div>
);

const CandidateDetailSheet: React.FC<Props> = ({ candidate: candidateProp, open, onClose }) => {
  const { data: allCandidates = [], update } = useHRCandidates();
  // Use live data from query cache to avoid stale props
  const candidate = allCandidates.find(c => c.id === candidateProp.id) || candidateProp;
  const { data: interviews = [], create: createInterview, update: updateInterview } = useHRInterviews(candidate.id);
  const { data: notes = [], create: createNote, update: updateNote, remove: removeNote } = useHRCandidateNotes(candidate.id);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [editingNoteType, setEditingNoteType] = useState('general');

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [interviewForm, setInterviewForm] = useState({ interview_type: 'hr', interview_date: '', interviewer_name: '' });
  const [newNote, setNewNote] = useState('');
  const [noteType, setNoteType] = useState('general');

  const handleScheduleInterview = () => {
    createInterview.mutate({
      candidate_id: candidate.id,
      job_opening_id: candidate.job_opening_id,
      ...interviewForm,
      status: 'scheduled',
    }, {
      onSuccess: () => {
        setScheduleOpen(false);
        setInterviewForm({ interview_type: 'hr', interview_date: '', interviewer_name: '' });
      }
    });
  };

  const handleAddNote = () => {
    if (!newNote.trim()) return;
    createNote.mutate({ candidate_id: candidate.id, note: newNote, note_type: noteType }, {
      onSuccess: () => { setNewNote(''); setNoteType('general'); },
    });
  };

  const quickActions = [
    {
      label: 'Move to Screening', icon: ArrowRight,
      action: () => update.mutate({ id: candidate.id, recruitment_status: 'resume_screening' }),
      show: candidate.recruitment_status === 'application_received',
    },
    {
      label: 'Schedule Interview', icon: Calendar,
      action: () => setScheduleOpen(true),
      show: ['resume_screening', 'application_received', 'candidate_sourcing'].includes(candidate.recruitment_status),
    },
    {
      label: 'Move to Offer', icon: ArrowRight,
      action: () => update.mutate({ id: candidate.id, recruitment_status: 'candidate_selected' }),
      show: ['interview_completed', 'technical_round', 'hr_round'].includes(candidate.recruitment_status),
    },
    {
      label: 'Reject', icon: X,
      action: () => update.mutate({ id: candidate.id, recruitment_status: 'rejected' }),
      show: candidate.recruitment_status !== 'rejected',
      variant: 'destructive' as const,
    },
  ];

  return (
    <>
      <Sheet open={open} onOpenChange={v => !v && onClose()}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <div className="flex items-start gap-3">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="text-sm bg-primary/10 text-primary font-bold">
                  {getInitials(candidate.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <SheetTitle className="text-lg">{candidate.full_name}</SheetTitle>
                <div className="flex items-center gap-2 flex-wrap mt-1">
                  {candidate.present_role && <span className="text-xs text-muted-foreground">{candidate.present_role}</span>}
                  {candidate.present_company && <span className="text-xs text-muted-foreground">at {candidate.present_company}</span>}
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <Badge className={cn('text-[10px]', HR_STATUS_COLORS[candidate.recruitment_status])}>
                    {HR_STATUS_LABELS[candidate.recruitment_status]}
                  </Badge>
                  <RatingStars rating={candidate.rating} onChange={r => update.mutate({ id: candidate.id, rating: r })} />
                </div>
              </div>
            </div>
          </SheetHeader>

          {/* Contact Info */}
          <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
            {candidate.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{candidate.email}</span>}
            {candidate.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{candidate.phone}</span>}
            {candidate.source && <span className="flex items-center gap-1"><User className="h-3 w-3" />via {candidate.source}</span>}
            {candidate.experience_years && <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{candidate.experience_years} yrs exp</span>}
            {candidate.expected_salary && <span>Expected: ₹{candidate.expected_salary.toLocaleString()}</span>}
          </div>

          {/* Status Dropdown */}
          <div className="mt-4 flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Label className="text-xs whitespace-nowrap">Status:</Label>
              <Select value={candidate.recruitment_status} onValueChange={v => update.mutate({ id: candidate.id, recruitment_status: v })}>
                <SelectTrigger className="h-8 text-xs w-52"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {HR_STATUSES.map(s => <SelectItem key={s} value={s} className="text-xs">{HR_STATUS_LABELS[s]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            {quickActions.filter(a => a.show).map(a => (
              <Button key={a.label} size="sm" variant={a.variant || 'outline'} className="h-7 text-xs" onClick={a.action}>
                <a.icon className="w-3 h-3 mr-1" />{a.label}
              </Button>
            ))}
          </div>

          {/* Tabs */}
          <Tabs defaultValue="overview" className="mt-5">
            <TabsList className="h-8">
              <TabsTrigger value="overview" className="text-xs px-3">Overview</TabsTrigger>
              <TabsTrigger value="interviews" className="text-xs px-3">Interviews ({interviews.length})</TabsTrigger>
              <TabsTrigger value="feedback" className="text-xs px-3">Feedback</TabsTrigger>
              <TabsTrigger value="notes" className="text-xs px-3">Notes ({notes.length})</TabsTrigger>
              <TabsTrigger value="resume" className="text-xs px-3">Resume</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-4 mt-3">
              <Card className="border border-border/50">
                <CardHeader className="pb-2"><CardTitle className="text-sm">Candidate Details</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div><span className="text-muted-foreground">Job:</span> <span className="font-medium">{candidate.job_opening?.title || '—'}</span></div>
                    <div><span className="text-muted-foreground">Department:</span> <span className="font-medium">{candidate.job_opening?.department || '—'}</span></div>
                    <div><span className="text-muted-foreground">Company:</span> <span className="font-medium">{candidate.present_company || '—'}</span></div>
                    <div><span className="text-muted-foreground">Role:</span> <span className="font-medium">{candidate.present_role || '—'}</span></div>
                    <div><span className="text-muted-foreground">Source:</span> <span className="font-medium capitalize">{candidate.source?.replace('_', ' ') || '—'}</span></div>
                    <div><span className="text-muted-foreground">Applied:</span> <span className="font-medium">{format(new Date(candidate.created_at), 'dd MMM yyyy')}</span></div>
                  </div>
                  {candidate.offer_amount && (
                    <div><span className="text-muted-foreground">Offer:</span> <span className="font-medium">₹{candidate.offer_amount.toLocaleString()}</span></div>
                  )}
                  {candidate.joining_date && (
                    <div><span className="text-muted-foreground">Joining:</span> <span className="font-medium">{format(parseISO(candidate.joining_date), 'dd MMM yyyy')}</span></div>
                  )}
                </CardContent>
              </Card>

              {candidate.remarks && (
                <Card className="border border-border/50">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Remarks</CardTitle></CardHeader>
                  <CardContent><p className="text-xs text-muted-foreground">{candidate.remarks}</p></CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Interviews Tab */}
            <TabsContent value="interviews" className="space-y-3 mt-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">Interview History</h4>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setScheduleOpen(true)}>
                  <Plus className="w-3 h-3 mr-1" />Schedule
                </Button>
              </div>
              {interviews.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">No interviews scheduled yet.</p>
              ) : (
                <div className="space-y-2">
                  {interviews.map(iv => (
                    <InterviewCard key={iv.id} interview={iv} onUpdate={(id, vals) => updateInterview.mutate({ id, ...vals })} />
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Feedback Tab */}
            <TabsContent value="feedback" className="mt-3">
              <InterviewFeedbackPanel candidateId={candidate.id} candidate={candidate} />
            </TabsContent>

            {/* Notes Tab */}
            <TabsContent value="notes" className="space-y-3 mt-3">
              <div className="space-y-2">
                <Textarea
                  value={newNote}
                  onChange={e => setNewNote(e.target.value)}
                  placeholder="Add a note about this candidate..."
                  rows={2}
                  className="text-xs"
                />
                <div className="flex items-center gap-2">
                  <Select value={noteType} onValueChange={setNoteType}>
                    <SelectTrigger className="h-7 text-xs w-32"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">General</SelectItem>
                      <SelectItem value="interview">Interview</SelectItem>
                      <SelectItem value="feedback">Feedback</SelectItem>
                      <SelectItem value="concern">Concern</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button size="sm" className="h-7 text-xs" onClick={handleAddNote} disabled={!newNote.trim() || createNote.isPending}>
                    {createNote.isPending ? 'Adding...' : 'Add Note'}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                {notes.map(note => {
                  const isEditing = editingNoteId === note.id;
                  return (
                    <Card key={note.id} className="border border-border/40">
                      <CardContent className="p-3">
                        {isEditing ? (
                          <div className="space-y-2">
                            <Textarea
                              value={editingNoteText}
                              onChange={e => setEditingNoteText(e.target.value)}
                              rows={2}
                              className="text-xs"
                            />
                            <div className="flex items-center gap-2">
                              <Select value={editingNoteType} onValueChange={setEditingNoteType}>
                                <SelectTrigger className="h-7 text-xs w-32"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="general">General</SelectItem>
                                  <SelectItem value="interview">Interview</SelectItem>
                                  <SelectItem value="feedback">Feedback</SelectItem>
                                  <SelectItem value="concern">Concern</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => {
                                  if (!editingNoteText.trim()) return;
                                  updateNote.mutate(
                                    { id: note.id, note: editingNoteText, note_type: editingNoteType },
                                    { onSuccess: () => setEditingNoteId(null) }
                                  );
                                }}
                                disabled={!editingNoteText.trim() || updateNote.isPending}
                              >
                                <Check className="w-3 h-3 mr-1" />
                                {updateNote.isPending ? 'Saving...' : 'Save'}
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setEditingNoteId(null)}>
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs text-foreground whitespace-pre-wrap flex-1">{note.note}</p>
                              <div className="flex items-center gap-1 shrink-0">
                                <Badge variant="outline" className="text-[9px] capitalize">{note.note_type}</Badge>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6"
                                  onClick={() => {
                                    setEditingNoteId(note.id);
                                    setEditingNoteText(note.note);
                                    setEditingNoteType(note.note_type || 'general');
                                  }}
                                  title="Edit note"
                                >
                                  <Pencil className="w-3 h-3" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6 text-destructive hover:text-destructive"
                                  onClick={() => {
                                    if (confirm('Delete this note?')) removeNote.mutate(note.id);
                                  }}
                                  title="Delete note"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-1">{format(new Date(note.created_at), 'dd MMM yyyy, hh:mm a')}</p>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            {/* Resume Tab */}
            <TabsContent value="resume" className="mt-3">
              {candidate.resume_url ? (
                <Card className="border border-border/50">
                  <CardContent className="p-4 text-center">
                    <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm font-medium">Resume Available</p>
                    <Button size="sm" variant="outline" className="mt-2" asChild>
                      <StorageRefLink storageRef={candidate.resume_url}>
                        <ExternalLink className="w-3 h-3 mr-1" />View Resume
                      </StorageRefLink>
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Card className="border border-border/50">
                  <CardContent className="py-12 text-center text-muted-foreground text-xs">
                    No resume uploaded for this candidate.
                  </CardContent>
                </Card>
              )}

              {/* Legacy interview notes */}
              {candidate.interview_notes && (
                <Card className="border border-border/50 mt-3">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Interview Notes (Legacy)</CardTitle></CardHeader>
                  <CardContent><p className="text-xs text-muted-foreground whitespace-pre-wrap">{candidate.interview_notes}</p></CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>

      {/* Schedule Interview Dialog */}
      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Schedule Interview</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Interview Type</Label>
              <Select value={interviewForm.interview_type} onValueChange={v => setInterviewForm(f => ({ ...f, interview_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{INTERVIEW_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Date & Time</Label><Input type="datetime-local" value={interviewForm.interview_date} onChange={e => setInterviewForm(f => ({ ...f, interview_date: e.target.value }))} /></div>
            <div><Label>Interviewer Name</Label><Input value={interviewForm.interviewer_name} onChange={e => setInterviewForm(f => ({ ...f, interviewer_name: e.target.value }))} /></div>
            <Button onClick={handleScheduleInterview} disabled={!interviewForm.interview_date || createInterview.isPending} className="w-full">
              {createInterview.isPending ? 'Scheduling...' : 'Schedule Interview'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

const InterviewCard: React.FC<{ interview: HRInterview; onUpdate: (id: string, vals: Record<string, any>) => void }> = ({ interview, onUpdate }) => {
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState(interview.feedback || '');

  const statusColors: Record<string, string> = {
    scheduled: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    cancelled: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
    no_show: 'bg-muted text-muted-foreground',
  };

  return (
    <Card className="border border-border/40">
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-medium text-xs text-foreground">
              {INTERVIEW_TYPES.find(t => t.value === interview.interview_type)?.label || interview.interview_type}
            </p>
            {interview.interviewer_name && <p className="text-[10px] text-muted-foreground">by {interview.interviewer_name}</p>}
            {interview.interview_date && <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1"><Clock className="h-2.5 w-2.5" />{format(parseISO(interview.interview_date), 'dd MMM yyyy, hh:mm a')}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map(i => (
                <button key={i} onClick={() => onUpdate(interview.id, { rating: i })} className="p-0">
                  <Star className={cn('w-3 h-3', i <= (interview.rating || 0) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30')} />
                </button>
              ))}
            </div>
            <Select value={interview.status} onValueChange={v => onUpdate(interview.id, { status: v })}>
              <SelectTrigger className="h-6 text-[10px] w-24"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="no_show">No Show</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-2">
          <Button size="sm" variant="ghost" className="h-6 text-[10px]" onClick={() => setShowFeedback(!showFeedback)}>
            <MessageSquare className="w-2.5 h-2.5 mr-1" />{showFeedback ? 'Close' : interview.feedback ? 'View Feedback' : 'Add Feedback'}
          </Button>
        </div>
        {showFeedback && (
          <div className="mt-2 space-y-2">
            <Textarea value={feedback} onChange={e => setFeedback(e.target.value)} rows={2} className="text-xs" placeholder="Interview feedback..." />
            <Button size="sm" className="h-6 text-[10px]" onClick={() => { onUpdate(interview.id, { feedback }); setShowFeedback(false); }}>Save Feedback</Button>
          </div>
        )}
        {!showFeedback && interview.feedback && (
          <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">{interview.feedback}</p>
        )}
      </CardContent>
    </Card>
  );
};

export default CandidateDetailSheet;
