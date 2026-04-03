import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ClipboardCheck, Plus, FileText, CheckCircle2, Clock, Users, UserPlus,
  Shield, Upload, Trash2, Calendar,
} from 'lucide-react';
import { useHRCandidates, useHROnboarding, useHREmployees, HRCandidate, ONBOARDING_DEFAULT_TASKS } from '@/hooks/useHRModule';
import { useOnboardingDocuments, DOCUMENT_TYPES } from '@/hooks/useOnboardingDocuments';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

const EnhancedOnboardingModule: React.FC = () => {
  const { data: candidates = [], update: updateCandidate } = useHRCandidates();
  const { data: employees = [], create: createEmployee } = useHREmployees();
  const [tab, setTab] = useState('pending');

  const onboardingCandidates = candidates.filter(c =>
    ['offer_accepted', 'onboarding_in_progress', 'onboarding_completed'].includes(c.recruitment_status)
  );

  const pendingOnboarding = onboardingCandidates.filter(c =>
    ['offer_accepted', 'onboarding_in_progress'].includes(c.recruitment_status)
  );
  const completedOnboarding = onboardingCandidates.filter(c =>
    c.recruitment_status === 'onboarding_completed'
  );

  const handleConvertToEmployee = (candidate: HRCandidate) => {
    createEmployee.mutate({
      candidate_id: candidate.id,
      full_name: candidate.full_name,
      email: candidate.email,
      phone: candidate.phone,
      department: candidate.job_opening?.department || null,
      designation: candidate.job_opening?.title || candidate.present_role || null,
      joining_date: candidate.joining_date || new Date().toISOString(),
      salary: candidate.offer_amount || null,
      employment_status: 'active',
    }, {
      onSuccess: () => {
        updateCandidate.mutate({ id: candidate.id, recruitment_status: 'onboarding_completed' });
      },
    });
  };

  return (
    <div className="space-y-4 mt-4">
      {/* Dashboard Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Pending Onboarding', value: pendingOnboarding.length, icon: Clock, color: 'text-amber-600' },
          { label: 'In Progress', value: onboardingCandidates.filter(c => c.recruitment_status === 'onboarding_in_progress').length, icon: Users, color: 'text-blue-600' },
          { label: 'Completed', value: completedOnboarding.length, icon: CheckCircle2, color: 'text-green-600' },
          { label: 'New Employees', value: employees.filter(e => e.employment_status === 'active').length, icon: UserPlus, color: 'text-primary' },
        ].map(s => (
          <Card key={s.label} className="border border-border/50">
            <CardContent className="p-3 flex items-center gap-3">
              <div className={cn('p-2 rounded-lg bg-muted', s.color)}><s.icon className="w-4 h-4" /></div>
              <div>
                <p className="text-xl font-bold text-foreground">{s.value}</p>
                <p className="text-[10px] text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-8">
          <TabsTrigger value="pending" className="text-xs px-3">Pending ({pendingOnboarding.length})</TabsTrigger>
          <TabsTrigger value="completed" className="text-xs px-3">Completed ({completedOnboarding.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          {pendingOnboarding.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground text-sm">No candidates pending onboarding.</CardContent></Card>
          ) : (
            <div className="space-y-3">
              {pendingOnboarding.map(c => (
                <OnboardingCandidateCard
                  key={c.id}
                  candidate={c}
                  onConvertToEmployee={handleConvertToEmployee}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed">
          {completedOnboarding.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground text-sm">No completed onboardings.</CardContent></Card>
          ) : (
            <div className="space-y-2">
              {completedOnboarding.map(c => (
                <Card key={c.id} className="border border-border/40">
                  <CardContent className="p-3 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm text-foreground">{c.full_name}</p>
                      <p className="text-xs text-muted-foreground">{c.job_opening?.title} • {c.job_opening?.department}</p>
                    </div>
                    <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 text-[10px]">
                      <CheckCircle2 className="w-3 h-3 mr-1" />Completed
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

const OnboardingCandidateCard: React.FC<{
  candidate: HRCandidate;
  onConvertToEmployee: (c: HRCandidate) => void;
}> = ({ candidate, onConvertToEmployee }) => {
  const { data: tasks = [], createDefaults, toggleTask } = useHROnboarding(candidate.id);
  const { data: documents = [], create: addDoc, verify: verifyDoc, remove: removeDoc } = useOnboardingDocuments(candidate.id);
  const { update: updateCandidate } = useHRCandidates();
  const [showDocForm, setShowDocForm] = useState(false);
  const [docForm, setDocForm] = useState({ document_type: 'id_proof', document_name: '' });

  const completedTasks = tasks.filter(t => t.is_completed).length;
  const taskProgress = tasks.length ? (completedTasks / tasks.length) * 100 : 0;
  const verifiedDocs = documents.filter(d => d.is_verified).length;
  const docProgress = documents.length ? (verifiedDocs / documents.length) * 100 : 0;

  const isFullyOnboarded = taskProgress === 100 && documents.length > 0 && docProgress === 100;

  const handleStartOnboarding = () => {
    createDefaults.mutate(candidate.id);
    updateCandidate.mutate({ id: candidate.id, recruitment_status: 'onboarding_in_progress' });
  };

  const handleAddDoc = () => {
    if (!docForm.document_name) return;
    addDoc.mutate({
      candidate_id: candidate.id,
      ...docForm,
    }, {
      onSuccess: () => {
        setShowDocForm(false);
        setDocForm({ document_type: 'id_proof', document_name: '' });
      },
    });
  };

  return (
    <Card className="border border-border/50">
      <CardContent className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-sm text-foreground">{candidate.full_name}</p>
            <p className="text-xs text-muted-foreground">
              {candidate.job_opening?.title} • {candidate.job_opening?.department || '—'}
              {candidate.joining_date && ` • Joining: ${format(parseISO(candidate.joining_date), 'dd MMM yyyy')}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {candidate.recruitment_status === 'offer_accepted' && tasks.length === 0 && (
              <Button size="sm" onClick={handleStartOnboarding}>
                <ClipboardCheck className="w-3 h-3 mr-1" />Start Onboarding
              </Button>
            )}
            {isFullyOnboarded && (
              <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => onConvertToEmployee(candidate)}>
                <UserPlus className="w-3 h-3 mr-1" />Convert to Employee
              </Button>
            )}
          </div>
        </div>

        {/* Checklist */}
        {tasks.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-semibold text-foreground flex items-center gap-1">
                <ClipboardCheck className="w-3 h-3" />Checklist ({completedTasks}/{tasks.length})
              </h5>
              <span className="text-[10px] text-muted-foreground">{Math.round(taskProgress)}%</span>
            </div>
            <Progress value={taskProgress} className="h-1.5" />
            <div className="grid grid-cols-2 gap-1">
              {tasks.map(t => (
                <label key={t.id} className="flex items-center gap-2 text-xs cursor-pointer p-1 rounded hover:bg-muted/50">
                  <Checkbox checked={t.is_completed} onCheckedChange={checked => toggleTask.mutate({ id: t.id, completed: !!checked })} />
                  <span className={cn(t.is_completed && 'line-through text-muted-foreground')}>{t.task_name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Documents */}
        {tasks.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-semibold text-foreground flex items-center gap-1">
                <FileText className="w-3 h-3" />Documents ({verifiedDocs}/{documents.length})
              </h5>
              <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => setShowDocForm(true)}>
                <Plus className="w-2.5 h-2.5 mr-1" />Add Document
              </Button>
            </div>
            {documents.length > 0 && <Progress value={docProgress} className="h-1.5" />}
            <div className="space-y-1">
              {documents.map(doc => (
                <div key={doc.id} className="flex items-center justify-between p-2 rounded-md bg-muted/30 border border-border/30">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3 h-3 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{doc.document_name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {DOCUMENT_TYPES.find(d => d.value === doc.document_type)?.label || doc.document_type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      className={cn('h-6 text-[10px]', doc.is_verified ? 'text-green-600' : 'text-amber-600')}
                      onClick={() => verifyDoc.mutate({ id: doc.id, verified: !doc.is_verified })}
                    >
                      {doc.is_verified ? <><Shield className="w-3 h-3 mr-1" />Verified</> : 'Verify'}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive" onClick={() => removeDoc.mutate(doc.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Document Dialog */}
            <Dialog open={showDocForm} onOpenChange={setShowDocForm}>
              <DialogContent className="max-w-sm">
                <DialogHeader><DialogTitle>Add Document</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <div><Label>Document Type</Label>
                    <Select value={docForm.document_type} onValueChange={v => setDocForm(f => ({ ...f, document_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{DOCUMENT_TYPES.map(d => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Document Name *</Label><Input value={docForm.document_name} onChange={e => setDocForm(f => ({ ...f, document_name: e.target.value }))} placeholder="e.g., Aadhaar Card" /></div>
                  <Button onClick={handleAddDoc} disabled={!docForm.document_name} className="w-full">Add Document</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default EnhancedOnboardingModule;
