import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScanLine, Package } from 'lucide-react';
import { QrScanner } from '@/m/components/QrScanner';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export default function MScan() {
  const nav = useNavigate();
  const { toast } = useToast();
  const [scanning, setScanning] = useState(false);
  const [asset, setAsset] = useState<any>(null);

  const handleResult = async (text: string) => {
    setScanning(false);
    const { data, error } = await supabase
      .from('assets')
      .select('id, asset_tag, name, status, warranty_end_date, amc_status, location, model_number, serial_number')
      .or(`asset_tag.eq.${text},serial_number.eq.${text},id.eq.${text}`)
      .maybeSingle();
    if (error || !data) { toast({ title: 'Asset not found', description: text, variant: 'destructive' }); return; }
    setAsset(data);
  };

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-xl font-bold">Scan asset</h1>
      <Button size="lg" className="w-full" onClick={() => setScanning(true)}>
        <ScanLine className="size-5 mr-2"/>Open camera
      </Button>

      {asset && (
        <Card className="p-4 space-y-2">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-lg bg-indigo-50 grid place-items-center"><Package className="size-5 text-indigo-600"/></div>
            <div className="flex-1">
              <div className="font-semibold">{asset.name}</div>
              <div className="text-xs font-mono text-muted-foreground">{asset.asset_tag}</div>
            </div>
          </div>
          <Row label="Status" value={asset.status}/>
          <Row label="Model" value={asset.model_number}/>
          <Row label="Serial" value={asset.serial_number}/>
          <Row label="Location" value={asset.location}/>
          <Row label="Warranty" value={asset.warranty_end_date ? new Date(asset.warranty_end_date).toLocaleDateString() : '—'}/>
          <Row label="AMC" value={asset.amc_status}/>
          <Button size="sm" className="w-full mt-2" onClick={() => nav(`/m/tickets/new?asset=${asset.id}`)}>Raise ticket for this asset</Button>
        </Card>
      )}

      {scanning && <QrScanner onResult={handleResult} onClose={() => setScanning(false)}/>}
    </div>
  );
}

const Row = ({ label, value }: any) => (
  <div className="flex justify-between text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium capitalize">{value || '—'}</span>
  </div>
);
