import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Building2, CheckCircle2 } from 'lucide-react';
import logoIcon from '@/assets/logo-icon.png';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { z } from 'zod';

const registerSchema = z.object({
  companyName: z.string().min(2, 'Company name must be at least 2 characters').max(100),
  companyDomain: z.string().min(2, 'Domain must be at least 2 characters').max(100)
    .regex(/^[a-zA-Z0-9.-]+$/, 'Domain must contain only letters, numbers, dots and hyphens'),
  adminName: z.string().min(2, 'Name must be at least 2 characters').max(100),
  adminEmail: z.string().email('Invalid email address').max(255),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  country: z.string().min(1),
  currency: z.string().min(1),
});

const SaaSRegister: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const [form, setForm] = useState({
    companyName: '',
    companyDomain: '',
    adminName: '',
    adminEmail: '',
    password: '',
    country: 'India',
    currency: 'INR',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const validated = registerSchema.parse(form);

      const { data, error } = await supabase.functions.invoke('saas-register', {
        body: validated,
      });

      if (error || data?.error) {
        toast({
          title: 'Registration Failed',
          description: data?.error || error?.message || 'Something went wrong',
          variant: 'destructive',
        });
        return;
      }

      setIsSuccess(true);
      toast({ title: 'Company Registered!', description: 'You can now sign in with your admin credentials.' });
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast({ title: 'Validation Error', description: err.errors[0].message, variant: 'destructive' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-border/50 shadow-xl text-center">
          <CardContent className="pt-10 pb-8 space-y-4">
            <CheckCircle2 className="w-16 h-16 mx-auto text-[hsl(var(--success))]" />
            <h2 className="text-2xl font-bold">Registration Complete!</h2>
            <p className="text-muted-foreground">
              Your company <strong>{form.companyName}</strong> has been registered with a 7-day free trial.
            </p>
            <p className="text-sm text-muted-foreground">
              All features are unlocked during trial. ₹1999/user/month after trial.
            </p>
            <Button onClick={() => navigate('/auth')} className="w-full mt-4">
              Sign In Now
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center p-4">
      <div className="w-full max-w-lg animate-fade-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary mb-4">
            <Globe className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Cybaem Nova</h1>
          <p className="text-muted-foreground mt-1">Start your 7-day free trial</p>
        </div>

        <Card className="border-border/50 shadow-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Register Your Company
            </CardTitle>
            <CardDescription>Set up your isolated CRM workspace in seconds</CardDescription>
          </CardHeader>

          <CardContent className="pt-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name *</Label>
                  <Input id="companyName" placeholder="Acme Corp" value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="companyDomain">Company Domain *</Label>
                  <Input id="companyDomain" placeholder="acmecorp.com" value={form.companyDomain}
                    onChange={(e) => setForm({ ...form, companyDomain: e.target.value })} required />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="adminName">Your Name *</Label>
                <Input id="adminName" placeholder="John Doe" value={form.adminName}
                  onChange={(e) => setForm({ ...form, adminName: e.target.value })} required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="adminEmail">Admin Email *</Label>
                <Input id="adminEmail" type="email" placeholder="admin@acmecorp.com" value={form.adminEmail}
                  onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password *</Label>
                <Input id="password" type="password" placeholder="••••••••" value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Country</Label>
                  <Select value={form.country} onValueChange={(v) => setForm({ ...form, country: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="India">India</SelectItem>
                      <SelectItem value="USA">USA</SelectItem>
                      <SelectItem value="UAE">UAE</SelectItem>
                      <SelectItem value="UK">UK</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INR">₹ INR</SelectItem>
                      <SelectItem value="USD">$ USD</SelectItem>
                      <SelectItem value="AED">AED</SelectItem>
                      <SelectItem value="EUR">€ EUR</SelectItem>
                      <SelectItem value="GBP">£ GBP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creating your workspace...</>
                ) : (
                  'Start Free Trial →'
                )}
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                7-day free trial • No credit card required • ₹1999/user/month after trial
              </p>

              <p className="text-sm text-center text-muted-foreground">
                Already have an account?{' '}
                <Link to="/auth" className="text-primary hover:underline">Sign In</Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SaaSRegister;
