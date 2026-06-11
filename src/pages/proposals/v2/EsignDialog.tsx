// E-signature dialog for Proposal v2 portal — OTP-verified customer signature
import { useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRequestEsignOtp, useVerifyEsign } from '@/hooks/useProposalsV2';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  shareToken: string;
  defaultEmail?: string;
  defaultName?: string;
  onSigned?: () => void;
}

export default function EsignDialog({ open, onOpenChange, shareToken, defaultEmail, defaultName, onSigned }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState(defaultEmail || '');
  const [name, setName] = useState(defaultName || '');
  const [title, setTitle] = useState('');
  const [otp, setOtp] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const hasInk = useRef(false);

  const requestOtp = useRequestEsignOtp();
  const verify = useVerifyEsign();

  const sendOtp = async () => {
    if (!email || !name) { toast.error('Name and email required'); return; }
    await requestOtp.mutateAsync({ share_token: shareToken, signer_email: email });
    toast.success('OTP sent to your email');
    setStep(2);
  };

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!; const r = c.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) };
  };
  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawing.current = true; hasInk.current = true;
    const ctx = canvasRef.current!.getContext('2d')!;
    const p = point(e); ctx.beginPath(); ctx.moveTo(p.x, p.y);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current!.getContext('2d')!;
    const p = point(e);
    ctx.lineTo(p.x, p.y); ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke();
  };
  const end = () => { drawing.current = false; };
  const clear = () => {
    const c = canvasRef.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); hasInk.current = false;
  };

  const submit = async () => {
    if (!/^\d{6}$/.test(otp)) { toast.error('Enter 6-digit OTP'); return; }
    if (!hasInk.current) { toast.error('Please draw your signature'); return; }
    const signature_image = canvasRef.current!.toDataURL('image/png');
    await verify.mutateAsync({
      share_token: shareToken, signer_email: email, signer_name: name,
      signer_title: title || undefined, otp, signature_image,
    });
    toast.success('Signed successfully');
    onSigned?.(); onOpenChange(false);
    setStep(1); setOtp('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{step === 1 ? 'E-Signature — Step 1: Identity' : 'Step 2: Sign & Verify'}</DialogTitle>
        </DialogHeader>

        {step === 1 ? (
          <div className="space-y-3">
            <div><Label>Full Name *</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div><Label>Title / Designation</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Director" /></div>
            <div><Label>Email *</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <p className="text-xs text-muted-foreground">We'll email a 6-digit OTP to verify your identity before signing.</p>
            <DialogFooter>
              <Button onClick={sendOtp} disabled={requestOtp.isPending}>
                {requestOtp.isPending ? 'Sending…' : 'Send OTP'}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <Label>6-digit OTP (check {email})</Label>
              <Input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456" inputMode="numeric" />
            </div>
            <div>
              <Label>Draw your signature</Label>
              <div className="border rounded-md bg-muted/30 mt-1">
                <canvas
                  ref={canvasRef} width={500} height={160}
                  className="w-full h-40 touch-none cursor-crosshair bg-white rounded-md"
                  onPointerDown={start} onPointerMove={move}
                  onPointerUp={end} onPointerLeave={end}
                />
              </div>
              <div className="flex justify-between mt-1">
                <button type="button" onClick={clear} className="text-xs text-muted-foreground hover:underline">Clear</button>
                <span className="text-xs text-muted-foreground">Signed as {name}{title ? `, ${title}` : ''}</span>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
              <Button onClick={submit} disabled={verify.isPending}>
                {verify.isPending ? 'Signing…' : 'Verify & Sign'}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
