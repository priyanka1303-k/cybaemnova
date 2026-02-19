import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, ExternalLink, Shield, Info } from 'lucide-react';
import { IntegrationMaster, PLAN_COLORS } from '@/hooks/useIntegrationCenter';

// Field definitions per integration slug
const CREDENTIAL_FIELDS: Record<string, Array<{ key: string; label: string; placeholder: string; type?: string }>> = {
  zoho_books: [
    { key: 'client_id', label: 'Client ID', placeholder: 'Zoho OAuth Client ID' },
    { key: 'client_secret', label: 'Client Secret', placeholder: 'Zoho OAuth Client Secret', type: 'password' },
    { key: 'organization_id', label: 'Organization ID', placeholder: 'Zoho Books Organization ID' },
  ],
  quickbooks: [
    { key: 'client_id', label: 'Client ID', placeholder: 'QuickBooks Client ID' },
    { key: 'client_secret', label: 'Client Secret', placeholder: 'QuickBooks Client Secret', type: 'password' },
    { key: 'realm_id', label: 'Company ID', placeholder: 'QuickBooks Company/Realm ID' },
  ],
  razorpay: [
    { key: 'key_id', label: 'API Key ID', placeholder: 'rzp_live_xxxx' },
    { key: 'key_secret', label: 'API Key Secret', placeholder: 'Razorpay Secret Key', type: 'password' },
    { key: 'webhook_secret', label: 'Webhook Secret', placeholder: 'Razorpay Webhook Secret', type: 'password' },
  ],
  stripe: [
    { key: 'publishable_key', label: 'Publishable Key', placeholder: 'pk_live_xxxx' },
    { key: 'secret_key', label: 'Secret Key', placeholder: 'sk_live_xxxx', type: 'password' },
    { key: 'webhook_secret', label: 'Webhook Secret', placeholder: 'whsec_xxxx', type: 'password' },
  ],
  paypal: [
    { key: 'client_id', label: 'Client ID', placeholder: 'PayPal Client ID' },
    { key: 'client_secret', label: 'Client Secret', placeholder: 'PayPal Client Secret', type: 'password' },
  ],
  tally: [
    { key: 'server_url', label: 'Tally Server URL', placeholder: 'http://localhost:9000' },
    { key: 'company_name', label: 'Company Name', placeholder: 'Your Tally Company' },
  ],
  gmail: [
    { key: 'client_id', label: 'OAuth Client ID', placeholder: 'Google OAuth Client ID' },
    { key: 'client_secret', label: 'OAuth Client Secret', placeholder: 'Google Client Secret', type: 'password' },
  ],
  outlook: [
    { key: 'client_id', label: 'Azure App Client ID', placeholder: 'Azure AD App Client ID' },
    { key: 'client_secret', label: 'Client Secret', placeholder: 'Azure App Secret', type: 'password' },
    { key: 'tenant_id_azure', label: 'Azure Tenant ID', placeholder: 'Azure Tenant/Directory ID' },
  ],
  smtp: [
    { key: 'host', label: 'SMTP Host', placeholder: 'smtp.gmail.com' },
    { key: 'port', label: 'Port', placeholder: '587' },
    { key: 'username', label: 'Username', placeholder: 'user@example.com' },
    { key: 'password', label: 'Password', placeholder: 'SMTP Password', type: 'password' },
    { key: 'from_email', label: 'From Email', placeholder: 'noreply@yourdomain.com' },
  ],
  twilio: [
    { key: 'account_sid', label: 'Account SID', placeholder: 'ACxxxxxxxxxxxxxxxx' },
    { key: 'auth_token', label: 'Auth Token', placeholder: 'Twilio Auth Token', type: 'password' },
    { key: 'phone_number', label: 'Phone Number', placeholder: '+1234567890' },
  ],
  whatsapp_business: [
    { key: 'phone_number_id', label: 'Phone Number ID', placeholder: 'WhatsApp Phone Number ID' },
    { key: 'access_token', label: 'Access Token', placeholder: 'WhatsApp Business API Token', type: 'password' },
    { key: 'verify_token', label: 'Webhook Verify Token', placeholder: 'Custom verification token' },
  ],
  google_meet: [
    { key: 'client_id', label: 'OAuth Client ID', placeholder: 'Google OAuth Client ID' },
    { key: 'client_secret', label: 'OAuth Client Secret', placeholder: 'Google Client Secret', type: 'password' },
  ],
  zoom: [
    { key: 'account_id', label: 'Account ID', placeholder: 'Zoom Account ID' },
    { key: 'client_id', label: 'Client ID', placeholder: 'Zoom OAuth App Client ID' },
    { key: 'client_secret', label: 'Client Secret', placeholder: 'Zoom OAuth App Secret', type: 'password' },
  ],
  meta_ads: [
    { key: 'access_token', label: 'Access Token', placeholder: 'Meta Ads Access Token', type: 'password' },
    { key: 'ad_account_id', label: 'Ad Account ID', placeholder: 'act_xxxxxxxx' },
    { key: 'app_id', label: 'App ID', placeholder: 'Meta App ID' },
    { key: 'app_secret', label: 'App Secret', placeholder: 'Meta App Secret', type: 'password' },
  ],
  google_ads: [
    { key: 'developer_token', label: 'Developer Token', placeholder: 'Google Ads Developer Token', type: 'password' },
    { key: 'client_id', label: 'OAuth Client ID', placeholder: 'Google OAuth Client ID' },
    { key: 'client_secret', label: 'OAuth Client Secret', placeholder: 'Google Client Secret', type: 'password' },
    { key: 'customer_id', label: 'Customer ID', placeholder: '123-456-7890' },
  ],
  linkedin_ads: [
    { key: 'client_id', label: 'Client ID', placeholder: 'LinkedIn App Client ID' },
    { key: 'client_secret', label: 'Client Secret', placeholder: 'LinkedIn App Secret', type: 'password' },
    { key: 'ad_account_id', label: 'Ad Account ID', placeholder: 'LinkedIn Ad Account ID' },
  ],
  aws_s3: [
    { key: 'access_key_id', label: 'Access Key ID', placeholder: 'AWS Access Key ID' },
    { key: 'secret_access_key', label: 'Secret Access Key', placeholder: 'AWS Secret Access Key', type: 'password' },
    { key: 'bucket_name', label: 'Bucket Name', placeholder: 'my-crm-documents' },
    { key: 'region', label: 'Region', placeholder: 'us-east-1' },
  ],
  google_drive: [
    { key: 'client_id', label: 'OAuth Client ID', placeholder: 'Google OAuth Client ID' },
    { key: 'client_secret', label: 'OAuth Client Secret', placeholder: 'Google Client Secret', type: 'password' },
    { key: 'folder_id', label: 'Root Folder ID', placeholder: 'Google Drive Folder ID' },
  ],
  dropbox: [
    { key: 'app_key', label: 'App Key', placeholder: 'Dropbox App Key' },
    { key: 'app_secret', label: 'App Secret', placeholder: 'Dropbox App Secret', type: 'password' },
  ],
  azure_blob: [
    { key: 'account_name', label: 'Storage Account Name', placeholder: 'myaccount' },
    { key: 'account_key', label: 'Account Key', placeholder: 'Azure Storage Account Key', type: 'password' },
    { key: 'container_name', label: 'Container Name', placeholder: 'crm-documents' },
  ],
  apollo: [
    { key: 'api_key', label: 'API Key', placeholder: 'Apollo.io API Key', type: 'password' },
  ],
  clearbit: [
    { key: 'api_key', label: 'API Key', placeholder: 'Clearbit Secret API Key', type: 'password' },
  ],
  hunter: [
    { key: 'api_key', label: 'API Key', placeholder: 'Hunter.io API Key', type: 'password' },
  ],
  builtwith: [
    { key: 'api_key', label: 'API Key', placeholder: 'BuiltWith API Key', type: 'password' },
  ],
  crunchbase: [
    { key: 'api_key', label: 'API Key', placeholder: 'Crunchbase API Key', type: 'password' },
  ],
  google_analytics: [
    { key: 'measurement_id', label: 'Measurement ID', placeholder: 'G-XXXXXXXXXX' },
    { key: 'client_id', label: 'OAuth Client ID', placeholder: 'Google OAuth Client ID' },
    { key: 'property_id', label: 'GA4 Property ID', placeholder: '123456789' },
  ],
  power_bi: [
    { key: 'workspace_id', label: 'Workspace ID', placeholder: 'Power BI Workspace ID' },
    { key: 'dataset_id', label: 'Dataset ID', placeholder: 'Power BI Dataset ID' },
    { key: 'access_token', label: 'Access Token', placeholder: 'Power BI Access Token', type: 'password' },
  ],
  webhook_export: [
    { key: 'endpoint_url', label: 'Endpoint URL', placeholder: 'https://your-endpoint.com/webhook' },
    { key: 'secret_key', label: 'Signing Secret', placeholder: 'Webhook signature secret', type: 'password' },
  ],
};

