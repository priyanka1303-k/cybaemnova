import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface LegalPdfDownloadProps {
  title: string;
}

const LegalPdfDownload: React.FC<LegalPdfDownloadProps> = ({ title }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const contentEl = document.getElementById('legal-content');
      if (!contentEl) throw new Error('Content not found');

      // Build a printable HTML document
      const printHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>${title} - Cybaem Nova</title>
          <style>
            @media print { @page { margin: 20mm 15mm; } }
            body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #1a1a2e; line-height: 1.7; max-width: 700px; margin: 0 auto; padding: 40px 20px; }
            .header { text-align: center; border-bottom: 2px solid #6366f1; padding-bottom: 20px; margin-bottom: 30px; }
            .header h1 { font-size: 22px; margin: 10px 0 5px; color: #1a1a2e; }
            .header .meta { font-size: 11px; color: #666; }
            .company { font-size: 14px; font-weight: 600; color: #6366f1; letter-spacing: 1px; }
            h2 { font-size: 15px; color: #1a1a2e; margin-top: 24px; margin-bottom: 8px; border-left: 3px solid #6366f1; padding-left: 10px; }
            h3 { font-size: 13px; margin-top: 16px; }
            p, li { font-size: 12px; color: #333; }
            ul, ol { padding-left: 20px; }
            li { margin-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; margin: 10px 0; }
            th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
            th { background: #f5f5f5; font-weight: 600; }
            .footer { margin-top: 40px; padding-top: 15px; border-top: 1px solid #ddd; text-align: center; font-size: 10px; color: #999; }
            a { color: #6366f1; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="company">CYBAEM NOVA</div>
            <h1>${title}</h1>
            <div class="meta">Effective Date: 24 March 2026 · Version 1.0 · Generated: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          </div>
          ${contentEl.innerHTML}
          <div class="footer">
            <p>© ${new Date().getFullYear()} Cybaem Tech Pvt. Ltd. · Hyderabad, Telangana, India</p>
            <p>This document was generated from cybaemnova.com and is for reference purposes.</p>
          </div>
        </body>
        </html>
      `;

      // Use print-to-PDF via a hidden iframe
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.top = '-10000px';
      iframe.style.left = '-10000px';
      iframe.style.width = '800px';
      iframe.style.height = '1100px';
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!iframeDoc) throw new Error('Could not create print frame');

      iframeDoc.open();
      iframeDoc.write(printHtml);
      iframeDoc.close();

      // Wait for content to render
      await new Promise(resolve => setTimeout(resolve, 500));

      iframe.contentWindow?.print();

      // Clean up after a delay
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);

      toast({ title: 'PDF Ready', description: 'Use your browser\'s print dialog to save as PDF.' });
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to generate PDF. Please try again.', variant: 'destructive' });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleDownload}
      disabled={isGenerating}
      className="shrink-0 gap-2"
    >
      {isGenerating ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4" />
      )}
      Download PDF
    </Button>
  );
};

export default LegalPdfDownload;
