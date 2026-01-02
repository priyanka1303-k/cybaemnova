import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Copy, Eye, EyeOff, RefreshCw, ExternalLink } from 'lucide-react';
import { useLeadIntegrations, LeadIntegrationSetting } from '@/hooks/useLeadIntegrations';
import { useToast } from '@/hooks/use-toast';

interface LeadIntegrationConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  integration: LeadIntegrationSetting;
}

const LeadIntegrationConfigDialog: React.FC<LeadIntegrationConfigDialogProps> = ({
  open,
  onOpenChange,
  integration,
}) => {
  const { toast } = useToast();
  const { updateIntegration, regenerateSecret, regenerateApiKey } = useLeadIntegrations();
  const [showSecret, setShowSecret] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

  const getWebhookUrl = () => {
    switch (integration.integration_name) {
      case 'meta':
        return `${supabaseUrl}/functions/v1/meta-webhook`;
      case 'google_ads':
        return `${supabaseUrl}/functions/v1/google-ads-webhook`;
      case 'linkedin':
        return `${supabaseUrl}/functions/v1/linkedin-webhook`;
      case 'website':
        return `${supabaseUrl}/functions/v1/website-lead`;
      case 'custom_api':
        return `${supabaseUrl}/functions/v1/custom-lead-api`;
      default:
        return '';
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} copied to clipboard` });
  };

  const renderMetaConfig = () => (
    <div className="space-y-4">
      <div>
        <Label>Webhook URL</Label>
        <div className="flex gap-2 mt-1">
          <Input value={getWebhookUrl()} readOnly className="font-mono text-sm" />
          <Button variant="outline" size="icon" onClick={() => copyToClipboard(getWebhookUrl(), 'Webhook URL')}>
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-1">Add this URL to your Meta Business settings</p>
      </div>

      <div>
        <Label>Verify Token</Label>
        <div className="flex gap-2 mt-1">
          <Input 
            value={showSecret ? (integration.webhook_secret || '') : '••••••••••••••••'} 
            readOnly 
            className="font-mono text-sm" 
          />
          <Button variant="outline" size="icon" onClick={() => setShowSecret(!showSecret)}>
            {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          <Button variant="outline" size="icon" onClick={() => copyToClipboard(integration.webhook_secret || '', 'Verify Token')}>
            <Copy className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => regenerateSecret.mutate(integration.id)}
            disabled={regenerateSecret.isPending}
          >
            <RefreshCw className={`h-4 w-4 ${regenerateSecret.isPending ? 'animate-spin' : ''}`} />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-1">Use this as the verify token when setting up the webhook</p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Setup Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
            <li>Go to Meta Business Suite → All Tools → Leads Center</li>
            <li>Click "CRM Setup" and select "Connect another CRM"</li>
            <li>Paste the Webhook URL above</li>
            <li>Enter the Verify Token</li>
            <li>Select the Lead Forms to sync</li>
            <li>Save and test the connection</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );

  const renderGoogleAdsConfig = () => (
    <div className="space-y-4">
      <div>
        <Label>Webhook URL</Label>
        <div className="flex gap-2 mt-1">
          <Input value={getWebhookUrl()} readOnly className="font-mono text-sm" />
          <Button variant="outline" size="icon" onClick={() => copyToClipboard(getWebhookUrl(), 'Webhook URL')}>
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div>
        <Label>Webhook Secret</Label>
        <div className="flex gap-2 mt-1">
          <Input 
            value={showSecret ? (integration.webhook_secret || '') : '••••••••••••••••'} 
            readOnly 
            className="font-mono text-sm" 
          />
          <Button variant="outline" size="icon" onClick={() => setShowSecret(!showSecret)}>
            {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          <Button variant="outline" size="icon" onClick={() => copyToClipboard(integration.webhook_secret || '', 'Secret')}>
            <Copy className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => regenerateSecret.mutate(integration.id)}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Include this in the <code className="bg-muted px-1 rounded">x-webhook-secret</code> header
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Setup Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <ol className="list-decimal list-inside space-y-1">
            <li>Go to Google Ads → Tools & Settings → Lead form extensions</li>
            <li>Create or edit a Lead Form</li>
            <li>Under "Lead delivery", select "Webhook"</li>
            <li>Paste the Webhook URL</li>
            <li>Add the Webhook Secret as a custom header</li>
            <li>Save and test</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );

  const renderLinkedInConfig = () => (
    <div className="space-y-4">
      <div>
        <Label>Webhook URL</Label>
        <div className="flex gap-2 mt-1">
          <Input value={getWebhookUrl()} readOnly className="font-mono text-sm" />
          <Button variant="outline" size="icon" onClick={() => copyToClipboard(getWebhookUrl(), 'Webhook URL')}>
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div>
        <Label>Webhook Secret</Label>
        <div className="flex gap-2 mt-1">
          <Input 
            value={showSecret ? (integration.webhook_secret || '') : '••••••••••••••••'} 
            readOnly 
            className="font-mono text-sm" 
          />
          <Button variant="outline" size="icon" onClick={() => setShowSecret(!showSecret)}>
            {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          <Button variant="outline" size="icon" onClick={() => copyToClipboard(integration.webhook_secret || '', 'Secret')}>
            <Copy className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => regenerateSecret.mutate(integration.id)}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Setup Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <ol className="list-decimal list-inside space-y-1">
            <li>Go to LinkedIn Campaign Manager</li>
            <li>Navigate to Account Assets → Lead Gen Forms</li>
            <li>Create or edit a form</li>
            <li>Under "Lead notifications", enable webhooks</li>
            <li>Add the Webhook URL with the secret header</li>
            <li>Test the integration</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );

  const renderWebsiteConfig = () => (
    <div className="space-y-4">
      <div>
        <Label>API Endpoint</Label>
        <div className="flex gap-2 mt-1">
          <Input value={getWebhookUrl()} readOnly className="font-mono text-sm" />
          <Button variant="outline" size="icon" onClick={() => copyToClipboard(getWebhookUrl(), 'API Endpoint')}>
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div>
        <Label>API Key</Label>
        <div className="flex gap-2 mt-1">
          <Input 
            value={showApiKey ? (integration.api_key || integration.webhook_secret || '') : '••••••••••••••••'} 
            readOnly 
            className="font-mono text-sm" 
          />
          <Button variant="outline" size="icon" onClick={() => setShowApiKey(!showApiKey)}>
            {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
          <Button variant="outline" size="icon" onClick={() => copyToClipboard(integration.api_key || integration.webhook_secret || '', 'API Key')}>
            <Copy className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => regenerateApiKey.mutate(integration.id)}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">API Request Example</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="p-3 bg-muted rounded text-xs overflow-x-auto">
{`POST ${getWebhookUrl()}
Content-Type: application/json
x-api-key: ${integration.api_key || integration.webhook_secret || 'YOUR_API_KEY'}

{
  "business_name": "Example Business",
  "contact_person": "John Doe",
  "mobile": "9876543210",
  "email": "john@example.com",
  "city": "Mumbai",
  "expected_amount": 25000,
  "utm_source": "google",
  "utm_campaign": "summer_sale"
}`}
          </pre>
        </CardContent>
      </Card>
    </div>
  );

  const renderCustomApiConfig = () => (
    <div className="space-y-4">
      <Tabs defaultValue="endpoint">
        <TabsList className="grid grid-cols-2">
          <TabsTrigger value="endpoint">Endpoint</TabsTrigger>
          <TabsTrigger value="docs">Documentation</TabsTrigger>
        </TabsList>

        <TabsContent value="endpoint" className="space-y-4 pt-4">
          <div>
            <Label>API Endpoint</Label>
            <div className="flex gap-2 mt-1">
              <Input value={getWebhookUrl()} readOnly className="font-mono text-sm" />
              <Button variant="outline" size="icon" onClick={() => copyToClipboard(getWebhookUrl(), 'Endpoint')}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div>
            <Label>API Key</Label>
            <div className="flex gap-2 mt-1">
              <Input 
                value={showApiKey ? (integration.api_key || integration.webhook_secret || '') : '••••••••••••••••'} 
                readOnly 
                className="font-mono text-sm" 
              />
              <Button variant="outline" size="icon" onClick={() => setShowApiKey(!showApiKey)}>
                {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
              <Button variant="outline" size="icon" onClick={() => copyToClipboard(integration.api_key || integration.webhook_secret || '', 'API Key')}>
                <Copy className="h-4 w-4" />
              </Button>
              <Button 
                variant="outline" 
                size="icon" 
                onClick={() => regenerateApiKey.mutate(integration.id)}
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="docs" className="space-y-4 pt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Request Format</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="p-3 bg-muted rounded text-xs overflow-x-auto">
{`POST ${getWebhookUrl()}

Headers:
  Content-Type: application/json
  x-api-key: YOUR_API_KEY
  
  OR
  
  Authorization: Bearer YOUR_API_KEY

Body (JSON):
{
  // Required
  "business_name": "string",
  "contact_person": "string",
  "mobile": "string (min 10 digits)",
  
  // Optional
  "email": "string",
  "city": "string",
  "client_category": "local_service|clinic|real_estate|restaurant|coaching|manufacturer",
  "interested_services": ["service1", "service2"],
  "expected_amount": number,
  "expected_currency": "INR|USD|AED|EUR|GBP",
  "remarks": "string",
  "source_name": "string (for tracking)",
  "campaign_name": "string",
  "ad_name": "string",
  "external_id": "string (your reference ID)"
}`}
              </pre>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Response Format</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="p-3 bg-muted rounded text-xs overflow-x-auto">
{`// Success (200)
{
  "success": true,
  "data": {
    "lead_id": "uuid",
    "lead_number": 123,
    "is_duplicate": false,
    "duplicate_of": null,
    "assigned_to": "sales_exec_id",
    "status": "new"
  }
}

// Error (400/401/500)
{
  "error": "Error message",
  "errors": ["field1 is required", "..."],
  "required_fields": ["business_name", "contact_person", "mobile"]
}`}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );

  const renderConfig = () => {
    switch (integration.integration_name) {
      case 'meta':
        return renderMetaConfig();
      case 'google_ads':
        return renderGoogleAdsConfig();
      case 'linkedin':
        return renderLinkedInConfig();
      case 'website':
        return renderWebsiteConfig();
      case 'custom_api':
        return renderCustomApiConfig();
      default:
        return <p>Configuration not available</p>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Configure {integration.display_name}
            <Badge variant={integration.is_enabled ? 'default' : 'secondary'}>
              {integration.is_enabled ? 'Enabled' : 'Disabled'}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Set up the integration to automatically capture leads
          </DialogDescription>
        </DialogHeader>

        {renderConfig()}
      </DialogContent>
    </Dialog>
  );
};

export default LeadIntegrationConfigDialog;
