import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { usePortal } from '@/contexts/SupportPortalContext';
import { toast } from 'sonner';

const SupportPortalSetPassword: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const { invoke, refresh } = usePortal();

  const [checking, setChecking] = useState(true);
  const [validInfo, setValidInfo] = useState<{ email: string; full_name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pwd, setPwd] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      if (!token) { setError('Missing setup token.'); setChecking(false); return; }
      try {
        const res = await invoke('verify_setup_token', { token });
        setValidInfo({ email: res.email, full_name: res.full_name });
      } catch (e: any) {
        setError(e?.message || 'Invalid or expired link.');
      } finally {
        setChecking(false);
      }
    })();
  }, [token, invoke]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwd.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    if (pwd !== confirm) { toast.error('Passwords do not match'); return; }
    setSubmitting(true);
    try {
      const res = await invoke('complete_password_setup', { token, password: pwd });
      if (res?.token && slug) {
        localStorage.setItem(`portal_token_${slug}`, res.token);
        await refresh();
      }
      toast.success('Account activated. Welcome!');
      navigate(`/support/${slug}/dashboard`, { replace: true });
    } catch (e: any) {
      toast.error(e?.message || 'Failed to set password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Activate your account</CardTitle>
        </CardHeader>
        <CardContent>
          {checking ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-6">
              <Loader2 className="h-4 w-4 animate-spin" /> Verifying your invite…
            </div>
          ) : error ? (
            <div className="text-center py-6 space-y-3">
              <ShieldAlert className="h-10 w-10 text-rose-500 mx-auto" />
              <div className="text-sm text-rose-600">{error}</div>
              <Button variant="outline" onClick={() => navigate(`/support/${slug}/login`)}>Back to login</Button>
            </div>
          ) : validInfo ? (
            <form onSubmit={submit} className="space-y-4">
              <div className="rounded border bg-muted/30 p-3 text-sm">
                <div><span className="text-muted-foreground">Name:</span> <b>{validInfo.full_name}</b></div>
                <div><span className="text-muted-foreground">Email:</span> {validInfo.email}</div>
              </div>
              <div>
                <Label>New password</Label>
                <Input type="password" value={pwd} onChange={e => setPwd(e.target.value)} minLength={8} required />
                <p className="text-xs text-muted-foreground mt-1">At least 8 characters.</p>
              </div>
              <div>
                <Label>Confirm password</Label>
                <Input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} minLength={8} required />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                Activate account
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
};

export default SupportPortalSetPassword;
