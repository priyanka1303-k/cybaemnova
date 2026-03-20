import React, { useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { QRCodeSVG } from 'qrcode.react';
import { Download, ExternalLink } from 'lucide-react';
import type { Asset } from '@/hooks/useAssets';

interface AssetQRDialogProps {
  asset: Asset | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AssetQRDialog: React.FC<AssetQRDialogProps> = ({ asset, open, onOpenChange }) => {
  const svgRef = useRef<HTMLDivElement>(null);

  if (!asset) return null;

  const assetUrl = `${window.location.origin}/assets/${asset.id}`;

  const handleDownload = () => {
    const svgElement = svgRef.current?.querySelector('svg');
    if (!svgElement) return;
    const svgData = new XMLSerializer().serializeToString(svgElement);
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      ctx?.drawImage(img, 0, 0, 300, 300);
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `QR-${asset.asset_tag}.png`;
      link.href = pngUrl;
      link.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xs">
        <DialogHeader>
          <DialogTitle className="text-sm">Asset QR Code</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-3">
          <div ref={svgRef} className="p-4 bg-white rounded-lg">
            <QRCodeSVG value={assetUrl} size={200} level="M" includeMargin />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium">{asset.name}</p>
            <p className="text-xs text-muted-foreground">{asset.asset_tag}</p>
          </div>
          <div className="flex gap-2 w-full">
            <Button size="sm" variant="outline" className="flex-1" onClick={handleDownload}>
              <Download className="w-3 h-3 mr-1" /> Download
            </Button>
            <Button size="sm" variant="outline" className="flex-1" onClick={() => window.open(assetUrl, '_blank')}>
              <ExternalLink className="w-3 h-3 mr-1" /> Open
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AssetQRDialog;
