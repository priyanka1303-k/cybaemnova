import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Loader2, Save, BookOpen, ExternalLink, ArrowRight } from 'lucide-react';
import { IntegrationSetting } from '@/hooks/useIntegrationSettings';
import { Card, CardContent } from '@/components/ui/card';

interface ZohoBooksConfigProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  integration: IntegrationSetting | null;
  onSave: (data: Partial<IntegrationSetting>) => void;
  isSaving: boolean;
}

const ZohoBooksConfig: React.FC<ZohoBooksConfigProps> = ({
  open,
  onOpenChange,
  integration,
  onSave,
  isSaving,
}) => {
  const [formData, setFormData] = useState({
    sync_customers: true,
    sync_invoices: true,
    sync_payments: true,
    default_currency: 'INR',
    is_enabled: false,
  });
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    if (integration) {
      setFormData({
        sync_customers: integration.sync_customers ?? true,
        sync_invoices: integration.sync_invoices ?? true,
        sync_payments: integration.sync_payments ?? true,
        default_currency: integration.default_currency || 'INR',
        is_enabled: integration.is_enabled || false,
      });
    }
  }, [integration]);

  const handleOAuthConnect = async () => {
    setIsConnecting(true);
    
    // In production, this would redirect to Zoho OAuth flow
    setTimeout(() => {
      setIsConnecting(false);
      onSave({
        connection_status: 'connected',
        oauth_access_token: 'simulated_zoho_token',
        organization_id: 'ZOHO_ORG_123',
        is_enabled: true,
      });
    }, 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  const isConnected = integration?.connection_status === 'connected';

  const fieldMappings = [
    { crm: 'Deal Business Name', zoho: 'Customer Name' },
    { crm: 'Deal Amount', zoho: 'Invoice Total' },
    { crm: 'Deal Email', zoho: 'Customer Email' },
    { crm: 'Deal Mobile', zoho: 'Customer Phone' },
    { crm: 'Payment Status', zoho: 'Invoice Status' },
    { crm: 'Payment Amount', zoho: 'Payment Amount' },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Configure Zoho Books Integration
          </DialogTitle>
          <DialogDescription>
            Sync your CRM data with Zoho Books for seamless accounting
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* OAuth Connection */}
          {!isConnected ? (
            <div className="p-6 border rounded-lg text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-orange-100 flex items-center justify-center">
                <BookOpen className="h-8 w-8 text-orange-600" />
              </div>
              <div>
                <h3 className="font-semibold">Connect Zoho Books</h3>
                <p className="text-sm text-muted-foreground">
                  Authenticate with Zoho to sync invoices and payments
                </p>
              </div>
              <Button 
                onClick={handleOAuthConnect}
                disabled={isConnecting}
                className="bg-orange-600 hover:bg-orange-700"
              >
                {isConnecting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <ExternalLink className="h-4 w-4 mr-2" />
                )}
                Connect Zoho Books
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Connected Status */}
              <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                  <BookOpen className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="font-medium text-orange-800">Zoho Books Connected</p>
                  <p className="text-sm text-orange-600">
                    Organization: {integration?.organization_id || 'Connected'}
                  </p>
                </div>
              </div>

              {/* Sync Options */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Sync Options</Label>
                
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <Label>Sync Customers</Label>
                    <p className="text-xs text-muted-foreground">
                      Auto-create customers in Zoho when deals are confirmed
                    </p>
                  </div>
                  <Switch
                    checked={formData.sync_customers}
                    onCheckedChange={(checked) => setFormData({ ...formData, sync_customers: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <Label>Sync Invoices</Label>
                    <p className="text-xs text-muted-foreground">
                      Push CRM invoices to Zoho Books automatically
                    </p>
                  </div>
                  <Switch
                    checked={formData.sync_invoices}
                    onCheckedChange={(checked) => setFormData({ ...formData, sync_invoices: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <Label>Sync Payments</Label>
                    <p className="text-xs text-muted-foreground">
                      Update Zoho invoice status when payments are received
                    </p>
                  </div>
                  <Switch
                    checked={formData.sync_payments}
                    onCheckedChange={(checked) => setFormData({ ...formData, sync_payments: checked })}
                  />
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg bg-muted">
                  <div>
                    <Label>Enable Integration</Label>
                    <p className="text-xs text-muted-foreground">Turn sync on/off</p>
                  </div>
                  <Switch
                    checked={formData.is_enabled}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_enabled: checked })}
                  />
                </div>
              </div>

              {/* Field Mapping Preview */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Field Mapping (Read-only)</Label>
                <Card>
                  <CardContent className="p-4">
                    <div className="space-y-2">
                      {fieldMappings.map((mapping, idx) => (
                        <div key={idx} className="flex items-center text-sm py-1 border-b last:border-0">
                          <span className="flex-1 font-medium">{mapping.crm}</span>
                          <ArrowRight className="h-4 w-4 mx-4 text-muted-foreground" />
                          <span className="flex-1 text-muted-foreground">{mapping.zoho}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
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
                  Save Settings
                </Button>
              </div>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ZohoBooksConfig;
