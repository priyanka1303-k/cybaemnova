import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClient } from '@/contexts/ClientContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowRight } from 'lucide-react';
import logoIcon from '@/assets/logo-icon.png';
import { useToast } from '@/hooks/use-toast';

const ClientLogin = () => {
  const navigate = useNavigate();
  const { sendOtp, login, isLoading: contextLoading } = useClient();
  const { toast } = useToast();
  
  const [step, setStep] = useState<'identifier' | 'otp'>('identifier');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [debugOtp, setDebugOtp] = useState<string | null>(null);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;

    setIsLoading(true);
    const result = await sendOtp(identifier.trim());
    setIsLoading(false);

    if (result.success) {
      setStep('otp');
      setDebugOtp(result.debugOtp || null);
      toast({ title: 'OTP sent', description: 'Please check your mobile/email for the OTP' });
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) return;

    setIsLoading(true);
    const result = await login(identifier.trim(), otp.trim());
    setIsLoading(false);

    if (result.success) {
      navigate('/client/dashboard');
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
    }
  };

  if (contextLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mb-4">
            <Globe className="h-8 w-8 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">Client Portal</CardTitle>
          <CardDescription>
            {step === 'identifier' 
              ? 'Enter your registered mobile number or email' 
              : 'Enter the OTP sent to you'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === 'identifier' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="identifier">Mobile Number or Email</Label>
                <Input
                  id="identifier"
                  type="text"
                  placeholder="Enter mobile or email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="h-12 text-lg"
                  autoFocus
                />
              </div>
              <Button type="submit" className="w-full h-12 text-lg" disabled={isLoading || !identifier.trim()}>
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    Send OTP
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </>
                )}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp">Enter OTP</Label>
                <Input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  className="h-14 text-2xl text-center tracking-[0.5em] font-mono"
                  autoFocus
                />
              </div>
              
              {debugOtp && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-center">
                  <p className="text-xs text-amber-600 mb-1">Test OTP (remove in production)</p>
                  <p className="text-lg font-mono font-bold text-amber-800">{debugOtp}</p>
                </div>
              )}

              <Button type="submit" className="w-full h-12 text-lg" disabled={isLoading || otp.length !== 6}>
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  'Verify & Login'
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setStep('identifier');
                  setOtp('');
                  setDebugOtp(null);
                }}
              >
                Change mobile/email
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ClientLogin;
