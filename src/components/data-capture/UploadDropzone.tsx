import { useRef, useState } from 'react';
import { Camera, Upload, FileImage, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { useUploadCaptureFile } from '@/hooks/useDataCapture';
import { useGPSLocation } from '@/hooks/useGPSLocation';
import { useToast } from '@/hooks/use-toast';
import type { DocType } from '@/lib/dataCapture/extractors';
import { compressImage } from '@/lib/dataCapture/compressImage';

const DOC_TYPES: { value: DocType; label: string }[] = [
  { value: 'business_card', label: 'Business Card' },
  { value: 'invoice', label: 'Invoice' },
  { value: 'resume', label: 'Resume / CV' },
  { value: 'visitor_form', label: 'Visitor Form' },
  { value: 'customer_form', label: 'Customer Registration' },
  { value: 'other', label: 'Other Document' },
];

const ACCEPT = '.jpg,.jpeg,.png,.heic,.pdf,image/*,application/pdf';

interface Props {
  onUploaded?: (uploadId: string) => void;
}

export default function UploadDropzone({ onUploaded }: Props) {
  const [docType, setDocType] = useState<DocType>('business_card');
  const [captureGeo, setCaptureGeo] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const upload = useUploadCaptureFile();
  const { getCurrentLocation } = useGPSLocation();
  const { toast } = useToast();

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    let geo: { lat: number; lng: number } | undefined;
    if (captureGeo) {
      try {
        const loc = await getCurrentLocation();
        geo = { lat: loc.lat, lng: loc.lng };
      } catch {
        /* user denied — keep going without geo */
      }
    }
    for (const original of Array.from(files)) {
      try {
        const file = await compressImage(original).catch(() => original);
        const savedKb = Math.max(0, Math.round((original.size - file.size) / 1024));
        const finalKb = Math.round(file.size / 1024);
        const data = await upload.mutateAsync({ file, docType, geo });
        toast({
          title: 'Uploaded',
          description: savedKb > 0
            ? `${original.name} — ${finalKb} KB (saved ${savedKb} KB)`
            : `${original.name} — ${finalKb} KB`,
        });
        onUploaded?.(data.id);
      } catch {
        /* toast handled in hook */
      }
    }
  };

  return (
    <Card
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`p-6 border-2 border-dashed transition-colors ${dragOver ? 'border-primary bg-primary/5' : 'border-border'}`}
    >
      <div className="flex flex-col md:flex-row md:items-end gap-4">
        <div className="flex-1 space-y-2">
          <label className="text-sm font-medium">Document type</label>
          <Select value={docType} onValueChange={(v) => setDocType(v as DocType)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {DOC_TYPES.map((d) => (
                <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={captureGeo} onChange={(e) => setCaptureGeo(e.target.checked)} />
          Capture geo location
        </label>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Button variant="outline" disabled={upload.isPending} onClick={() => cameraRef.current?.click()}>
          {upload.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Camera className="h-4 w-4 mr-2" />}
          Camera
        </Button>
        <Button variant="outline" disabled={upload.isPending} onClick={() => fileRef.current?.click()}>
          <FileImage className="h-4 w-4 mr-2" />
          Choose files
        </Button>
        <Button variant="secondary" disabled={upload.isPending} onClick={() => fileRef.current?.click()}>
          <Upload className="h-4 w-4 mr-2" />
          Upload PDF / Image
        </Button>
      </div>

      <p className="text-center text-xs text-muted-foreground mt-4">
        Drag & drop files anywhere on this card. JPG, PNG, HEIC, PDF supported.
      </p>

      <input ref={fileRef} type="file" accept={ACCEPT} multiple hidden onChange={(e) => handleFiles(e.target.files)} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => handleFiles(e.target.files)} />
    </Card>
  );
}
