import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Eraser, Check } from 'lucide-react';

interface Props {
  onCapture: (dataUrl: string) => void;
  height?: number;
}

export const SignaturePad = ({ onCapture, height = 180 }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth, h = height;
    c.width = w * dpr; c.height = h * dpr;
    const ctx = c.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = '#1e1b4b';
  }, [height]);

  const pos = (e: any) => {
    const c = canvasRef.current!; const r = c.getBoundingClientRect();
    const t = e.touches?.[0] ?? e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  };

  const start = (e: any) => { e.preventDefault(); drawing.current = true; const p = pos(e); const ctx = canvasRef.current!.getContext('2d')!; ctx.beginPath(); ctx.moveTo(p.x, p.y); };
  const move = (e: any) => { if (!drawing.current) return; e.preventDefault(); const p = pos(e); const ctx = canvasRef.current!.getContext('2d')!; ctx.lineTo(p.x, p.y); ctx.stroke(); setEmpty(false); };
  const end = () => { drawing.current = false; };

  const clear = () => { const c = canvasRef.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); setEmpty(true); };
  const save = () => { if (empty) return; onCapture(canvasRef.current!.toDataURL('image/png')); };

  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-border bg-background">
        <canvas
          ref={canvasRef}
          style={{ height, width: '100%', touchAction: 'none' }}
          onMouseDown={start} onMouseMove={move} onMouseUp={end} onMouseLeave={end}
          onTouchStart={start} onTouchMove={move} onTouchEnd={end}
        />
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={clear} className="flex-1"><Eraser className="size-4 mr-1"/>Clear</Button>
        <Button size="sm" onClick={save} disabled={empty} className="flex-1"><Check className="size-4 mr-1"/>Save signature</Button>
      </div>
    </div>
  );
};
