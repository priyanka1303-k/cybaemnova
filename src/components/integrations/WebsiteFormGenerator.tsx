import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { LeadIntegrationSetting } from '@/hooks/useLeadIntegrations';

interface WebsiteFormGeneratorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  integration: LeadIntegrationSetting;
}

const WebsiteFormGenerator: React.FC<WebsiteFormGeneratorProps> = ({
  open,
  onOpenChange,
  integration,
}) => {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const apiKey = integration.api_key || integration.webhook_secret || 'YOUR_API_KEY';

  const embedCode = `<!-- Futura-IT Lead Form -->
<form id="futura-it-lead-form" onsubmit="submitLeadForm(event)">
  <input type="text" name="business_name" placeholder="Business Name" required />
  <input type="text" name="contact_person" placeholder="Your Name" required />
  <input type="tel" name="mobile" placeholder="Mobile Number" required />
  <input type="email" name="email" placeholder="Email" />
  <input type="text" name="city" placeholder="City" />
  <button type="submit">Submit</button>
</form>
<script>
async function submitLeadForm(e) {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form));
  try {
    const res = await fetch('${supabaseUrl}/functions/v1/website-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': '${apiKey}' },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (result.success) {
      alert('Thank you! We will contact you soon.');
      form.reset();
    } else {
      alert('Error: ' + (result.error || 'Please try again'));
    }
  } catch (err) { alert('Error submitting form'); }
}
</script>`;

  const copyCode = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    toast({ title: 'Code copied to clipboard' });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Website Form Generator</DialogTitle>
          <DialogDescription>
            Copy this code and paste it into your website to capture leads
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative">
            <pre className="p-4 bg-muted rounded-lg text-xs overflow-x-auto max-h-[300px]">
              {embedCode}
            </pre>
            <Button
              className="absolute top-2 right-2"
              size="sm"
              variant="secondary"
              onClick={copyCode}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>

          <div className="text-sm text-muted-foreground">
            <p><strong>Note:</strong> Customize the form styling with your own CSS. The form submits directly to the CRM API.</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WebsiteFormGenerator;
