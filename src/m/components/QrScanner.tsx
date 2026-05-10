import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

interface Props {
  onResult: (text: string) => void;
  onClose: () => void;
}

export const QrScanner = ({ onResult, onClose }: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const reader = new BrowserMultiFormatReader();
    let cancelled = false;
    (async () => {
      try {
        const controls = await reader.decodeFromVideoDevice(undefined, videoRef.current!, (result) => {
          if (cancelled) return;
          if (result) { controls.stop(); onResult(result.getText()); }
        });
        controlsRef.current = controls;
      } catch (e: any) {
        setError(e?.message || 'Camera unavailable');
      }
    })();
    return () => { cancelled = true; controlsRef.current?.stop(); };
  }, [onResult]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <div className="flex items-center justify-between p-3 text-white">
        <span className="font-semibold">Scan QR / Barcode</span>
        <Button size="icon" variant="ghost" className="text-white" onClick={onClose}><X className="size-5"/></Button>
      </div>
      <div className="flex-1 relative">
        {error ? (
          <div className="p-6 text-white text-center">{error}</div>
        ) : (
          <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
        )}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-64 h-64 border-2 border-primary rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.4)]"/>
        </div>
      </div>
    </div>
  );
};
