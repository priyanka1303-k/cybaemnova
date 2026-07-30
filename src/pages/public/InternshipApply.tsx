import React, { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckCircle2, GraduationCap, Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { usePublicRoles, usePublicQuestions, usePublicBranding, HRQuestion } from "@/hooks/useHRQuestionnaire";

const STORAGE_KEY = (tenantId: string) => `apply_internship_draft_${tenantId}`;

const InternshipApply: React.FC = () => {
  const params = useParams();
  const [search] = useSearchParams();
  const tenantId = (params.tenantId || search.get("t") || "").trim();
  const { toast } = useToast();

  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const [settings, setSettings] = useState<{ title: string; description: string; enabled: boolean }>({
    title: "Application Form",
    description: "Apply for an opening with us",
    enabled: true,
  });
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const [form, setForm] = useState({
    full_name: "", email: "", phone: "", college: "", degree: "",
  });
  const [roleId, setRoleId] = useState<string>("");
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  const { data: roles = [], isLoading: rolesLoading } = usePublicRoles(tenantId);
  const { data: questions = [], isLoading: questionsLoading } = usePublicQuestions(roleId);
  const { data: branding } = usePublicBranding(tenantId);

  const primary = branding?.primary_color || "#6366F1";
  const accent = branding?.accent_color || "#8B5CF6";
  const fontFamily = branding?.font_family || "Inter, sans-serif";

  const selectedRole = roles.find(r => r.id === roleId);

  // Load settings (title/desc/enabled)
  useEffect(() => {
    if (!tenantId) { setSettingsLoaded(true); return; }
    (async () => {
      try {
        const { data } = await supabase
          .from("hr_application_settings" as any)
          .select("title,description,enabled")
          .eq("tenant_id", tenantId)
          .eq("form_slug", "internship")
          .maybeSingle();
        if (data) {
          const d: any = data;
          setSettings({
            title: d.title || "Application Form",
            description: d.description || "",
            enabled: d.enabled !== false,
          });
        }
      } catch {} finally { setSettingsLoaded(true); }
    })();
  }, [tenantId]);

  // Restore draft
  useEffect(() => {
    if (!tenantId) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY(tenantId));
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.form) setForm(f => ({ ...f, ...saved.form }));
        if (saved.roleId) setRoleId(saved.roleId);
        if (saved.answers) setAnswers(saved.answers);
      }
    } catch {}
  }, [tenantId]);

  // Autosave
  useEffect(() => {
    if (!tenantId || done) return;
    const t = setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY(tenantId), JSON.stringify({ form, roleId, answers })); } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [form, roleId, answers, tenantId, done]);

  // Progress
  const progress = useMemo(() => {
    const required: Array<boolean> = [
      !!form.full_name.trim(), !!form.email.trim(), !!form.phone.trim(),
      !!form.college.trim(), !!form.degree.trim(), !!roleId,
    ];
    questions.filter(q => q.is_required).forEach(q => {
      const v = answers[q.question_key];
      required.push(Array.isArray(v) ? v.length > 0 : !!(v || "").toString().trim());
    });
    const filled = required.filter(Boolean).length;
    return required.length === 0 ? 0 : Math.round((filled / required.length) * 100);
  }, [form, roleId, answers, questions]);

  const sections = useMemo(() => {
    const m = new Map<string, HRQuestion[]>();
    questions.forEach(q => {
      const k = q.section || "Assessment";
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(q);
    });
    return Array.from(m.entries());
  }, [questions]);

  const validate = (): string | null => {
    if (form.full_name.trim().length < 2) return "Please enter your full name";
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(form.email)) return "Please enter a valid email";
    if (form.phone.replace(/\D/g, "").length < 7) return "Please enter a valid phone number";
    if (!form.college.trim()) return "Please enter your college / university";
    if (!form.degree.trim()) return "Please enter your degree";
    if (!roleId) return "Please select the role you are applying for";
    for (const q of questions) {
      const v = answers[q.question_key];
      const isEmpty = Array.isArray(v) ? v.length === 0 : !(v || "").toString().trim();
      if (q.is_required && isEmpty) return `Please answer: ${q.question_text}`;
      if (!isEmpty && q.min_length && (v as string).toString().trim().length < q.min_length) {
        return `"${q.question_text}" must be at least ${q.min_length} characters`;
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) { toast({ title: "Incomplete", description: err, variant: "destructive" }); return; }
    setSubmitting(true);
    try {
      const answersPayload = questions.map(q => ({
        question_key: q.question_key,
        question_label: q.question_text,
        answer: Array.isArray(answers[q.question_key])
          ? (answers[q.question_key] as string[]).join(", ")
          : (answers[q.question_key] || "").toString(),
      }));
      const { data, error } = await supabase.rpc("submit_public_application" as any, {
        p_tenant_id: tenantId,
        p_form_slug: "internship",
        p_full_name: form.full_name,
        p_email: form.email,
        p_phone: form.phone,
        p_college: form.college,
        p_degree: form.degree,
        p_role: selectedRole?.name || "",
        p_answers: answersPayload,
        p_role_id: roleId,
      });
      if (error) throw error;
      const applicationId = data as unknown as string;

      // Upload resume if provided
      if (resumeFile && applicationId) {
        try {
          setUploadingResume(true);
          const ext = resumeFile.name.split('.').pop() || 'pdf';
          const path = `${tenantId}/${applicationId}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from('applicant-resumes')
            .upload(path, resumeFile, { upsert: true, contentType: resumeFile.type });
          if (!upErr) {
            // applicant-resumes is a private bucket: store the storage reference,
            // staff resolve it to a short-lived signed URL when viewing.
            await supabase.rpc('attach_application_resume' as any, {
              p_application_id: applicationId,
              p_resume_url: `applicant-resumes/${path}`,
            });
          }
        } catch {} finally { setUploadingResume(false); }
      }

      try {
        await supabase.functions.invoke("send-application-confirmation", {
          body: { tenant_id: tenantId, application_id: applicationId, email: form.email, name: form.full_name },
        });
      } catch {}
      // Fire-and-forget AI scoring
      try {
        supabase.functions.invoke("score-application", { body: { application_id: applicationId } });
      } catch {}
      try { localStorage.removeItem(STORAGE_KEY(tenantId)); } catch {}
      setDone(true);
    } catch (e: any) {
      toast({ title: "Submission failed", description: e.message || "Please try again", variant: "destructive" });
    } finally { setSubmitting(false); }
  };

  if (!tenantId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background to-muted">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-3">
            <h1 className="text-xl font-semibold">Invalid application link</h1>
            <p className="text-sm text-muted-foreground">This application link is missing a company identifier.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!settingsLoaded || rolesLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  if (!settings.enabled) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background to-muted">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-3">
            <h1 className="text-xl font-semibold">Applications are closed</h1>
            <p className="text-sm text-muted-foreground">We are not accepting applications at this time.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-primary/5 via-background to-background">
        <Card className="max-w-lg w-full border-primary/20 shadow-xl">
          <CardContent className="p-10 text-center space-y-5">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold">Application Received!</h1>
            <p className="text-muted-foreground">
              Thank you for applying for <span className="text-foreground font-medium">{selectedRole?.name}</span>. Our HR team will review your application and reach out on{" "}
              <a href="mailto:hr@cybaemtech.com" className="text-foreground font-medium underline">hr@cybaemtech.com</a>.
            </p>
            <Badge variant="secondary" className="mx-auto">Reference saved</Badge>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen"
      style={{
        fontFamily,
        background: `linear-gradient(135deg, ${primary}10 0%, hsl(var(--background)) 50%, ${accent}10 100%)`,
      }}
    >
      {branding?.banner_url && (
        <div className="w-full h-40 md:h-56 bg-cover bg-center" style={{ backgroundImage: `url(${branding.banner_url})` }} />
      )}
      <div className="max-w-3xl mx-auto px-4 py-10 md:py-14">
        <div className="mb-8 text-center space-y-3">
          {branding?.logo_url && (
            <img src={branding.logo_url} alt={branding.company_name || "Logo"} className="h-14 mx-auto object-contain" />
          )}
          {branding?.company_name && (
            <div className="text-sm font-semibold tracking-wide" style={{ color: primary }}>{branding.company_name}</div>
          )}
          <Badge variant="outline" className="gap-1.5" style={{ borderColor: `${primary}50`, color: primary }}>
            <Sparkles className="h-3 w-3" /> Hiring Now
          </Badge>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight flex items-center justify-center gap-2">
            <GraduationCap className="h-8 w-8" style={{ color: primary }} />
            {branding?.title || settings.title}
          </h1>
          {(branding?.tagline || branding?.description || settings.description) && (
            <p className="text-muted-foreground max-w-xl mx-auto">{branding?.tagline || branding?.description || settings.description}</p>
          )}
        </div>

        <div className="mb-6">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Progress</span><span className="font-medium text-foreground">{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="border-border/60">
            <CardHeader className="pb-3"><CardTitle className="text-base">Personal Details</CardTitle></CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-4">
              <Field label="Full Name *" value={form.full_name} onChange={(v) => setForm({ ...form, full_name: v })} />
              <Field label="Email *" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
              <Field label="Phone *" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
              <Field label="College / University *" value={form.college} onChange={(v) => setForm({ ...form, college: v })} />
              <Field label="Degree / Course *" value={form.degree} onChange={(v) => setForm({ ...form, degree: v })} placeholder="e.g. B.Tech CSE" />
              <div className="space-y-2">
                <Label className="text-sm">Role Applying For *</Label>
                <Select value={roleId} onValueChange={setRoleId}>
                  <SelectTrigger><SelectValue placeholder="Select a role" /></SelectTrigger>
                  <SelectContent>
                    {roles.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label className="text-sm">Resume / CV (PDF, DOC, DOCX — max 5 MB)</Label>
                <Input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    if (f && f.size > 5 * 1024 * 1024) {
                      toast({ title: "File too large", description: "Resume must be under 5 MB", variant: "destructive" });
                      return;
                    }
                    setResumeFile(f);
                  }}
                />
                {resumeFile && (
                  <p className="text-xs text-muted-foreground">Selected: {resumeFile.name} ({Math.round(resumeFile.size / 1024)} KB)</p>
                )}
              </div>
            </CardContent>
          </Card>

          {roleId && (
            questionsLoading ? (
              <Card><CardContent className="p-6 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading questions…</CardContent></Card>
            ) : questions.length === 0 ? (
              <Card><CardContent className="p-6 text-sm text-muted-foreground text-center">No additional questions for this role. You can submit your application now.</CardContent></Card>
            ) : (
              sections.map(([sectionName, sectionQs]) => (
                <Card key={sectionName} className="border-border/60">
                  <CardHeader className="pb-3"><CardTitle className="text-base">{sectionName}</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    {sectionQs.map(q => <QuestionField key={q.id} q={q} value={answers[q.question_key]} onChange={(v) => setAnswers(a => ({ ...a, [q.question_key]: v }))} />)}
                  </CardContent>
                </Card>
              ))
            )
          )}

          <div className="flex items-center justify-between gap-4 pt-2">
            <p className="text-xs text-muted-foreground">Your progress is saved automatically on this device.</p>
            <Button type="submit" disabled={submitting || uploadingResume || !roleId} size="lg" className="min-w-[160px]">
              {submitting || uploadingResume ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit Application"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

const QuestionField: React.FC<{
  q: HRQuestion;
  value: string | string[] | undefined;
  onChange: (v: string | string[]) => void;
}> = ({ q, value, onChange }) => {
  const label = (
    <Label className="text-sm">{q.question_text}{q.is_required && " *"}</Label>
  );
  if (q.type === "textarea") {
    return (
      <div className="space-y-2">{label}
        <Textarea rows={4} value={(value as string) || ""} onChange={(e) => onChange(e.target.value)} placeholder={q.placeholder || ""} />
      </div>
    );
  }
  if (q.type === "select") {
    return (
      <div className="space-y-2">{label}
        <Select value={(value as string) || ""} onValueChange={onChange}>
          <SelectTrigger><SelectValue placeholder={q.placeholder || "Select an option"} /></SelectTrigger>
          <SelectContent>
            {(q.options || []).map(opt => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    );
  }
  if (q.type === "multiselect") {
    const arr = Array.isArray(value) ? value : [];
    return (
      <div className="space-y-2">{label}
        <div className="grid sm:grid-cols-2 gap-2">
          {(q.options || []).map(opt => {
            const checked = arr.includes(opt);
            return (
              <label key={opt} className="flex items-center gap-2 text-sm border rounded-md px-3 py-2 cursor-pointer hover:bg-muted/40">
                <Checkbox checked={checked} onCheckedChange={(v) => {
                  if (v) onChange([...arr, opt]);
                  else onChange(arr.filter(o => o !== opt));
                }} />
                <span>{opt}</span>
              </label>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2">{label}
      <Input value={(value as string) || ""} onChange={(e) => onChange(e.target.value)} placeholder={q.placeholder || ""} />
    </div>
  );
};

const Field: React.FC<{ label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; }> = ({ label, value, onChange, type = "text", placeholder }) => (
  <div className="space-y-2">
    <Label className="text-sm">{label}</Label>
    <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
  </div>
);

export default InternshipApply;
