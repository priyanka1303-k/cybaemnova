import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Download, FileText, Eye, Printer, Mail } from 'lucide-react';
import { Quotation } from '@/hooks/useQuotations';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';
import { downloadQuotationPdf, openQuotationPreview, QuotationPdfData } from '@/lib/quotationPdf';
import { useToast } from '@/hooks/use-toast';

interface QuotationPdfActionsProps {
  quotation: Quotation;
  compact?: boolean;
}

const QuotationPdfActions: React.FC<QuotationPdfActionsProps> = ({
  quotation,
  compact = false,
}) => {
  const { companyInfo } = useOrganizationSettings();
  const { toast } = useToast();

  const buildPdfData = (): QuotationPdfData => {
    // Parse line items
    const lineItems = Array.isArray(quotation.line_items) 
      ? (quotation.line_items as any[]).map(item => ({
          description: item.description || '',
          quantity: item.quantity || 1,
          unit_price: item.unit_price || 0,
          total: item.total || 0,
        }))
      : [];

    // Parse services
    const services = Array.isArray(quotation.services) 
      ? (quotation.services as string[])
      : [];

    return {
      quotationNumber: quotation.formatted_number || `#${quotation.quotation_number}`,
      title: quotation.title || undefined,
      createdAt: quotation.created_at,
      validTill: quotation.valid_till || undefined,
      status: quotation.status,
      
      companyName: companyInfo?.name || 'Company',
      companyLogo: companyInfo?.logo_url || undefined,
      
      businessName: quotation.business_name,
      contactPerson: quotation.contact_person || undefined,
      contactEmail: quotation.contact_email || undefined,
      contactPhone: quotation.contact_phone || undefined,
      
      services,
      lineItems,
      subtotal: quotation.amount,
      discountAmount: quotation.discount_amount,
      taxAmount: quotation.tax_amount,
      totalAmount: quotation.total_amount,
      currency: quotation.currency,
      
      clientNotes: quotation.client_notes || undefined,
      termsConditions: quotation.terms_conditions || undefined,
    };
  };

  const handlePreview = () => {
    try {
      const data = buildPdfData();
      openQuotationPreview(data);
    } catch (error) {
      toast({
        title: 'Failed to generate preview',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  const handleDownload = () => {
    try {
      const data = buildPdfData();
      downloadQuotationPdf(data);
      toast({
        title: 'PDF generated',
        description: 'Use the print dialog to save as PDF',
      });
    } catch (error) {
      toast({
        title: 'Failed to generate PDF',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  if (compact) {
    return (
      <Button variant="outline" size="sm" onClick={handleDownload}>
        <Download className="w-4 h-4 mr-1" />
        PDF
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <FileText className="w-4 h-4 mr-1" />
          PDF
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handlePreview}>
          <Eye className="w-4 h-4 mr-2" />
          Preview
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleDownload}>
          <Printer className="w-4 h-4 mr-2" />
          Print / Download
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled>
          <Mail className="w-4 h-4 mr-2" />
          Email to Client
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default QuotationPdfActions;
