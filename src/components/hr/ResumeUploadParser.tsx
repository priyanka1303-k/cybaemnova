import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Upload, FileText, Loader2, CheckCircle2, AlertCircle, Linkedin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useHRCandidates, CANDIDATE_SOURCES } from '@/hooks/useHRModule';
import { useToast } from '@/hooks/use-toast';

interface ResumeParseResult {
  full_name?: string;
  email?: string;
  phone?: string;
  skills?: string;
  experience_years?: number;
  present_company?: string;
  present_role?: string;
  education?: string;
  location?: string;
  notice_period?: string;
  expected_salary?: number;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobOpeningId: string;
  jobTitle: string;
}

type Mode = 'upload' | 'linkedin';

const ResumeUploadParser: React.FC<Props> = ({ open, onOpenChange, jobOpeningId, jobTitle }) => {
  const { create } = useHRCandidates(jobOpeningId);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<Mode>('upload');
  const [step, setStep] = useState<'input' | 'parsing' | 'preview'>('input');
  const [file, setFile] = useState<File | null>(null);
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [parsed, setParsed] = useState<ResumeParseResult>({});
  const [form, setForm] = useState<Record<string, any>>({});
  const [resumeFileUrl, setResumeFileUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setStep('input');
    setFile(null);
    setLinkedinUrl('');
    setParsed({});
    setForm({});
    setResumeFileUrl(null);
    setSaving(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!validTypes.includes(f.type)) {
        toast({ title: 'Invalid file type', description: 'Please upload PDF, DOC, or DOCX files.', variant: 'destructive' });
        return;
      }
      if (f.size > 10 * 1024 * 1024) {
        toast({ title: 'File too large', description: 'Maximum file size is 10MB.', variant: 'destructive' });
        return;
      }
      setFile(f);
    }
  };

  const extractTextFromFile = async (file: File): Promise<string> => {
    // For PDF and text-based extraction, read as text
    // This is a simplified approach - for production, use a proper parser
    const text = await file.text();
    // Clean up binary content for PDFs
    if (file.type === 'application/pdf') {
      // Extract readable text segments from PDF
      const matches = text.match(/\(([^)]+)\)/g);
      if (matches) {
        return matches.map(m => m.slice(1, -1)).join(' ');
      }
      return text.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim();
    }
    return text.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim();
  };

  const handleParseResume = async () => {
    if (!file) return;
    setStep('parsing');

    try {
      // Upload file to storage
      const ext = file.name.split('.').pop();
      const filePath = `${jobOpeningId}/${Date.now()}_${file.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('hr-resumes')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('hr-resumes').getPublicUrl(filePath);
      // For private buckets, generate a signed URL instead
      const { data: signedData } = await supabase.storage.from('hr-resumes').createSignedUrl(filePath, 3600 * 24 * 365);
      setResumeFileUrl(signedData?.signedUrl || urlData.publicUrl);

      // Extract text
      const text = await extractTextFromFile(file);

      // Call AI parse function
      const { data, error } = await supabase.functions.invoke('parse-resume', {
        body: { resumeText: text },
      });

      if (error) throw error;

      const result = data?.parsed || {};
      setParsed(result);
      setForm({
        full_name: result.full_name || '',
        email: result.email || '',
        phone: result.phone || '',
        skills: result.skills || '',
        experience_years: result.experience_years || '',
        present_company: result.present_company || '',
        present_role: result.present_role || '',
        education: result.education || '',
        location: result.location || '',
        notice_period: result.notice_period || '',
        expected_salary: result.expected_salary || '',
        source: 'direct',
      });
      setStep('preview');
    } catch (err: any) {
      console.error('Resume parse error:', err);
      toast({ title: 'Parse failed', description: err.message || 'Failed to parse resume', variant: 'destructive' });
      setStep('input');
    }
  };

  const handleParseLinkedIn = async () => {
    if (!linkedinUrl.trim()) return;
    if (!linkedinUrl.includes('linkedin.com')) {
      toast({ title: 'Invalid URL', description: 'Please enter a valid LinkedIn profile URL.', variant: 'destructive' });
      return;
    }
    setStep('parsing');

    try {
      const { data, error } = await supabase.functions.invoke('parse-linkedin', {
        body: { linkedinUrl: linkedinUrl.trim() },
      });

      if (error) throw error;

      const result = data?.parsed || {};
      setParsed(result);
      setForm({
        full_name: result.full_name || '',
        email: result.email || '',
        phone: result.phone || '',
        skills: result.skills || '',
        experience_years: result.experience_years || '',
        present_company: result.present_company || '',
        present_role: result.present_role || '',
        education: result.education || '',
        location: result.location || '',
        notice_period: '',
        expected_salary: '',
        source: 'linkedin',
        linkedin_url: linkedinUrl.trim(),
      });
      setStep('preview');
    } catch (err: any) {
      console.error('LinkedIn parse error:', err);
      toast({ title: 'Parse failed', description: err.message || 'Failed to parse LinkedIn profile', variant: 'destructive' });
      setStep('input');
    }
  };

  const handleSave = async () => {
    if (!form.full_name?.trim()) {
      toast({ title: 'Name required', description: 'Candidate full name is required.', variant: 'destructive' });
      return;
    }
    setSaving(true);

    try {
      create.mutate({
        full_name: form.full_name.trim(),
        email: form.email || null,
        phone: form.phone || null,
        present_company: form.present_company || null,
        present_role: form.present_role || null,
        experience_years: form.experience_years ? +form.experience_years : null,
        expected_salary: form.expected_salary ? +form.expected_salary : null,
        source: form.source || 'direct',
        job_opening_id: jobOpeningId,
        recruitment_status: 'application_received',
        resume_url: resumeFileUrl || null,
        // These columns were just added
        skills: form.skills || null,
        education: form.education || null,
        location: form.location || null,
        linkedin_url: form.linkedin_url || null,
        notice_period: form.notice_period || null,
        parsed_resume_data: parsed || null,
      } as any, {
        onSuccess: () => {
          toast({ title: 'Candidate added', description: `${form.full_name} has been added successfully.` });
          reset();
          onOpenChange(false);
        },
        onError: (err: any) => {
          toast({ title: 'Save failed', description: err.message, variant: 'destructive' });
          setSaving(false);
        },
      });
    } catch (err: any) {
      toast({ title: 'Save failed', description: err.message, variant: 'destructive' });
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base">
            {mode === 'upload' ? 'Upload Resume' : 'Import from LinkedIn'}
          </DialogTitle>
          <p className="text-xs text-muted-foreground">For: {jobTitle}</p>
        </DialogHeader>

        {/* Mode Tabs */}
        {step === 'input' && (
          <div className="flex gap-2 mb-2">
            <Button size="sm" variant={mode === 'upload' ? 'default' : 'outline'} onClick={() => setMode('upload')}>
              <Upload className="w-3.5 h-3.5 mr-1" />Resume Upload
            </Button>
            <Button size="sm" variant={mode === 'linkedin' ? 'default' : 'outline'} onClick={() => setMode('linkedin')}>
              <Linkedin className="w-3.5 h-3.5 mr-1" />LinkedIn Import
            </Button>
          </div>
        )}

        {/* Input Step */}
        {step === 'input' && mode === 'upload' && (
          <div className="space-y-4">
            <div
              className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault();
                const f = e.dataTransfer.files[0];
                if (f) setFile(f);
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileSelect}
                className="hidden"
              />
              {file ? (
                <div className="flex items-center justify-center gap-2">
                  <FileText className="w-6 h-6 text-primary" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{file.name}</p>
                    <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">Drag & drop resume or click to browse</p>
                  <p className="text-xs text-muted-foreground mt-1">Supports PDF, DOC, DOCX (max 10MB)</p>
                </>
              )}
            </div>
            <Button onClick={handleParseResume} disabled={!file} className="w-full">
              <FileText className="w-4 h-4 mr-2" />Parse Resume with AI
            </Button>
          </div>
        )}

        {step === 'input' && mode === 'linkedin' && (
          <div className="space-y-4">
            <div>
              <Label>LinkedIn Profile URL</Label>
              <Input
                value={linkedinUrl}
                onChange={e => setLinkedinUrl(e.target.value)}
                placeholder="https://www.linkedin.com/in/username"
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Paste the full LinkedIn profile URL to extract candidate information
              </p>
            </div>
            <Button onClick={handleParseLinkedIn} disabled={!linkedinUrl.trim()} className="w-full">
              <Linkedin className="w-4 h-4 mr-2" />Extract Profile Data
            </Button>
          </div>
        )}

        {/* Parsing Step */}
        {step === 'parsing' && (
          <div className="py-12 text-center">
            <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">
              {mode === 'upload' ? 'Parsing resume with AI...' : 'Analyzing LinkedIn profile...'}
            </p>
            <p className="text-xs text-muted-foreground mt-1">This may take a few seconds</p>
          </div>
        )}

        {/* Preview Step */}
        {step === 'preview' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium text-foreground">Data extracted — review and save</span>
            </div>

            <div className="space-y-2.5">
              <div>
                <Label className="text-xs">Full Name *</Label>
                <Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label className="text-xs">Email</Label><Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
                <div><Label className="text-xs">Phone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label className="text-xs">Current Company</Label><Input value={form.present_company} onChange={e => setForm(f => ({ ...f, present_company: e.target.value }))} /></div>
                <div><Label className="text-xs">Current Role</Label><Input value={form.present_role} onChange={e => setForm(f => ({ ...f, present_role: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label className="text-xs">Experience (years)</Label><Input type="number" value={form.experience_years} onChange={e => setForm(f => ({ ...f, experience_years: e.target.value }))} /></div>
                <div><Label className="text-xs">Expected Salary</Label><Input type="number" value={form.expected_salary} onChange={e => setForm(f => ({ ...f, expected_salary: e.target.value }))} /></div>
              </div>
              <div>
                <Label className="text-xs">Skills</Label>
                <Input value={form.skills} onChange={e => setForm(f => ({ ...f, skills: e.target.value }))} placeholder="React, Node.js, SQL..." />
              </div>
              <div>
                <Label className="text-xs">Education</Label>
                <Input value={form.education} onChange={e => setForm(f => ({ ...f, education: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label className="text-xs">Location</Label><Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
                <div><Label className="text-xs">Notice Period</Label><Input value={form.notice_period} onChange={e => setForm(f => ({ ...f, notice_period: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label className="text-xs">Source</Label>
                  <Select value={form.source} onValueChange={v => setForm(f => ({ ...f, source: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CANDIDATE_SOURCES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {form.linkedin_url && (
                  <div><Label className="text-xs">LinkedIn</Label><Input value={form.linkedin_url} readOnly className="text-xs" /></div>
                )}
              </div>
              {resumeFileUrl && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Resume file attached</span>
                  <Badge variant="outline" className="text-[9px]">Uploaded</Badge>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <Button onClick={handleSave} disabled={saving || !form.full_name?.trim()} className="flex-1">
                {saving ? 'Saving...' : 'Save Candidate'}
              </Button>
              <Button variant="ghost" onClick={() => { reset(); onOpenChange(false); }}>Cancel</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ResumeUploadParser;
