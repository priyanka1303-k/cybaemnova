import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Eye, EyeOff, Save, CheckCircle2 } from 'lucide-react';
import { IntegrationSetting } from '@/hooks/useIntegrationSettings';

interface PaymentGatewayConfigProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  integration: IntegrationSetting | null;
  onSave: (data: Partial<IntegrationSetting>) => void;
  isSaving: boolean;
}

const PaymentGatewayConfig: React.FC<PaymentGatewayConfigProps> = ({
  open,
  onOpenChange,
  integration,
  onSave,
  isSaving,
}) => {
  const [formData, setFormData] = useState({
    environment: 'test',
    api_key_encrypted: '',
    api_secret_encrypted: '',
    webhook_secret: '',
    default_currency: 'INR',
    is_enabled: false,
  });
  const [showApiKey, setShowApiKey] = useState(false);
  const [showApiSecret, setShowApiSecret] = useState(false);

  useEffect(() => {
    if (integration) {
      setFormData({
        environment: integration.environment || 'test',
        api_key_encrypted: integration.api_key_encrypted || '',
        api_secret_encrypted: integration.api_secret_encrypted || '',
        webhook_secret: integration.webhook_secret || '',
        default_currency: integration.default_currency || 'INR',
        is_enabled: integration.is_enabled || false,
      });
    }
  }, [integration]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      connection_status: formData.api_key_encrypted ? 'connected' : 'not_connected',
    });
  };

  const getGatewayName = () => {
    switch (integration?.integration_name) {
      case 'razorpay': return 'Razorpay';
      case 'paypal': return 'PayPal';
      case 'upi': return 'UPI Direct';
      default: return 'Payment Gateway';
    }
  };

  const getApiKeyLabel = () => {
    switch (integration?.integration_name) {
      case 'razorpay': return 'Key ID';
      case 'paypal': return 'Client ID';
      case 'upi': return 'VPA / UPI ID';
      default: return 'API Key';
    }
  };

  const getApiSecretLabel = () => {
    switch (integration?.integration_name) {
      case 'razorpay': return 'Key Secret';
      case 'paypal': return 'Client Secret';
      case 'upi': return 'Merchant Key';
      default: return 'API Secret';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Configure {getGatewayName()}</DialogTitle>
          <DialogDescription>
            Enter your API credentials to connect {getGatewayName()} with your CRM.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Environment */}
          <div className="space-y-2">
            <Label>Environment</Label>
            <Select
              value={formData.environment}
              onValueChange={(value) => setFormData({ ...formData, environment: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="test">Test / Sandbox</SelectItem>
                <SelectItem value="live">Live / Production</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* API Key */}
          <div className="space-y-2">
            <Label>{getApiKeyLabel()}</Label>
            <div className="relative">
              <Input
                type={showApiKey ? 'text' : 'password'}
                value={formData.api_key_encrypted}
                onChange={(e) => setFormData({ ...formData, api_key_encrypted: e.target.value })}
                placeholder={`Enter ${getApiKeyLabel()}`}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full"
                onClick={() => setShowApiKey(!showApiKey)}
              >
                {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {/* API Secret */}
          {integration?.integration_name !== 'upi' && (
            <div className="space-y-2">
              <Label>{getApiSecretLabel()}</Label>
              <div className="relative">
                <Input
                  type={showApiSecret ? 'text' : 'password'}
                  value={formData.api_secret_encrypted}
                  onChange={(e) => setFormData({ ...formData, api_secret_encrypted: e.target.value })}
                  placeholder={`Enter ${getApiSecretLabel()}`}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowApiSecret(!showApiSecret)}
                >
                  {showApiSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          )}

          {/* Webhook Secret */}
          <div className="space-y-2">
            <Label>Webhook Secret (Optional)</Label>
            <Input
              type="password"
              value={formData.webhook_secret}
              onChange={(e) => setFormData({ ...formData, webhook_secret: e.target.value })}
              placeholder="Enter webhook secret for payment notifications"
            />
          </div>

          {/* Default Currency */}
          <div className="space-y-2">
            <Label>Default Currency</Label>
            <Select
              value={formData.default_currency}
              onValueChange={(value) => setFormData({ ...formData, default_currency: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="INR">INR (₹)</SelectItem>
                <SelectItem value="USD">USD ($)</SelectItem>
                <SelectItem value="EUR">EUR (€)</SelectItem>
                <SelectItem value="GBP">GBP (£)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Enable Toggle */}
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div>
              <Label className="text-base">Enable Integration</Label>
              <p className="text-sm text-muted-foreground">
                When enabled, this gateway will be available for payment processing
              </p>
            </div>
            <Switch
              checked={formData.is_enabled}
              onCheckedChange={(checked) => setFormData({ ...formData, is_enabled: checked })}
            />
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Configuration
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentGatewayConfig;
