import React, { useState } from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import logoFull from '@/assets/logo-full.png';
import { useToast } from '@/hooks/use-toast';
import { AppRole, ROLE_LABELS } from '@/types/crm';
import SocialLoginButtons from '@/components/auth/SocialLoginButtons';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  agreeTerms: z.literal(true, { errorMap: () => ({ message: 'You must agree to Terms & Privacy Policy' }) }),
});

const signupSchema = loginSchema.extend({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['admin', 'sales_executive', 'delivery']),
});

const Auth: React.FC = () => {
  const { user, role, signIn, signUp, loading } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '', agreeTerms: false });
  const [signupForm, setSignupForm] = useState({
    email: '',
    password: '',
    fullName: '',
    role: 'sales_executive' as AppRole
  });

  if (user) {
    // Preserve the page the user was trying to reach before being redirected to /auth
    const fromState = (location.state as { from?: { pathname?: string } } | null)?.from;
    const fromPath = fromState?.pathname;

    if (role === 'super_admin') {
      return <Navigate to={fromPath && fromPath.startsWith('/super-admin') ? fromPath : '/super-admin'} replace />;
    }
    // Avoid bouncing back to /auth itself
    const target = fromPath && fromPath !== '/auth' ? fromPath : '/dashboard';
    return <Navigate to={target} replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const validated = loginSchema.parse(loginForm);
      const { error } = await signIn(validated.email, validated.password);
      
      if (error) {
        toast({
          title: 'Login Failed',
          description: error.message,
          variant: 'destructive',
        });
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast({
          title: 'Validation Error',
          description: err.errors[0].message,
          variant: 'destructive',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const validated = signupSchema.parse(signupForm);
      const { error } = await signUp(validated.email, validated.password, validated.fullName, validated.role);
      
      if (error) {
        toast({
          title: 'Signup Failed',
          description: error.message,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Account Created',
          description: 'You can now sign in with your credentials.',
        });
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast({
          title: 'Validation Error',
          description: err.errors[0].message,
          variant: 'destructive',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center p-4">
      <div className="w-full max-w-md animate-fade-in">
        <Link to="/" className="text-center mb-8 block">
           <img src={logoFull} alt="Armando Rodriguez" className="h-16 mb-4 mx-auto object-contain" />
          <h1 className="text-2xl font-bold text-foreground">Armando Rodriguez</h1>
          <p className="text-muted-foreground mt-1">AI-Powered Business Operating System</p>
        </Link>

        <Card className="border-border/50 shadow-xl">
          <CardHeader className="pb-2">
            <CardTitle>Sign In</CardTitle>
            <CardDescription>Enter your credentials to access your account</CardDescription>
          </CardHeader>

          <CardContent className="pt-4">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="you@company.com"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="login-password">Password</Label>
                  <Link to="/forgot-password" className="text-xs text-primary hover:underline">
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    required
                    className="pr-10"
                  />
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

              <div className="flex items-start gap-2 pt-1">
                <Checkbox
                  id="agree-terms"
                  checked={loginForm.agreeTerms}
                  onCheckedChange={(v) => setLoginForm({ ...loginForm, agreeTerms: v === true })}
                  className="mt-0.5"
                />
                <label htmlFor="agree-terms" className="text-xs text-muted-foreground cursor-pointer leading-tight">
                  I agree to the <Link to="/terms-of-service" className="text-primary underline" target="_blank">Terms of Service</Link>,{' '}
                  <Link to="/privacy-policy" className="text-primary underline" target="_blank">Privacy Policy</Link> &amp; DPDP Act
                </label>
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting || !loginForm.agreeTerms}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>

              <SocialLoginButtons disabled={isSubmitting} />

              <p className="text-sm text-center text-muted-foreground mt-3">
                New company?{' '}
                <Link to="/register" className="text-primary hover:underline font-medium">
                  Register for free trial
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Auth;
