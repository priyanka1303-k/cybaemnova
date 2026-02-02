import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Server, ArrowRightLeft, Shield } from 'lucide-react';
import { useAdvancedDataOperations } from '@/hooks/useAdvancedDataOperations';

const ENVIRONMENTS = [
  { value: 'production', label: 'Production', color: 'bg-green-500' },
  { value: 'staging', label: 'Staging', color: 'bg-yellow-500' },
  { value: 'demo', label: 'Demo', color: 'bg-blue-500' },
  { value: 'development', label: 'Development', color: 'bg-gray-500' },
];

export default function EnvironmentConfig() {
  const { envConfig, updateEnvConfig } = useAdvancedDataOperations();

  const currentEnv = ENVIRONMENTS.find(e => e.value === envConfig?.environment_label) || ENVIRONMENTS[0];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Server className="h-5 w-5" />
          Environment Configuration
        </CardTitle>
        <CardDescription>
          Configure environment labels and cross-environment restore permissions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Environment */}
        <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/50">
          <div>
            <Label className="text-sm">Current Environment</Label>
            <p className="text-xs text-muted-foreground mt-1">
              This label identifies your current deployment
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className={`h-3 w-3 rounded-full ${currentEnv.color}`} />
            <Select
              value={envConfig?.environment_label || 'production'}
              onValueChange={(v) => updateEnvConfig.mutate({ 
                environment_label: v as 'production' | 'staging' | 'demo' | 'development' 
              })}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ENVIRONMENTS.map((env) => (
                  <SelectItem key={env.value} value={env.value}>
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${env.color}`} />
                      {env.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Cross-Environment Restore Rules */}
        <div className="space-y-3">
          <Label className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4" />
            Cross-Environment Restore Rules
          </Label>
          
          <div className="rounded-lg border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">Staging → Production</span>
              <Badge variant="outline">Allowed with confirmation</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Production → Staging</span>
              <Badge variant="secondary">Allowed</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Demo → Production</span>
              <Badge variant="destructive">Restricted</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Production → Demo</span>
              <Badge variant="secondary">Allowed (anonymized)</Badge>
            </div>
          </div>
        </div>

        <Alert>
          <Shield className="h-4 w-4" />
          <AlertTitle>Cross-Environment Safety</AlertTitle>
          <AlertDescription>
            When restoring across environments, the system will:
            <ul className="list-disc list-inside mt-2 space-y-1 text-xs">
              <li>Display a clear warning with source/target environments</li>
              <li>Require explicit confirmation of target environment</li>
              <li>Auto-create a backup of target before restore</li>
              <li>Preserve environment-specific secrets</li>
            </ul>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
