import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel
} from '@/components/ui/dropdown-menu';
import { Download, FileText, FileImage, Globe, Loader2, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import {
  openProposalPdf, printProposalPdf,
  generateProposalPdfHtml, type ProposalPdfConfig
} from '@/lib/proposalPdfGenerator';

interface ProposalExportMenuProps {
  config: ProposalPdfConfig;
  className?: string;
}

const ProposalExportMenu: React.FC<ProposalExportMenuProps> = ({ config, className }) => {
  const [exporting, setExporting] = useState<string | null>(null);

  const handleExportPdf = async (download: boolean) => {
    setExporting('pdf');
    try {
      if (download) {
        await printProposalPdf(config);
      } else {
        await openProposalPdf(config);
      }
      toast.success('PDF generated successfully');
    } catch (err) {
      toast.error('PDF generation failed');
      console.error(err);
    } finally {
      setExporting(null);
    }
  };

  const handleExportHtml = () => {
    setExporting('html');
    try {
      const html = generateProposalPdfHtml(config);
      const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${config.proposalTitle} — Proposal #${config.proposalNumber}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;">
${html}
</body>
</html>`;
      const blob = new Blob([fullHtml], { type: 'text/html' });
      downloadBlob(blob, `Proposal_${config.proposalNumber}.html`);
      toast.success('HTML exported successfully');
    } catch (err) {
      toast.error('HTML export failed');
      console.error(err);
    } finally {
      setExporting(null);
    }
  };

  const handleExportDocx = async () => {
    setExporting('docx');
    try {
      // Generate HTML and convert to a basic DOCX-compatible format
      const html = generateProposalPdfHtml(config);
      // Use HTML-in-DOCX approach (Word can open HTML files saved as .doc)
      const docContent = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8">
  <meta name="ProgId" content="Word.Document">
  <meta name="Generator" content="Microsoft Word 15">
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page { size: A4; margin: 2cm; }
    body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #333; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 6px 10px; text-align: left; }
    th { background-color: ${config.primaryColor || '#0A66C2'}; color: white; font-weight: bold; }
    h1, h2, h3 { color: ${config.primaryColor || '#0A66C2'}; }
    .page-break { page-break-before: always; }
  </style>
</head>
<body>
${html}
</body>
</html>`;
      const blob = new Blob([docContent], {
        type: 'application/vnd.ms-word;charset=utf-8'
      });
      downloadBlob(blob, `Proposal_${config.proposalNumber}.doc`);
      toast.success('Word document exported successfully');
    } catch (err) {
      toast.error('Word export failed');
      console.error(err);
    } finally {
      setExporting(null);
    }
  };

  const handleExportImage = async () => {
    setExporting('image');
    try {
      const html = generateProposalPdfHtml(config);
      // Open in new window for user to screenshot/save
      const w = window.open('', '_blank');
      if (!w) { toast.error('Please allow popups'); return; }
      w.document.write(`<!DOCTYPE html><html><head><title>Proposal Preview</title>
        <style>body{margin:0;padding:20px;background:#f0f0f0;display:flex;justify-content:center;}
        .page{background:white;box-shadow:0 2px 20px rgba(0,0,0,0.1);max-width:210mm;}</style></head>
        <body><div class="page">${html}</div>
        <script>
          document.title = 'Proposal #${config.proposalNumber} — Right-click to Save Image';
        </script>
        </body></html>`);
      w.document.close();
      toast.success('Preview opened — right-click to save as image');
    } catch (err) {
      toast.error('Image export failed');
      console.error(err);
    } finally {
      setExporting(null);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={className} disabled={!!exporting}>
          {exporting ? (
            <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
          ) : (
            <Download className="h-4 w-4 mr-1.5" />
          )}
          Export
          <ChevronDown className="h-3 w-3 ml-1" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Export Format</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => handleExportPdf(true)} disabled={exporting === 'pdf'}>
          <FileText className="h-4 w-4 mr-2 text-red-500" />
          <div>
            <span className="text-sm font-medium">Download PDF</span>
            <p className="text-[10px] text-muted-foreground">Best for sharing</p>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleExportPdf(false)} disabled={exporting === 'pdf'}>
          <FileText className="h-4 w-4 mr-2 text-red-400" />
          <div>
            <span className="text-sm font-medium">Preview PDF</span>
            <p className="text-[10px] text-muted-foreground">Open in browser</p>
          </div>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleExportDocx} disabled={exporting === 'docx'}>
          <FileText className="h-4 w-4 mr-2 text-blue-600" />
          <div>
            <span className="text-sm font-medium">Word Document (.doc)</span>
            <p className="text-[10px] text-muted-foreground">Editable format</p>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleExportHtml} disabled={exporting === 'html'}>
          <Globe className="h-4 w-4 mr-2 text-green-600" />
          <div>
            <span className="text-sm font-medium">HTML Web Page</span>
            <p className="text-[10px] text-muted-foreground">View in browser</p>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleExportImage} disabled={exporting === 'image'}>
          <FileImage className="h-4 w-4 mr-2 text-purple-500" />
          <div>
            <span className="text-sm font-medium">Image Preview</span>
            <p className="text-[10px] text-muted-foreground">Visual snapshot</p>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default ProposalExportMenu;