const DEFAULT_FIELDS = [
  { key: 'api_key', label: 'API Key', placeholder: 'Enter API Key', type: 'password' },
];

interface ConnectIntegrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  integration: IntegrationMaster;
  existingConfig?: Record<string, string>;
  onConnect: (credentials: Record<string, string>, syncFrequency: string) => void;
  isConnecting: boolean;
}

const ConnectIntegrationDialog: React.FC<ConnectIntegrationDialogProps> = ({
  open,
  onOpenChange,
  integration,
  existingConfig,
  onConnect,
  isConnecting,
}) => {
  const fields = CREDENTIAL_FIELDS[integration.slug] || DEFAULT_FIELDS;
  const [credentials, setCredentials] = useState<Record<string, string>>(existingConfig || {});
  const [syncFrequency, setSyncFrequency] = useState('manual');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConnect(credentials, syncFrequency);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Connect {integration.name}</DialogTitle>
          <DialogDescription>{integration.description}</DialogDescription>
        </DialogHeader>

        <Alert>
          <Shield className="h-4 w-4" />
          <AlertDescription className="text-xs">
            Credentials are stored encrypted and are never shared across tenants.
          </AlertDescription>
        </Alert>

        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <Label htmlFor={field.key}>{field.label}</Label>
              <Input
                id={field.key}
                type={field.type || 'text'}
                placeholder={field.placeholder}
                value={credentials[field.key] || ''}
                onChange={(e) => setCredentials((prev) => ({ ...prev, [field.key]: e.target.value }))}
              />
            </div>
          ))}

          <div className="space-y-1.5">
            <Label>Sync Frequency</Label>
            <Select value={syncFrequency} onValueChange={setSyncFrequency}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="manual">Manual</SelectItem>
                <SelectItem value="hourly">Every Hour</SelectItem>
                <SelectItem value="daily">Daily</SelectItem>
                <SelectItem value="realtime">Real-time</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Button type="submit" className="flex-1" disabled={isConnecting}>
              {isConnecting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {existingConfig ? 'Update Credentials' : 'Connect Integration'}
            </Button>
            {integration.docs_url && (
              <Button type="button" variant="outline" size="icon" asChild>
                <a href={integration.docs_url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            )}
          </div>
        </form>

        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Info className="h-3 w-3" />
          <span>Requires <Badge variant="outline" className={`text-xs ${PLAN_COLORS[integration.required_plan]}`}>{integration.required_plan}</Badge> plan or higher</span>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ConnectIntegrationDialog;
