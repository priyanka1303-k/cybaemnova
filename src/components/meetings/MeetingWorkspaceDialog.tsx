import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Trash2, Plus, Check, FileText, Paperclip, Users, ListChecks, Target, NotebookPen } from 'lucide-react';
import { useCreateMeeting, useUpdateMeeting, useMeetingParticipants, useMeetingNotes, useMeetingMOM, useMeetingActions, useMeetingAttachments } from '@/hooks/useMeetingWorkspace';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  meeting?: any;
  entityType?: string;
  entityId?: string;
  entityName?: string;
}

const MEETING_TYPES = ['call','video','in-person','demo','review'];
const OBJECTIVES = ['Requirement discussion','Demo','Proposal review','Escalation','Quarterly review','Technical discussion','Other'];
const CONCLUSIONS = ['Proposal approved','Revision required','Budget pending','Technical clarification pending','Follow-up needed'];
const MOM_TYPES = [
  { value: 'discussion', label: 'Discussion' },
  { value: 'decision', label: 'Decision' },
  { value: 'risk', label: 'Risk' },
  { value: 'concern', label: 'Concern' },
  { value: 'commitment', label: 'Commitment' },
];

const MeetingWorkspaceDialog: React.FC<Props> = ({ open, onOpenChange, meeting, entityType, entityId, entityName }) => {
  const create = useCreateMeeting();
  const update = useUpdateMeeting();
  const [meetingId, setMeetingId] = useState<string | undefined>(meeting?.id);
  const [form, setForm] = useState<any>({
    title: '', meeting_type: 'call', objective: '', agenda: '',
    start_time: '', end_time: '', location: '', description: '',
    conclusion: '', follow_up_needed: false, status: 'scheduled',
  });

  useEffect(() => {
    if (meeting) {
      setMeetingId(meeting.id);
      setForm({
        title: meeting.title || '',
        meeting_type: meeting.meeting_type || 'call',
        objective: meeting.objective || '',
        agenda: meeting.agenda || '',
        start_time: meeting.start_time?.slice(0, 16) || '',
        end_time: meeting.end_time?.slice(0, 16) || '',
        location: meeting.location || '',
        description: meeting.description || '',
        conclusion: meeting.conclusion || '',
        follow_up_needed: !!meeting.follow_up_needed,
        status: meeting.status || 'scheduled',
      });
    } else {
      setMeetingId(undefined);
      setForm({ title: '', meeting_type: 'call', objective: '', agenda: '', start_time: '', end_time: '', location: '', description: '', conclusion: '', follow_up_needed: false, status: 'scheduled' });
    }
  }, [meeting, open]);

  const save = async () => {
    const payload: any = {
      title: form.title,
      meeting_type: form.meeting_type,
      objective: form.objective || null,
      agenda: form.agenda || null,
      start_time: form.start_time ? new Date(form.start_time).toISOString() : new Date().toISOString(),
      end_time: form.end_time ? new Date(form.end_time).toISOString() : null,
      location: form.location || null,
      description: form.description || null,
      conclusion: form.conclusion || null,
      follow_up_needed: form.follow_up_needed,
      status: form.status,
      entity_type: entityType || null,
      entity_id: entityId || null,
    };
    if (meetingId) {
      update.mutate({ id: meetingId, ...payload });
    } else {
      const m: any = await create.mutateAsync(payload);
      setMeetingId(m.id);
    }
  };

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <NotebookPen className="w-5 h-5" />
            {meetingId ? 'Meeting Workspace' : 'New Meeting'}
            {entityName && <Badge variant="secondary">{entityName}</Badge>}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="overview">
          <TabsList className="grid w-full grid-cols-7">
            <TabsTrigger value="overview"><Target className="w-3 h-3 mr-1" />Overview</TabsTrigger>
            <TabsTrigger value="agenda"><FileText className="w-3 h-3 mr-1" />Agenda</TabsTrigger>
            <TabsTrigger value="participants" disabled={!meetingId}><Users className="w-3 h-3 mr-1" />People</TabsTrigger>
            <TabsTrigger value="notes" disabled={!meetingId}>Notes</TabsTrigger>
            <TabsTrigger value="mom" disabled={!meetingId}>MOM</TabsTrigger>
            <TabsTrigger value="actions" disabled={!meetingId}><ListChecks className="w-3 h-3 mr-1" />Actions</TabsTrigger>
            <TabsTrigger value="files" disabled={!meetingId}><Paperclip className="w-3 h-3 mr-1" />Files</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-3 mt-4">
            <div>
              <Label>Title *</Label>
              <Input value={form.title} onChange={(e) => set('title', e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Type</Label>
                <Select value={form.meeting_type} onValueChange={(v) => set('meeting_type', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{MEETING_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => set('status', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Start</Label>
                <Input type="datetime-local" value={form.start_time} onChange={(e) => set('start_time', e.target.value)} />
              </div>
              <div>
                <Label>End</Label>
                <Input type="datetime-local" value={form.end_time} onChange={(e) => set('end_time', e.target.value)} />
              </div>
              <div className="col-span-2">
                <Label>Location / Link</Label>
                <Input value={form.location} onChange={(e) => set('location', e.target.value)} />
              </div>
              <div className="col-span-2">
                <Label>Objective</Label>
                <Select value={form.objective} onValueChange={(v) => set('objective', v)}>
                  <SelectTrigger><SelectValue placeholder="Choose objective" /></SelectTrigger>
                  <SelectContent>{OBJECTIVES.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>Conclusion</Label>
                <Select value={form.conclusion} onValueChange={(v) => set('conclusion', v)}>
                  <SelectTrigger><SelectValue placeholder="Choose conclusion" /></SelectTrigger>
                  <SelectContent>{CONCLUSIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={save} className="w-full">{meetingId ? 'Update' : 'Create Meeting & Continue'}</Button>
          </TabsContent>

          <TabsContent value="agenda" className="mt-4 space-y-3">
            <Label>Agenda</Label>
            <Textarea rows={10} value={form.agenda} onChange={(e) => set('agenda', e.target.value)} placeholder="One agenda item per line…" />
            <Button onClick={save} size="sm">Save Agenda</Button>
          </TabsContent>

          <TabsContent value="participants" className="mt-4"><ParticipantsTab meetingId={meetingId!} /></TabsContent>
          <TabsContent value="notes" className="mt-4"><NotesTab meetingId={meetingId!} /></TabsContent>
          <TabsContent value="mom" className="mt-4"><MOMTab meetingId={meetingId!} /></TabsContent>
          <TabsContent value="actions" className="mt-4"><ActionsTab meetingId={meetingId!} /></TabsContent>
          <TabsContent value="files" className="mt-4"><AttachmentsTab meetingId={meetingId!} /></TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

const ParticipantsTab: React.FC<{ meetingId: string }> = ({ meetingId }) => {
  const { items, create, remove } = useMeetingParticipants(meetingId);
  const [p, setP] = useState<any>({ participant_type: 'internal', name: '', role: '', company: '', email: '', phone: '' });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Select value={p.participant_type} onValueChange={(v) => setP({ ...p, participant_type: v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="internal">Internal</SelectItem>
            <SelectItem value="client">Client</SelectItem>
            <SelectItem value="vendor">Vendor</SelectItem>
            <SelectItem value="external">External</SelectItem>
          </SelectContent>
        </Select>
        <Input placeholder="Name *" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
        <Input placeholder="Role" value={p.role} onChange={(e) => setP({ ...p, role: e.target.value })} />
        <Input placeholder="Company" value={p.company} onChange={(e) => setP({ ...p, company: e.target.value })} />
        <Input placeholder="Email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} />
        <Input placeholder="Phone" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} />
      </div>
      <Button size="sm" disabled={!p.name} onClick={() => { create(p); setP({ ...p, name: '', role: '', company: '', email: '', phone: '' }); }}>
        <Plus className="w-3 h-3 mr-1" />Add Participant
      </Button>
      <div className="space-y-2">
        {items.map((i: any) => (
          <div key={i.id} className="flex items-center justify-between border rounded-md p-2 text-sm">
            <div>
              <div className="font-medium">{i.name} <Badge variant="outline" className="ml-1 text-xs">{i.participant_type}</Badge></div>
              <div className="text-xs text-muted-foreground">{[i.role, i.company, i.email, i.phone].filter(Boolean).join(' • ')}</div>
            </div>
            <Button size="icon" variant="ghost" onClick={() => remove(i.id)}><Trash2 className="w-3 h-3" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
};

const NotesTab: React.FC<{ meetingId: string }> = ({ meetingId }) => {
  const { items, create, remove } = useMeetingNotes(meetingId);
  const [content, setContent] = useState('');
  return (
    <div className="space-y-3">
      <Textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Add discussion notes…" />
      <Button size="sm" disabled={!content} onClick={() => { create({ content }); setContent(''); }}><Plus className="w-3 h-3 mr-1" />Add Note</Button>
      <div className="space-y-2">
        {items.map((n: any) => (
          <div key={n.id} className="border rounded-md p-2 text-sm flex justify-between gap-2">
            <div><div>{n.content}</div><div className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString()}</div></div>
            <Button size="icon" variant="ghost" onClick={() => remove(n.id)}><Trash2 className="w-3 h-3" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
};

const MOMTab: React.FC<{ meetingId: string }> = ({ meetingId }) => {
  const { items, create, remove } = useMeetingMOM(meetingId);
  const [m, setM] = useState({ point_type: 'discussion', content: '' });
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Select value={m.point_type} onValueChange={(v) => setM({ ...m, point_type: v })}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>{MOM_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
        </Select>
        <Input value={m.content} onChange={(e) => setM({ ...m, content: e.target.value })} placeholder="MOM point…" />
        <Button size="sm" disabled={!m.content} onClick={() => { create(m); setM({ ...m, content: '' }); }}>Add</Button>
      </div>
      <div className="space-y-2">
        {items.map((i: any) => (
          <div key={i.id} className="border rounded-md p-2 text-sm flex justify-between">
            <div><Badge variant="outline" className="mr-2">{i.point_type}</Badge>{i.content}</div>
            <Button size="icon" variant="ghost" onClick={() => remove(i.id)}><Trash2 className="w-3 h-3" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
};

const ActionsTab: React.FC<{ meetingId: string }> = ({ meetingId }) => {
  const { items, create, update, remove } = useMeetingActions(meetingId);
  const [a, setA] = useState<any>({ title: '', priority: 'medium', due_date: '', status: 'open' });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Input placeholder="Action title" value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} />
        <Input type="date" value={a.due_date} onChange={(e) => setA({ ...a, due_date: e.target.value })} />
        <Select value={a.priority} onValueChange={(v) => setA({ ...a, priority: v })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low</SelectItem><SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem><SelectItem value="urgent">Urgent</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" disabled={!a.title} onClick={() => { create({ ...a, due_date: a.due_date || null }); setA({ title: '', priority: 'medium', due_date: '', status: 'open' }); }}>
          <Plus className="w-3 h-3 mr-1" />Add Action
        </Button>
      </div>
      <div className="space-y-2">
        {items.map((i: any) => (
          <div key={i.id} className="border rounded-md p-2 text-sm flex justify-between items-center gap-2">
            <div className="flex-1">
              <div className="font-medium">{i.title}</div>
              <div className="text-xs text-muted-foreground flex gap-2">
                <Badge variant="outline">{i.priority}</Badge>
                <Badge>{i.status}</Badge>
                {i.due_date && <span>Due {i.due_date}</span>}
              </div>
            </div>
            {i.status !== 'completed' && (
              <Button size="icon" variant="ghost" onClick={() => update({ id: i.id, status: 'completed', completed_at: new Date().toISOString() })}>
                <Check className="w-3 h-3" />
              </Button>
            )}
            <Button size="icon" variant="ghost" onClick={() => remove(i.id)}><Trash2 className="w-3 h-3" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
};

const AttachmentsTab: React.FC<{ meetingId: string }> = ({ meetingId }) => {
  const { items, create, remove } = useMeetingAttachments(meetingId);
  const [f, setF] = useState({ file_name: '', file_url: '' });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Input placeholder="File name" value={f.file_name} onChange={(e) => setF({ ...f, file_name: e.target.value })} />
        <Input placeholder="URL" value={f.file_url} onChange={(e) => setF({ ...f, file_url: e.target.value })} />
      </div>
      <Button size="sm" disabled={!f.file_name || !f.file_url} onClick={() => { create(f); setF({ file_name: '', file_url: '' }); }}>
        <Plus className="w-3 h-3 mr-1" />Link Attachment
      </Button>
      <div className="space-y-2">
        {items.map((i: any) => (
          <div key={i.id} className="border rounded-md p-2 text-sm flex justify-between">
            <a href={i.file_url} target="_blank" rel="noreferrer" className="text-primary underline">{i.file_name}</a>
            <Button size="icon" variant="ghost" onClick={() => remove(i.id)}><Trash2 className="w-3 h-3" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MeetingWorkspaceDialog;
