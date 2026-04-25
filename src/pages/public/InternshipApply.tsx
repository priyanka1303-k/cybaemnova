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
import { CheckCircle2, GraduationCap, Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type Question = {
  key: string;
  label: string;
  type?: "text" | "textarea";
  required?: boolean;
  placeholder?: string;
};

const DEFAULT_QUESTIONS: Question[] = [
  { key: "why_intern", label: "Why do you want to intern with us?", type: "textarea", required: true, placeholder: "Tell us what excites you about this opportunity" },
  { key: "skills", label: "What are your top 3 technical or professional skills?", type: "textarea", required: true },
  { key: "projects", label: "Briefly describe a project you are proud of", type: "textarea", required: true },
  { key: "availability", label: "When can you start and for how many months are you available?", type: "text", required: true, placeholder: "e.g. June 2026, 6 months" },
  { key: "linkedin", label: "LinkedIn / Portfolio URL (optional)", type: "text" },
];

const STORAGE_KEY = (tenantId: string) => `apply_internship_draft_${tenantId}`;

const InternshipApply: React.FC = () => {
  const params = useParams();
  const [search] = useSearchParams();
  const tenantId = (params.tenantId || search.get("t") || "").trim();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const [settings, setSettings] = useState<{
    title: string;
    description: string;
    questions: Question[];
    enabled: boolean;
  }>({
    title: "Internship Application",
    description: "Apply for our internship program",
    questions: DEFAULT_QUESTIONS,
    enabled: true,
  });

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    college: "",
    degree: "",
    role: "",
  });
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Load settings
  useEffect(() => {
    if (!tenantId) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const { data } = await supabase
          .from("hr_application_settings" as any)
          .select("*")
          .eq("tenant_id", tenantId)
          .eq("form_slug", "internship")
          .maybeSingle();
        if (data) {
          const d: any = data;
          const qs = Array.isArray(d.questions) && d.questions.length > 0 ? d.questions : DEFAULT_QUESTIONS;
          setSettings({
            title: d.title || "Internship Application",
            description: d.description || "",
            questions: qs,
            enabled: d.enabled !== false,
          });
        }
      } catch (e) {
        // ignore — defaults will render
      } finally {
        setLoading(false);
      }
    })();
  }, [tenantId]);

  // Restore autosave
  useEffect(() => {
    if (!tenantId) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY(tenantId));
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.form) setForm((f) => ({ ...f, ...saved.form }));
        if (saved.answers) setAnswers((a) => ({ ...a, ...saved.answers }));
      }
    } catch {}
  }, [tenantId]);

  // Autosave
  useEffect(() => {
    if (!tenantId || done) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY(tenantId), JSON.stringify({ form, answers }));
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [form, answers, tenantId, done]);

  const totalFields = useMemo(() => {
    const required = ["full_name", "email", "phone", "college", "degree", "role"];
    const reqQ = settings.questions.filter((q) => q.required).map((q) => `q_${q.key}`);
    return [...required, ...reqQ];
  }, [settings.questions]);

  const filledCount = useMemo(() => {
    let n = 0;
    if (form.full_name.trim()) n++;
    if (form.email.trim()) n++;
    if (form.phone.trim()) n++;
    if (form.college.trim()) n++;
    if (form.degree.trim()) n++;
    if (form.role.trim()) n++;
    settings.questions.forEach((q) => {
      if (q.required && (answers[q.key] || "").trim()) n++;
    });
    return n;
  }, [form, answers, settings.questions]);

  const progress = totalFields.length === 0 ? 0 : Math.round((filledCount / totalFields.length) * 100);

  const validate = () => {
    if (form.full_name.trim().length < 2) return "Please enter your full name";
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(form.email)) return "Please enter a valid email";
    if (form.phone.replace(/\D/g, "").length < 7) return "Please enter a valid phone number";
    if (!form.college.trim()) return "Please enter your college / university";
    if (!form.degree.trim()) return "Please enter your degree";
    if (!form.role.trim()) return "Please enter the role you are applying for";
    for (const q of settings.questions) {
      if (q.required && !(answers[q.key] || "").trim()) {
        return `Please answer: ${q.label}`;
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) {
      toast({ title: "Incomplete", description: err, variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const answersPayload = settings.questions.map((q) => ({
        question_key: q.key,
        question_label: q.label,
        answer: answers[q.key] || "",
      }));
      const { data, error } = await supabase.rpc("submit_public_application" as any, {
        p_tenant_id: tenantId,
        p_form_slug: "internship",
        p_full_name: form.full_name,
        p_email: form.email,
        p_phone: form.phone,
        p_college: form.college,
        p_degree: form.degree,
        p_role: form.role,
        p_answers: answersPayload,
      });
      if (error) throw error;
      // Best-effort confirmation email (non-blocking)
      try {
        await supabase.functions.invoke("send-application-confirmation", {
          body: {
            tenant_id: tenantId,
            application_id: data,
            email: form.email,
            name: form.full_name,
          },
        });
      } catch {}
      try { localStorage.removeItem(STORAGE_KEY(tenantId)); } catch {}
      setDone(true);
    } catch (e: any) {
      toast({ title: "Submission failed", description: e.message || "Please try again", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (!tenantId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background to-muted">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-3">
            <h1 className="text-xl font-semibold">Invalid application link</h1>
            <p className="text-sm text-muted-foreground">This application link is missing a company identifier. Please use the original link shared with you.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!settings.enabled) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background to-muted">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-3">
            <h1 className="text-xl font-semibold">Applications are closed</h1>
            <p className="text-sm text-muted-foreground">We are not accepting applications at this time. Please check back later.</p>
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
              Thank you for applying. Our HR team will review your application and reach out to you on{" "}
              <span className="text-foreground font-medium">{form.email}</span> within a few business days.
            </p>
            <Badge variant="secondary" className="mx-auto">Reference saved</Badge>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-background">
      <div className="max-w-3xl mx-auto px-4 py-10 md:py-14">
        {/* Header */}
        <div className="mb-8 text-center space-y-3">
          <Badge variant="outline" className="gap-1.5 border-primary/30 text-primary">
            <Sparkles className="h-3 w-3" /> Hiring Now
          </Badge>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight flex items-center justify-center gap-2">
            <GraduationCap className="h-8 w-8 text-primary" />
            {settings.title}
          </h1>
          {settings.description && (
            <p className="text-muted-foreground max-w-xl mx-auto">{settings.description}</p>
          )}
        </div>

        {/* Progress */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Progress</span>
            <span className="font-medium text-foreground">{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Personal Details</CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-4">
              <Field label="Full Name *" value={form.full_name} onChange={(v) => setForm({ ...form, full_name: v })} />
              <Field label="Email *" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
              <Field label="Phone *" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
              <Field label="College / University *" value={form.college} onChange={(v) => setForm({ ...form, college: v })} />
              <Field label="Degree / Course *" value={form.degree} onChange={(v) => setForm({ ...form, degree: v })} placeholder="e.g. B.Tech CSE" />
              <Field label="Role Applying For *" value={form.role} onChange={(v) => setForm({ ...form, role: v })} placeholder="e.g. Software Intern" />
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Assessment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {settings.questions.map((q) => (
                <div key={q.key} className="space-y-2">
                  <Label className="text-sm">{q.label}{q.required && " *"}</Label>
                  {q.type === "textarea" ? (
                    <Textarea
                      value={answers[q.key] || ""}
                      onChange={(e) => setAnswers({ ...answers, [q.key]: e.target.value })}
                      placeholder={q.placeholder}
                      rows={4}
                    />
                  ) : (
                    <Input
                      value={answers[q.key] || ""}
                      onChange={(e) => setAnswers({ ...answers, [q.key]: e.target.value })}
                      placeholder={q.placeholder}
                    />
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="flex items-center justify-between gap-4 pt-2">
            <p className="text-xs text-muted-foreground">Your progress is saved automatically on this device.</p>
            <Button type="submit" disabled={submitting} size="lg" className="min-w-[160px]">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit Application"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

const Field: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}> = ({ label, value, onChange, type = "text", placeholder }) => (
  <div className="space-y-2">
    <Label className="text-sm">{label}</Label>
    <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
  </div>
);

export default InternshipApply;
