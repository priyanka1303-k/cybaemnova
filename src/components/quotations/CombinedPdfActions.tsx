import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  FileText,
  Download,
  Eye,
  Mail,
  ChevronDown,
  FileStack,
} from 'lucide-react';
import { downloadCombinedPdf, openCombinedPreview, CombinedPdfData } from '@/lib/combinedProposalPdf';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';

interface CombinedPdfActionsProps {
  proposalData: {
    proposalNumber: string;
    coverTitle: string;
    executiveSummary?: string | null;
    aboutCompany?: string | null;
    scopeOfServices?: string | null;
    deliverables?: string | null;
    timeline?: string | null;
    whyUs?: string | null;
    termsAndNextSteps?: string | null;
    version: number;
    createdAt: string;
  };
  quotationData: {
    quotationNumber: string;
    lineItems: any[];
    subtotal: number;
    discountAmount?: number;
    taxAmount?: number;
    totalAmount: number;
    currency: string;
    validTill?: string | null;
    termsConditions?: string | null;
  };
  clientData: {
    clientName: string;
    clientIndustry?: string | null;
    contactPerson?: string | null;
    contactEmail?: string | null;
  };
}

const CombinedPdfActions: React.FC<CombinedPdfActionsProps> = ({
  proposalData,
  quotationData,
  clientData,
}) => {
  const { companyInfo } = useOrganizationSettings();
  const [optionsDialogOpen, setOptionsDialogOpen] = useState(false);
  const [includeAcceptance, setIncludeAcceptance] = useState(true);

  const buildPdfData = (): CombinedPdfData => ({
    ...proposalData,
    ...quotationData,
    ...clientData,
    status: 'Final',
    companyName: companyInfo?.name || 'Cybaem Nova',
    companyLogo: companyInfo?.logo_url || undefined,
    includeAcceptance,
  });

  const handlePreview = () => {
    openCombinedPreview(buildPdfData());
  };

  const handleDownload = () => {
    downloadCombinedPdf(buildPdfData());
  };

  const handleDownloadWithOptions = () => {
    setOptionsDialogOpen(true);
  };

  const handleConfirmDownload = () => {
    downloadCombinedPdf(buildPdfData());
    setOptionsDialogOpen(false);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="gap-2">
            <FileStack className="w-4 h-4" />
            Combined PDF
            <ChevronDown className="w-4 h-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handlePreview}>
            <Eye className="w-4 h-4 mr-2" />
            Preview Combined
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleDownload}>
            <Download className="w-4 h-4 mr-2" />
            Quick Download
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleDownloadWithOptions}>
            <FileText className="w-4 h-4 mr-2" />
            Download with Options...
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={optionsDialogOpen} onOpenChange={setOptionsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileStack className="w-5 h-5" />
              Combined PDF Options
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm font-medium mb-2">Document Contents</p>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>✓ Cover Page</li>
                <li>✓ Table of Contents</li>
                <li>✓ Executive Summary</li>
                <li>✓ About Company</li>
                <li>✓ Scope of Services</li>
                <li>✓ Timeline & Deliverables</li>
                <li>✓ Commercial Proposal (Quotation)</li>
                <li>✓ Why Choose Us</li>
                <li>✓ Terms & Conditions</li>
              </ul>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeAcceptance"
                checked={includeAcceptance}
                onCheckedChange={(c) => setIncludeAcceptance(!!c)}
              />
              <Label htmlFor="includeAcceptance" className="cursor-pointer">
                Include Acceptance Page
              </Label>
            </div>

            <div className="text-sm text-muted-foreground">
              <p>
                <strong>Proposal:</strong> {proposalData.proposalNumber} (v{proposalData.version})
              </p>
              <p>
                <strong>Quotation:</strong> {quotationData.quotationNumber}
              </p>
              <p>
                <strong>Client:</strong> {clientData.clientName}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOptionsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmDownload}>
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CombinedPdfActions;
