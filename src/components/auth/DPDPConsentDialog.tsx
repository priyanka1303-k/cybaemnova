import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Shield, FileText, Lock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const CURRENT_CONSENT_VERSION = '1.0';

interface DPDPConsentDialogProps {
  open: boolean;
  onAccept: () => void;
  userId: string;
}

const DPDPConsentDialog = ({ open, onAccept, userId }: DPDPConsentDialogProps) => {
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [dpdpAccepted, setDpdpAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const allAccepted = termsAccepted && privacyAccepted && dpdpAccepted;

  const handleAccept = async () => {
    if (!allAccepted) return;
    setIsSubmitting(true);
    try {
      const { error } = await (supabase as any).from('user_consent_logs').insert({
        user_id: userId,
        consent_version: CURRENT_CONSENT_VERSION,
        accepted: true,
        consent_type: 'dpdp_terms',
        ip_address: null,
        user_agent: navigator.userAgent,
      });
      if (error) throw error;
      onAccept();
    } catch (err: any) {
      toast({ title: 'Error', description: 'Failed to save consent. Please try again.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-lg [&>button]:hidden" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-5 h-5 text-primary" />
            <DialogTitle className="text-lg">Data Protection & Privacy Consent</DialogTitle>
          </div>
          <DialogDescription>
            Please review and accept the following before continuing.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[320px] pr-3">
          <div className="space-y-4 text-sm text-muted-foreground">
            {/* Terms of Service */}
            <div className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center gap-2 text-foreground font-medium">
                <FileText className="w-4 h-4 text-primary" />
                Terms of Service
              </div>
              <p>
                By using Cybaem Nova, you agree to our Terms of Service which govern your access to
                and use of the platform, including CRM, IT operations, asset management, and all
                related services. You are responsible for maintaining the confidentiality of your
                account credentials.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <Checkbox
                  id="terms"
                  checked={termsAccepted}
                  onCheckedChange={(v) => setTermsAccepted(v === true)}
                />
                <label htmlFor="terms" className="text-xs cursor-pointer">
                  I agree to the Terms of Service
                </label>
              </div>
            </div>

            {/* Privacy Policy */}
            <div className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center gap-2 text-foreground font-medium">
                <Lock className="w-4 h-4 text-primary" />
                Privacy Policy
              </div>
              <p>
                We collect and process your personal data to provide our services. This includes
                your name, email, usage data, and device information. Your data is stored securely
                and is not shared with third parties without your explicit consent.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <Checkbox
                  id="privacy"
                  checked={privacyAccepted}
                  onCheckedChange={(v) => setPrivacyAccepted(v === true)}
                />
                <label htmlFor="privacy" className="text-xs cursor-pointer">
                  I agree to the Privacy Policy
                </label>
              </div>
            </div>

            {/* DPDP Act */}
            <div className="rounded-lg border p-3 space-y-2 border-primary/30 bg-primary/5">
              <div className="flex items-center gap-2 text-foreground font-medium">
                <Shield className="w-4 h-4 text-primary" />
                Digital Personal Data Protection Act (DPDP), 2023
              </div>
              <p>
                In accordance with the Digital Personal Data Protection Act, 2023 (India), we
                process your personal data only for lawful purposes with your consent. You have
                the right to access, correct, erase, and port your data. You may withdraw consent
                at any time by contacting our Data Protection Officer.
              </p>
              <ul className="list-disc pl-4 space-y-1 text-xs">
                <li>Data is processed only for stated purposes</li>
                <li>You can request data deletion at any time</li>
                <li>Data breach notifications within 72 hours</li>
                <li>No cross-border transfer without adequate safeguards</li>
              </ul>
              <div className="flex items-center gap-2 pt-1">
                <Checkbox
                  id="dpdp"
                  checked={dpdpAccepted}
                  onCheckedChange={(v) => setDpdpAccepted(v === true)}
                />
                <label htmlFor="dpdp" className="text-xs cursor-pointer">
                  I consent to data processing under the DPDP Act
                </label>
              </div>
            </div>
          </div>
        </ScrollArea>

        <div className="pt-2">
          <Button
            className="w-full"
            disabled={!allAccepted || isSubmitting}
            onClick={handleAccept}
          >
            {isSubmitting ? 'Saving...' : 'Accept & Continue'}
          </Button>
          <p className="text-[10px] text-muted-foreground text-center mt-2">
            Consent version {CURRENT_CONSENT_VERSION} · Your agreement is logged for compliance.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DPDPConsentDialog;
