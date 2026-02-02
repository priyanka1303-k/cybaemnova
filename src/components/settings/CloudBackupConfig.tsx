import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Cloud, Lock, HardDrive, Save, Loader2, Info } from 'lucide-react';
import { useAdvancedDataOperations } from '@/hooks/useAdvancedDataOperations';

export default function CloudBackupConfig() {
  const { cloudConfig, updateCloudConfig } = useAdvancedDataOperations();
  
  const [formData, setFormData] = useState({
    provider: 'none' as 'aws_s3' | 'azure_blob' | 'none',
    bucket_name: '',
    region: '',
    path_prefix: 'backups/',
    is_enabled: false,
    encrypt_before_upload: true,
    keep_local_copy: true,
  });

  useEffect(() => {
    if (cloudConfig) {
      setFormData({
        provider: cloudConfig.provider,
        bucket_name: cloudConfig.bucket_name || '',
        region: cloudConfig.region || '',
        path_prefix: cloudConfig.path_prefix || 'backups/',
        is_enabled: cloudConfig.is_enabled,
        encrypt_before_upload: cloudConfig.encrypt_before_upload,
        keep_local_copy: cloudConfig.keep_local_copy,
      });
    }
  }, [cloudConfig]);

  const handleSave = () => {
    updateCloudConfig.mutate(formData);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Cloud className="h-5 w-5" />
          Cloud Backup Storage
        </CardTitle>
        <CardDescription>
          Configure automatic backup uploads to AWS S3 or Azure Blob Storage
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Enable Cloud Backup</Label>
            <p className="text-sm text-muted-foreground">
              Automatically upload backups to cloud storage
            </p>
          </div>
          <Switch
            checked={formData.is_enabled}
            onCheckedChange={(checked) => setFormData({ ...formData, is_enabled: checked })}
          />
        </div>

        <Separator />

        <div className="space-y-4">
          <div className="grid gap-2">
            <Label>Cloud Provider</Label>
            <Select
              value={formData.provider}
              onValueChange={(v) => setFormData({ ...formData, provider: v as typeof formData.provider })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select provider" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None (Local Only)</SelectItem>
                <SelectItem value="aws_s3">AWS S3</SelectItem>
                <SelectItem value="azure_blob">Azure Blob Storage</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {formData.provider !== 'none' && (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-2">
                  <Label>{formData.provider === 'aws_s3' ? 'S3 Bucket Name' : 'Container Name'}</Label>
                  <Input
                    value={formData.bucket_name}
                    onChange={(e) => setFormData({ ...formData, bucket_name: e.target.value })}
                    placeholder={formData.provider === 'aws_s3' ? 'my-backup-bucket' : 'my-container'}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Region</Label>
                  <Input
                    value={formData.region}
                    onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                    placeholder={formData.provider === 'aws_s3' ? 'us-east-1' : 'eastus'}
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label>Path Prefix</Label>
                <Input
                  value={formData.path_prefix}
                  onChange={(e) => setFormData({ ...formData, path_prefix: e.target.value })}
                  placeholder="backups/"
                />
                <p className="text-xs text-muted-foreground">
                  Backups will be stored under this path in your bucket/container
                </p>
              </div>

              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Configure your cloud credentials in the Secrets section. Required: 
                  {formData.provider === 'aws_s3' 
                    ? ' AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY' 
                    : ' AZURE_STORAGE_CONNECTION_STRING'}
                </AlertDescription>
              </Alert>
            </>
          )}
        </div>

        <Separator />

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Encrypt Before Upload
              </Label>
              <p className="text-sm text-muted-foreground">
                Encrypt backups before uploading to cloud
              </p>
            </div>
            <Switch
              checked={formData.encrypt_before_upload}
              onCheckedChange={(checked) => setFormData({ ...formData, encrypt_before_upload: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="flex items-center gap-2">
                <HardDrive className="h-4 w-4" />
                Keep Local Copy
              </Label>
              <p className="text-sm text-muted-foreground">
                Maintain a local backup in addition to cloud
              </p>
            </div>
            <Switch
              checked={formData.keep_local_copy}
              onCheckedChange={(checked) => setFormData({ ...formData, keep_local_copy: checked })}
            />
          </div>
        </div>

        <Button onClick={handleSave} disabled={updateCloudConfig.isPending} className="w-full">
          {updateCloudConfig.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Configuration
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
