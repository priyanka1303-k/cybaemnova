import React, { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Building2, Eye, EyeOff } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { toast } from 'sonner';

const SupportPortalLogin: React.FC = () => {
  const { tenant, loading, slug, user, login, register } = usePortal();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (!tenant) return (
    <div className="min-h-screen flex items-center justify-center text-center p-8">
      <div className="space-y-2">
        <Building2 className="h-12 w-12 mx-auto text-muted-foreground" />
        <h1 className="text-xl font-bold">Company not found</h1>
      </div>
    </div>
  );
  if (user) return <Navigate to={`/support/${slug}/dashboard`} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const result = tab === 'login'
      ? await login(email.trim(), password)
      : await register({ email: email.trim(), password, full_name: fullName.trim(), phone: phone.trim() || undefined });
    setSubmitting(false);
    if (result.ok) navigate(`/support/${slug}/dashboard`);
    else toast.error(result.error || 'Failed');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-200 flex flex-col items-center justify-center p-4">
      <div className="mb-6">
        <Logo variant="full" className="h-10" />
      </div>
      <Card className="w-full max-w-md shadow-xl">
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
          <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <TabsContent value="register" className="space-y-3 mt-0">
                <div>
                  <Label>Full Name</Label>
                  <Input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="John Doe" />
                </div>
                <div>
                  <Label>Phone (optional)</Label>
                  <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91…" />
                </div>
              </TabsContent>
              <div>
                <Label>Email</Label>
                <Input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" />
              </div>
              <div>
                <Label>Password</Label>
                <div className="relative">
                  <Input required type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} minLength={8} placeholder="At least 8 characters" className="pr-10" />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {tab === 'login' ? 'Sign In' : 'Create Account'}
              </Button>
              <p className="text-xs text-center text-muted-foreground">
                {tab === 'login'
                  ? <>Don't have an account? <button type="button" className="text-primary underline" onClick={() => setTab('register')}>Register</button></>
                  : <>Already registered? <button type="button" className="text-primary underline" onClick={() => setTab('login')}>Sign in</button></>}
              </p>
            </form>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default SupportPortalLogin;
