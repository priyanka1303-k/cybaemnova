import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useApiKeys, useWebhooks, WEBHOOK_EVENTS } from '@/hooks/useApiKeys';
import { Plus, Key, Webhook, Copy, Trash2, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

const ApiWebhooksTab = () => {
  const { toast } = useToast();
  const [isApiKeyDialogOpen, setIsApiKeyDialogOpen] = useState(false);
  const [isWebhookDialogOpen, setIsWebhookDialogOpen] = useState(false);
  const [newApiKey, setNewApiKey] = useState({
    key_name: '',
    rate_limit_per_minute: 60,
    rate_limit_per_day: 10000,
    expires_at: '',
  });
  const [newWebhook, setNewWebhook] = useState({
    event_type: '',
    endpoint_url: '',
  });

  const { apiKeys, isLoading: apiKeysLoading, createApiKey, revokeApiKey } = useApiKeys();
  const { webhooks, isLoading: webhooksLoading, createWebhook, toggleWebhook, deleteWebhook } = useWebhooks();

  const handleCreateApiKey = () => {
    createApiKey.mutate(newApiKey, {
      onSuccess: () => {
        setIsApiKeyDialogOpen(false);
        setNewApiKey({
          key_name: '',
          rate_limit_per_minute: 60,
          rate_limit_per_day: 10000,
          expires_at: '',
        });
      },
    });
  };

  const handleCreateWebhook = () => {
    createWebhook.mutate(newWebhook, {
      onSuccess: () => {
        setIsWebhookDialogOpen(false);
        setNewWebhook({ event_type: '', endpoint_url: '' });
      },
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'Copied to clipboard' });
  };

  return (
    <div className="space-y-6">
      {/* API Keys Section */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" /> API Keys
              </CardTitle>
              <CardDescription>Manage API keys for programmatic access</CardDescription>
            </div>
            <Dialog open={isApiKeyDialogOpen} onOpenChange={setIsApiKeyDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" /> Create API Key
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create API Key</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Key Name</Label>
                    <Input
                      value={newApiKey.key_name}
                      onChange={(e) => setNewApiKey({ ...newApiKey, key_name: e.target.value })}
                      placeholder="e.g., Production API Key"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Rate Limit / Minute</Label>
                      <Input
                        type="number"
                        value={newApiKey.rate_limit_per_minute}
                        onChange={(e) => setNewApiKey({ ...newApiKey, rate_limit_per_minute: parseInt(e.target.value) || 60 })}
                      />
                    </div>
                    <div>
                      <Label>Rate Limit / Day</Label>
                      <Input
                        type="number"
                        value={newApiKey.rate_limit_per_day}
                        onChange={(e) => setNewApiKey({ ...newApiKey, rate_limit_per_day: parseInt(e.target.value) || 10000 })}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Expires At (optional)</Label>
                    <Input
                      type="datetime-local"
                      value={newApiKey.expires_at}
                      onChange={(e) => setNewApiKey({ ...newApiKey, expires_at: e.target.value })}
                    />
                  </div>
                  <Button onClick={handleCreateApiKey} disabled={!newApiKey.key_name || createApiKey.isPending}>
                    Create Key
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {apiKeysLoading ? (
            <div className="text-center py-4 text-muted-foreground">Loading...</div>
          ) : apiKeys.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">No API keys created yet</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Key Prefix</TableHead>
                  <TableHead>Rate Limits</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {apiKeys.map((key) => (
                  <TableRow key={key.id}>
                    <TableCell className="font-medium">{key.key_name}</TableCell>
                    <TableCell>
                      <code className="bg-muted px-2 py-1 rounded">{key.api_key_prefix}...</code>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 ml-1"
                        onClick={() => copyToClipboard(key.api_key_prefix)}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">
                        {key.rate_limit_per_minute}/min, {key.rate_limit_per_day}/day
                      </span>
                    </TableCell>
                    <TableCell>{key.usage_count.toLocaleString()} requests</TableCell>
                    <TableCell>
                      <Badge variant={key.is_active ? 'default' : 'secondary'}>
                        {key.is_active ? 'Active' : 'Revoked'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {key.is_active && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => revokeApiKey.mutate(key.id)}
                        >
                          Revoke
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Webhooks Section */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Webhook className="h-5 w-5" /> Webhook Subscriptions
              </CardTitle>
              <CardDescription>Configure webhooks for real-time event notifications</CardDescription>
            </div>
            <Dialog open={isWebhookDialogOpen} onOpenChange={setIsWebhookDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" /> Add Webhook
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Webhook</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Event Type</Label>
                    <Select
                      value={newWebhook.event_type}
                      onValueChange={(v) => setNewWebhook({ ...newWebhook, event_type: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select event" />
                      </SelectTrigger>
                      <SelectContent>
                        {WEBHOOK_EVENTS.map((event) => (
                          <SelectItem key={event.key} value={event.key}>
                            {event.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Endpoint URL</Label>
                    <Input
                      value={newWebhook.endpoint_url}
                      onChange={(e) => setNewWebhook({ ...newWebhook, endpoint_url: e.target.value })}
                      placeholder="https://your-server.com/webhook"
                    />
                  </div>
                  <Button
                    onClick={handleCreateWebhook}
                    disabled={!newWebhook.event_type || !newWebhook.endpoint_url || createWebhook.isPending}
                  >
                    Create Webhook
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {webhooksLoading ? (
            <div className="text-center py-4 text-muted-foreground">Loading...</div>
          ) : webhooks.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">No webhooks configured</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Endpoint</TableHead>
                  <TableHead>Last Triggered</TableHead>
                  <TableHead>Failures</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {webhooks.map((webhook) => (
                  <TableRow key={webhook.id}>
                    <TableCell>
                      <Badge variant="outline">{webhook.event_type}</Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      <code className="text-xs">{webhook.endpoint_url}</code>
                    </TableCell>
                    <TableCell>
                      {webhook.last_triggered_at
                        ? format(new Date(webhook.last_triggered_at), 'MMM d, h:mm a')
                        : 'Never'}
                    </TableCell>
                    <TableCell>
                      {webhook.failure_count > 0 ? (
                        <Badge variant="destructive">{webhook.failure_count}</Badge>
                      ) : (
                        <span className="text-muted-foreground">0</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={webhook.is_active}
                        onCheckedChange={(v) => toggleWebhook.mutate({ id: webhook.id, isActive: v })}
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteWebhook.mutate(webhook.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ApiWebhooksTab;
