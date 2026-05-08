/**
 * useDocumentPrint — shared print/PDF/email/whatsapp/share helpers used by
 * every finance document detail page (invoice, quotation, sales order, …).
 * Pairs with DocumentPrintFrame + PrintPreviewModal + DocumentActionToolbar.
 */
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { downloadElementAsPdf, exportElementToPdf } from '@/lib/finance/pdfEngine';
import { logDocumentAction, type DocumentActionType } from '@/lib/finance/documentAudit';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useBrands } from '@/hooks/useDocumentTemplates';
import { useCompanyProfile, resolveCompanyAddress } from '@/hooks/useCompanyProfile';
import type { InvoiceBrand } from '@/components/finance/print/InvoicePrintFrame';

/**
 * Unified brand resolver for ALL finance document templates.
 * Priority: finance Brand record (per-brand overrides) → tenant_organization_profile (SSOT company master).
 * This guarantees every print/PDF/email template shows the same company name,
 * logo, address, GSTIN, signatory and brand colors.
 */
export function useBrandForPrint(): InvoiceBrand {
  const { data: brands = [] } = useBrands();
  const { profile } = useCompanyProfile();
  const b = brands.find(x => x.is_default) ?? brands[0];

  return useMemo(() => {
    const bank = (b?.bank_details as Record<string, unknown> | undefined) ?? {};
    const brandAddress = typeof b?.address === 'object' && b?.address
      ? Object.values(b.address).filter(Boolean).join(', ')
      : undefined;
    return {
      name: b?.name || profile?.company_name || 'Your Company',
      legalName: b?.legal_name || profile?.legal_name || undefined,
      address: brandAddress || resolveCompanyAddress(profile) || undefined,
      email: profile?.primary_email || undefined,
      phone: profile?.primary_phone || undefined,
      gstin: b?.gst_number || profile?.gst_number || profile?.tax_id || undefined,
      pan: b?.pan_number || profile?.pan_number || undefined,
      logoUrl: b?.logo_url || profile?.logo_url || undefined,
      signatureUrl: b?.signature_url || profile?.signature_image_url || undefined,
      upiId: b?.upi_id || undefined,
      bankName: (bank.bank_name as string) || undefined,
      bankAccount: (bank.account_number as string) || undefined,
      bankIfsc: (bank.ifsc as string) || undefined,
      primaryColor: b?.color_primary || profile?.brand_color_primary || '#4F46E5',
      footerText: b?.footer_text || (profile?.website ? `${profile.company_name} · ${profile.website}` : undefined),
    };
  }, [b, profile]);
}

interface Options {
  docType: string;          // e.g. "quotation", "sales_order", "proforma"
  docId?: string;
  docNumber?: string;
  recipientEmail?: string;
  totalLabel?: string;      // e.g. "₹1,20,000"
}

export function useDocumentPrint(opts: Options) {
  const printRef = useRef<HTMLDivElement>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const { tenantId } = useTenantFilter();
  const filename = `${(opts.docNumber || opts.docType).replace(/[^a-z0-9-]/gi, '_')}.pdf`;

  const audit = (action: DocumentActionType) => {
    if (!tenantId || !opts.docId) return;
    logDocumentAction({ tenantId, docType: opts.docType, docId: opts.docId, action });
  };

  const ensureFrame = () => {
    if (printRef.current) return true;
    setPreviewOpen(true);
    toast.info('Opening preview…');
    return false;
  };

  const onPrint = () => {
    setPreviewOpen(true);
    setTimeout(() => { window.print(); audit('print'); }, 350);
  };
  const onDownloadPdf = async () => {
    if (!ensureFrame()) return;
    setBusy(true);
    try {
      await downloadElementAsPdf(printRef.current!, { filename });
      audit('pdf_download');
      toast.success('PDF downloaded');
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  const onEmail = async () => {
    if (!opts.recipientEmail) { toast.error('Add a customer email first'); return; }
    if (!ensureFrame()) return;
    setBusy(true);
    try {
      const blob = await exportElementToPdf(printRef.current!, { filename });
      const url = URL.createObjectURL(blob);
      const subject = encodeURIComponent(`${opts.docType.replace(/_/g, ' ')} ${opts.docNumber ?? ''}`.trim());
      const body = encodeURIComponent(
        `Hi,\n\nPlease find attached ${opts.docType.replace(/_/g, ' ')} ${opts.docNumber ?? ''}${opts.totalLabel ? ` for ${opts.totalLabel}` : ''}.\n\nThank you.`
      );
      window.open(`mailto:${opts.recipientEmail}?subject=${subject}&body=${body}`, '_blank');
      const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      audit('email');
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  const onWhatsApp = () => {
    const text = encodeURIComponent(
      `Hi, sharing ${opts.docType.replace(/_/g, ' ')} ${opts.docNumber ?? ''}${opts.totalLabel ? ` for ${opts.totalLabel}` : ''}.`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
    audit('whatsapp');
  };
  const onShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied');
      audit('share_link');
    } catch { toast.error('Could not copy link'); }
  };

  return {
    printRef, previewOpen, setPreviewOpen, busy,
    handlers: { onPreview: () => setPreviewOpen(true), onPrint, onDownloadPdf, onEmail, onWhatsApp, onShare },
    filename, audit,
  };
}
