import React, { useMemo, useState } from 'react';
import {
  useHRRoles, useHRQuestions, useUpsertRole, useDeleteRole,
  useUpsertQuestion, useDeleteQuestion, useReorderQuestions,
  HRRole, HRQuestion, QuestionType,
} from '@/hooks/useHRQuestionnaire';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Trash2, Pencil, GripVertical, ChevronUp, ChevronDown, Settings2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'text', label: 'Short text' },
  { value: 'textarea', label: 'Long text' },
  { value: 'select', label: 'Dropdown' },
  { value: 'multiselect', label: 'Multiple choice' },
];

const QuestionnaireBuilder: React.FC = () => {
  const { data: roles = [], isLoading } = useHRRoles();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedRole = roles.find(r => r.id === selectedId) || roles[0];

  React.useEffect(() => {
    if (!selectedId && roles[0]) setSelectedId(roles[0].id);
  }, [roles, selectedId]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
      <RolesPanel
        roles={roles}
        loading={isLoading}
        selectedId={selectedRole?.id}
        onSelect={setSelectedId}
      />
      {selectedRole ? (
        <QuestionsPanel role={selectedRole} />
      ) : (
        <Card><CardContent className="p-10 text-center text-sm text-muted-foreground">Create a role to start building the questionnaire.</CardContent></Card>
      )}
    </div>
  );
};

/* ---------- Roles list panel ---------- */
const RolesPanel: React.FC<{
  roles: HRRole[]; loading: boolean; selectedId?: string; onSelect: (id: string) => void;
}> = ({ roles, loading, selectedId, onSelect }) => {
  const upsert = useUpsertRole();
  const remove = useDeleteRole();
  const [editing, setEditing] = useState<HRRole | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <Card className="h-fit">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-sm">Roles</CardTitle>
        <Button size="sm" variant="outline" className="gap-1.5 h-8" onClick={() => { setEditing(null); setOpen(true); }}>
          <Plus className="h-3.5 w-3.5" /> Add
        </Button>
      </CardHeader>
      <CardContent className="p-2 space-y-1 max-h-[70vh] overflow-y-auto">
        {loading && <div className="text-xs text-muted-foreground p-2">Loading…</div>}
        {!loading && roles.length === 0 && <div className="text-xs text-muted-foreground p-2">No roles yet.</div>}
        {roles.map(r => (
          <div
            key={r.id}
            onClick={() => onSelect(r.id)}
            className={cn(
              'group flex items-center justify-between rounded-md px-2.5 py-2 cursor-pointer text-sm border border-transparent',
              selectedId === r.id ? 'bg-primary/5 border-primary/20' : 'hover:bg-muted/50'
            )}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 truncate">
                <span className="truncate font-medium">{r.name}</span>
                {r.status === 'inactive' && <Badge variant="secondary" className="text-[9px]">Off</Badge>}
                {r.is_default && <Badge variant="outline" className="text-[9px]">Default</Badge>}
              </div>
            </div>
            <div className="opacity-0 group-hover:opacity-100 flex gap-0.5">
              <Button size="icon" variant="ghost" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); setEditing(r); setOpen(true); }}>
                <Pencil className="h-3 w-3" />
              </Button>
              <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={(e) => {
                e.stopPropagation();
                if (confirm(`Delete role "${r.name}"? Its questions will also be removed.`)) remove.mutate(r.id);
              }}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))}
      </CardContent>

      <RoleDialog open={open} onOpenChange={setOpen} initial={editing} onSave={(vals) => upsert.mutate(vals, { onSuccess: () => setOpen(false) })} />
    </Card>
  );
};

