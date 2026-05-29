import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { usePortal, RegisterPayload } from '@/contexts/SupportPortalContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Building2, Eye, EyeOff, CheckCircle2, Search, Plus, ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { toast } from 'sonner';

type CompanyHit = { id: string; name: string; code?: string | null; city?: string | null; status: string };
type RegStep = 'account' | 'company' | 'done';

const SupportPortalLogin: React.FC = () => {
  const { tenant, loading, slug, user, login, register, invoke } = usePortal();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'login' | 'register'>('login');

  // login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // register
  const [step, setStep] = useState<RegStep>('account');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyMode, setCompanyMode] = useState<'join' | 'create'>('join');
  // join
  const [companySearch, setCompanySearch] = useState('');
  const [companyHits, setCompanyHits] = useState<CompanyHit[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<CompanyHit | null>(null);
  const [companyCode, setCompanyCode] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  // create
  const [newCo, setNewCo] = useState({
    name: '', industry: '', website: '', gst_number: '',
    email: '', phone: '', address: '', city: '', state: '', country: '',
  });

  useEffect(() => {
    if (tab !== 'register' || step !== 'company' || companyMode !== 'join') return;
    const handle = setTimeout(async () => {
      try {
        const res = await invoke('companies_search', { search: companySearch });
        setCompanyHits(res.companies || []);
      } catch { /* ignore */ }
    }, 250);
    return () => clearTimeout(handle);
  }, [companySearch, tab, step, companyMode, invoke]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (!tenant) return (
    <div className="min-h-screen flex items-center justify-center text-center p-8">
      <div className="space-y-2">
        <Building2 className="h-12 w-12 mx-auto text-muted-foreground" />
        <h1 className="text-xl font-bold">Company not found</h1>
      </div>
    </div>
  );
  if (user && step !== 'done') return <Navigate to={`/support/${slug}/dashboard`} replace />;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const result = await login(email.trim(), password);
    setSubmitting(false);
    if (result.ok) navigate(`/support/${slug}/dashboard`);
    else toast.error(result.error || 'Failed');
  };

  const goNext = () => {
    if (step === 'account') {
      if (!fullName.trim() || !email.trim() || password.length < 8) {
        toast.error('Please fill name, email and a password of 8+ characters');
        return;
      }
      setStep('company');
    }
  };

  const submitRegister = async () => {
    if (submitting) return;
    if (companyMode === 'join' && !selectedCompany) {
      toast.error('Please pick a company to join'); return;
    }
    if (companyMode === 'create' && !newCo.name.trim()) {
      toast.error('Company name is required'); return;
    }
    setSubmitting(true);
    const payload: RegisterPayload = {
      email: email.trim(),
      password,
      full_name: fullName.trim(),
      phone: phone.trim() || undefined,
      company_mode: companyMode,
      ...(companyMode === 'join'
        ? { company_id: selectedCompany!.id, company_code: companyCode.trim() || undefined, employee_id: employeeId.trim() || undefined }
        : { new_company: newCo }),
    };
    const result = await register(payload);
    setSubmitting(false);
    if (result.ok) setStep('done');
    else toast.error(result.error || 'Registration failed');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-200 flex flex-col items-center justify-center p-4">
      <div className="mb-6"><Logo variant="full" className="h-10" /></div>
      <Card className="w-full max-w-2xl shadow-xl">
        <CardHeader className="text-center space-y-3">
          {tenant.logo_url
            ? <img src={tenant.logo_url} alt={tenant.name} className="h-14 max-w-[180px] mx-auto object-contain" />
            : <div className="h-12 w-12 mx-auto rounded bg-primary text-primary-foreground flex items-center justify-center text-lg font-bold">{tenant.name[0]}</div>}
          <div>
            <CardTitle className="text-xl">{tenant.name}</CardTitle>
            <p className="text-sm text-muted-foreground">Customer Support Portal</p>
          </div>
        </CardHeader>
        <CardContent>
          {step === 'done' ? (
            <div className="text-center space-y-4 py-6">
              <Clock className="h-14 w-14 mx-auto text-amber-500" />
              <h2 className="text-xl font-semibold">Registration submitted</h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Your account has been created and your company membership is <strong>pending approval</strong>.
                You'll be able to raise tickets once the admin approves your registration. We'll email you when access is granted.
              </p>
              <Button onClick={() => navigate(`/support/${slug}/dashboard`)}>Continue to Portal</Button>
            </div>
          ) : (
            <Tabs value={tab} onValueChange={(v) => { setTab(v as any); setStep('account'); }}>
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="login">Sign In</TabsTrigger>
                <TabsTrigger value="register">Register</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="mt-4">
                <form onSubmit={handleLogin} className="space-y-4 max-w-md mx-auto">
                  <div>
                    <Label>Email</Label>
                    <Input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" />
                  </div>
                  <div>
                    <Label>Password</Label>
                    <div className="relative">
                      <Input required type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} className="pr-10" />
                      <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full px-3" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Sign In
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register" className="mt-4 space-y-4">
                {/* Stepper */}
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <div className={`flex items-center gap-1 ${step === 'account' ? 'text-primary font-medium' : ''}`}>
                    <span className={`h-5 w-5 rounded-full grid place-items-center ${step === 'account' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>1</span>
                    Account
                  </div>
                  <div className="h-px w-8 bg-border" />
                  <div className={`flex items-center gap-1 ${step === 'company' ? 'text-primary font-medium' : ''}`}>
                    <span className={`h-5 w-5 rounded-full grid place-items-center ${step === 'company' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>2</span>
                    Company
                  </div>
                </div>

                {step === 'account' && (
                  <div className="space-y-3 max-w-md mx-auto">
                    <div>
                      <Label>Full Name</Label>
                      <Input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="John Doe" />
                    </div>
                    <div>
                      <Label>Email</Label>
                      <Input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" />
                    </div>
                    <div>
                      <Label>Phone (optional)</Label>
                      <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91…" />
                    </div>
                    <div>
                      <Label>Password</Label>
                      <div className="relative">
                        <Input required type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} minLength={8} placeholder="At least 8 characters" className="pr-10" />
                        <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full px-3" onClick={() => setShowPassword(!showPassword)}>
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                    <Button type="button" className="w-full" onClick={goNext}>
                      Next <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                )}

                {step === 'company' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setCompanyMode('join')}
                        className={`border rounded-lg p-3 text-left transition ${companyMode === 'join' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}`}
                      >
                        <div className="flex items-center gap-2 font-medium"><Search className="h-4 w-4" /> Join existing company</div>
                        <p className="text-xs text-muted-foreground mt-1">My company is already registered.</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompanyMode('create')}
                        className={`border rounded-lg p-3 text-left transition ${companyMode === 'create' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}`}
                      >
                        <div className="flex items-center gap-2 font-medium"><Plus className="h-4 w-4" /> Register new company</div>
                        <p className="text-xs text-muted-foreground mt-1">Onboard my organization.</p>
                      </button>
                    </div>

                    {companyMode === 'join' ? (
                      <div className="space-y-3">
                        <div>
                          <Label>Search company</Label>
                          <Input value={companySearch} onChange={e => { setCompanySearch(e.target.value); setSelectedCompany(null); }} placeholder="Start typing your company name…" />
                        </div>
                        <div className="max-h-44 overflow-y-auto border rounded">
                          {companyHits.length === 0 ? (
                            <div className="p-3 text-sm text-muted-foreground text-center">No companies found</div>
                          ) : companyHits.map(c => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setSelectedCompany(c)}
                              className={`w-full text-left p-2 hover:bg-muted/50 border-b last:border-b-0 ${selectedCompany?.id === c.id ? 'bg-primary/10' : ''}`}
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className="font-medium text-sm">{c.name}</div>
                                  <div className="text-xs text-muted-foreground">{c.city || '—'}{c.code ? ` · ${c.code}` : ''}</div>
                                </div>
                                {selectedCompany?.id === c.id && <CheckCircle2 className="h-4 w-4 text-primary" />}
                              </div>
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label>Company Code (optional)</Label>
                            <Input value={companyCode} onChange={e => setCompanyCode(e.target.value)} placeholder="e.g. ACME-001" />
                          </div>
                          <div>
                            <Label>Employee ID (optional)</Label>
                            <Input value={employeeId} onChange={e => setEmployeeId(e.target.value)} placeholder="EMP1234" />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                          <Label>Company Name *</Label>
                          <Input required value={newCo.name} onChange={e => setNewCo({ ...newCo, name: e.target.value })} />
                        </div>
                        <div>
                          <Label>Industry</Label>
                          <Input value={newCo.industry} onChange={e => setNewCo({ ...newCo, industry: e.target.value })} />
                        </div>
                        <div>
                          <Label>Website</Label>
                          <Input value={newCo.website} onChange={e => setNewCo({ ...newCo, website: e.target.value })} placeholder="https://" />
                        </div>
                        <div>
                          <Label>GST Number</Label>
                          <Input value={newCo.gst_number} onChange={e => setNewCo({ ...newCo, gst_number: e.target.value })} />
                        </div>
                        <div>
                          <Label>Company Phone</Label>
                          <Input value={newCo.phone} onChange={e => setNewCo({ ...newCo, phone: e.target.value })} />
                        </div>
                        <div className="col-span-2">
                          <Label>Company Email</Label>
                          <Input type="email" value={newCo.email} onChange={e => setNewCo({ ...newCo, email: e.target.value })} />
                        </div>
                        <div className="col-span-2">
                          <Label>Address</Label>
                          <Textarea rows={2} value={newCo.address} onChange={e => setNewCo({ ...newCo, address: e.target.value })} />
                        </div>
                        <div>
                          <Label>City</Label>
                          <Input value={newCo.city} onChange={e => setNewCo({ ...newCo, city: e.target.value })} />
                        </div>
                        <div>
                          <Label>State</Label>
                          <Input value={newCo.state} onChange={e => setNewCo({ ...newCo, state: e.target.value })} />
                        </div>
                        <div className="col-span-2">
                          <Label>Country</Label>
                          <Input value={newCo.country} onChange={e => setNewCo({ ...newCo, country: e.target.value })} />
                        </div>
                      </div>
                    )}

                    <div className="rounded bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                      Your registration will be reviewed by the Service Desk team. You can sign in immediately, but ticket creation unlocks after approval.
                    </div>

                    <div className="flex gap-2">
                      <Button type="button" variant="outline" onClick={() => setStep('account')}>
                        <ArrowLeft className="h-4 w-4 mr-2" /> Back
                      </Button>
                      <Button type="button" className="flex-1" onClick={submitRegister} disabled={submitting}>
                        {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        Create Account
                      </Button>
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SupportPortalLogin;
