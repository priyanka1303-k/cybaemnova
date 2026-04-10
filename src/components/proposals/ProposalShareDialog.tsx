import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Mail, MessageCircle, Copy, Check, Send, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

interface ProposalShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proposalTitle: string;
  proposalNumber: number;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  amount: number;
  currency: string;
  companyName: string;
}

const CURRENCY_SYMBOLS: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED' };

const ProposalShareDialog: React.FC<ProposalShareDialogProps> = ({
  open, onOpenChange, proposalTitle, proposalNumber, clientName, clientEmail, clientPhone,
  amount, currency, companyName,
}) => {
  const sym = CURRENCY_SYMBOLS[currency] || currency;
  const formattedAmount = `${sym}${amount.toLocaleString('en-IN')}`;

  const [emailTo, setEmailTo] = useState(clientEmail);
  const [emailSubject, setEmailSubject] = useState(`Proposal #${proposalNumber}: ${proposalTitle}`);
  const [emailBody, setEmailBody] = useState(
    `Dear ${clientName || 'Sir/Madam'},\n\nThank you for your interest in our services.\n\nPlease find attached the proposal "${proposalTitle}" with a total investment of ${formattedAmount}.\n\nWe look forward to your positive response. Feel free to reach out if you have any questions.\n\nBest regards,\n${companyName}`
  );

  const [waPhone, setWaPhone] = useState(clientPhone?.replace(/\D/g, '') || '');
  const [waMessage, setWaMessage] = useState(
    `Hi ${clientName || ''},\n\nThank you for your interest!\n\nPlease find the proposal "${proposalTitle}" (Ref: #${proposalNumber}) for ${formattedAmount}.\n\nLooking forward to working with you.\n\nRegards,\n${companyName}`
  );

  const [copied, setCopied] = useState(false);

  const handleSendEmail = () => {
    const mailto = `mailto:${encodeURIComponent(emailTo)}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
    window.open(mailto);
    toast.success('Email client opened');
  };

  const handleSendWhatsApp = () => {
    const phone = waPhone.startsWith('+') ? waPhone.slice(1) : waPhone;
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(waMessage)}`;
    window.open(url, '_blank');
    toast.success('WhatsApp opened');
  };

  const handleCopyMessage = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Message copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Share Proposal
          </DialogTitle>
        </DialogHeader>

        {/* Proposal summary card */}
        <div className="p-3 rounded-lg bg-muted/50 border flex justify-between items-center">
          <div>
            <p className="text-sm font-semibold">{proposalTitle}</p>
            <p className="text-xs text-muted-foreground">#{proposalNumber} · {clientName || 'Client'}</p>
          </div>
          <p className="text-lg font-bold text-primary">{formattedAmount}</p>
        </div>

        <Tabs defaultValue="email" className="mt-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="email" className="gap-1.5">
              <Mail className="h-4 w-4" /> Email
            </TabsTrigger>
            <TabsTrigger value="whatsapp" className="gap-1.5">
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </TabsTrigger>
          </TabsList>

          <TabsContent value="email" className="space-y-3 mt-3">
            <div className="space-y-1.5">
              <Label className="text-xs">To</Label>
              <Input value={emailTo} onChange={(e) => setEmailTo(e.target.value)} placeholder="recipient@email.com" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Subject</Label>
              <Input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Message</Label>
                <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => handleCopyMessage(emailBody)}>
                  {copied ? <Check className="h-3 w-3 mr-1" /> : <Copy className="h-3 w-3 mr-1" />}
                  Copy
                </Button>
              </div>
              <Textarea value={emailBody} onChange={(e) => setEmailBody(e.target.value)} rows={6} className="text-sm" />
            </div>
            <p className="text-[10px] text-muted-foreground italic">
              💡 Download the PDF first, then attach it to your email manually.
            </p>
            <Button className="w-full" onClick={handleSendEmail}>
              <ExternalLink className="h-4 w-4 mr-2" /> Open Email Client
            </Button>
          </TabsContent>

          <TabsContent value="whatsapp" className="space-y-3 mt-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Phone Number (with country code)</Label>
              <Input value={waPhone} onChange={(e) => setWaPhone(e.target.value)} placeholder="919876543210" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Message</Label>
                <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => handleCopyMessage(waMessage)}>
                  {copied ? <Check className="h-3 w-3 mr-1" /> : <Copy className="h-3 w-3 mr-1" />}
                  Copy
                </Button>
              </div>
              <Textarea value={waMessage} onChange={(e) => setWaMessage(e.target.value)} rows={6} className="text-sm" />
            </div>
            <p className="text-[10px] text-muted-foreground italic">
              💡 WhatsApp Web will open with the pre-filled message. Share the PDF separately.
            </p>
            <Button className="w-full bg-green-600 hover:bg-green-700" onClick={handleSendWhatsApp}>
              <MessageCircle className="h-4 w-4 mr-2" /> Send via WhatsApp
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default ProposalShareDialog;