const RoleDialog: React.FC<{
  open: boolean; onOpenChange: (o: boolean) => void;
  initial: HRRole | null;
  onSave: (vals: Partial<HRRole> & { id?: string }) => void;
}> = ({ open, onOpenChange, initial, onSave }) => {
  const [form, setForm] = useState({ name: '', description: '', status: 'active' as 'active' | 'inactive' });
  React.useEffect(() => {
    setForm(initial
      ? { name: initial.name, description: initial.description || '', status: initial.status }
      : { name: '', description: '', status: 'active' });
  }, [initial, open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{initial ? 'Edit role' : 'Add role'}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Role name</Label>
            <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Software Developer" />
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex items-center justify-between rounded-md border px-3 py-2">
            <div className="text-sm">Active</div>
            <Switch checked={form.status === 'active'} onCheckedChange={(v) => setForm({ ...form, status: v ? 'active' : 'inactive' })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!form.name.trim()} onClick={() => onSave({ id: initial?.id, ...form })}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/* ---------- Questions panel ---------- */
const QuestionsPanel: React.FC<{ role: HRRole }> = ({ role }) => {
  const { data: questions = [], isLoading } = useHRQuestions(role.id);
  const reorder = useReorderQuestions();
  const upsert = useUpsertQuestion();
  const remove = useDeleteQuestion();
  const [editing, setEditing] = useState<HRQuestion | null>(null);
  const [open, setOpen] = useState(false);

  const grouped = useMemo(() => {
    const m = new Map<string, HRQuestion[]>();
    questions.forEach(q => {
      const k = q.section || 'Assessment';
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(q);
    });
    return Array.from(m.entries());
  }, [questions]);

  const move = (q: HRQuestion, dir: -1 | 1) => {
    const sorted = [...questions].sort((a, b) => a.sort_order - b.sort_order);
    const idx = sorted.findIndex(x => x.id === q.id);
    const swap = sorted[idx + dir];
    if (!swap) return;
    reorder.mutate({
      role_id: role.id,
      ordered: [
        { id: q.id, sort_order: swap.sort_order },
        { id: swap.id, sort_order: q.sort_order },
      ],
    });
  };

  return (
    <Card>
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-primary" />
            Questions for {role.name}
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">Candidates applying for this role will see these questions in order.</p>
        </div>
        <Button size="sm" className="gap-1.5" onClick={() => { setEditing(null); setOpen(true); }}>
          <Plus className="h-3.5 w-3.5" /> Add question
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">
        {isLoading && <div className="text-sm text-muted-foreground">Loading…</div>}
        {!isLoading && questions.length === 0 && (
          <div className="text-sm text-muted-foreground border border-dashed rounded-md p-8 text-center">
            No questions yet. Add the first one to start building the {role.name} questionnaire.
          </div>
        )}
        {grouped.map(([section, qs]) => (
          <div key={section} className="space-y-2">
            <div className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">{section}</div>
            <div className="space-y-2">
              {qs.map(q => (
                <div key={q.id} className={cn(
                  'flex items-start gap-2 rounded-md border p-3',
                  !q.enabled && 'opacity-60'
                )}>
                  <GripVertical className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium">{q.question_text}</span>
                      <Badge variant="outline" className="text-[10px]">{QUESTION_TYPES.find(t => t.value === q.type)?.label || q.type}</Badge>
                      {q.is_required && <Badge variant="secondary" className="text-[10px]">Required</Badge>}
                      {!q.enabled && <Badge variant="outline" className="text-[10px]">Disabled</Badge>}
                    </div>
                    {(q.type === 'select' || q.type === 'multiselect') && q.options?.length > 0 && (
                      <div className="mt-1 text-xs text-muted-foreground truncate">Options: {q.options.join(' · ')}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(q, -1)}><ChevronUp className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(q, 1)}><ChevronDown className="h-3.5 w-3.5" /></Button>
                    <Switch className="mx-1" checked={q.enabled} onCheckedChange={(v) => upsert.mutate({ id: q.id, role_id: role.id, enabled: v } as any)} />
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditing(q); setOpen(true); }}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => {
                      if (confirm('Delete this question?')) remove.mutate({ id: q.id, role_id: role.id });
                    }}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </CardContent>

      <QuestionDialog
        open={open}
        onOpenChange={setOpen}
        initial={editing}
        roleId={role.id}
        nextOrder={(questions.at(-1)?.sort_order ?? 0) + 1}
        onSave={(vals) => upsert.mutate(vals, { onSuccess: () => setOpen(false) })}
      />
    </Card>
  );
};

const QuestionDialog: React.FC<{
  open: boolean; onOpenChange: (o: boolean) => void;
  initial: HRQuestion | null; roleId: string; nextOrder: number;
  onSave: (vals: Partial<HRQuestion> & { role_id: string; id?: string }) => void;
}> = ({ open, onOpenChange, initial, roleId, nextOrder, onSave }) => {
  const [form, setForm] = useState({
    section: 'Assessment',
    question_text: '',
    type: 'textarea' as QuestionType,
    is_required: false,
    enabled: true,
    placeholder: '',
    options: '',
    min_length: 0,
  });

  React.useEffect(() => {
    if (initial) {
      setForm({
        section: initial.section || 'Assessment',
        question_text: initial.question_text,
        type: initial.type,
        is_required: initial.is_required,
        enabled: initial.enabled,
        placeholder: initial.placeholder || '',
        options: (initial.options || []).join('\n'),
        min_length: initial.min_length || 0,
      });
    } else {
      setForm({ section: 'Assessment', question_text: '', type: 'textarea', is_required: false, enabled: true, placeholder: '', options: '', min_length: 0 });
    }
  }, [initial, open]);

  const showOptions = form.type === 'select' || form.type === 'multiselect';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{initial ? 'Edit question' : 'Add question'}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Section</Label>
              <Input value={form.section} onChange={e => setForm({ ...form, section: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.type} onValueChange={(v: QuestionType) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {QUESTION_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Question</Label>
            <Textarea rows={2} value={form.question_text} onChange={e => setForm({ ...form, question_text: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Placeholder / hint</Label>
            <Input value={form.placeholder} onChange={e => setForm({ ...form, placeholder: e.target.value })} />
          </div>
          {showOptions && (
            <div className="space-y-1.5">
              <Label>Options (one per line)</Label>
              <Textarea rows={4} value={form.options} onChange={e => setForm({ ...form, options: e.target.value })} placeholder={"Option A\nOption B"} />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Min length</Label>
              <Input type="number" value={form.min_length} onChange={e => setForm({ ...form, min_length: Number(e.target.value) })} />
            </div>
            <div className="flex items-end gap-4">
              <label className="flex items-center gap-2 text-sm"><Switch checked={form.is_required} onCheckedChange={(v) => setForm({ ...form, is_required: v })} /> Required</label>
              <label className="flex items-center gap-2 text-sm"><Switch checked={form.enabled} onCheckedChange={(v) => setForm({ ...form, enabled: v })} /> Enabled</label>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={!form.question_text.trim()}
            onClick={() => onSave({
              id: initial?.id,
              role_id: roleId,
              section: form.section,
              question_text: form.question_text.trim(),
              type: form.type,
              is_required: form.is_required,
              enabled: form.enabled,
              placeholder: form.placeholder || null,
              options: showOptions ? form.options.split('\n').map(s => s.trim()).filter(Boolean) : [],
              min_length: form.min_length,
              sort_order: initial?.sort_order ?? nextOrder,
            } as any)}
          >Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default QuestionnaireBuilder;
