import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Lock, Unlock, AlertTriangle, Shield } from 'lucide-react';
import { format } from 'date-fns';

const LockdownPanel: React.FC = () => {
  const { tenantId, user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [lockReason, setLockReason] = useState('');

  const { data: lockdownConfig, isLoading } = useQuery({
    queryKey: ['lockdown-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('access_lockdown_config')
        .select('*')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const toggleLockdown = useMutation({
    mutationFn: async (lock: boolean) => {
      if (!tenantId || !user) throw new Error('Not authenticated');

      if (lockdownConfig) {
        const { error } = await supabase
          .from('access_lockdown_config')
          .update({
            is_locked: lock,
            locked_by: lock ? user.id : null,
            locked_at: lock ? new Date().toISOString() : null,
            lock_reason: lock ? lockReason : null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', lockdownConfig.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('access_lockdown_config')
          .insert({
            tenant_id: tenantId,
            is_locked: lock,
            locked_by: lock ? user.id : null,
            locked_at: lock ? new Date().toISOString() : null,
            lock_reason: lock ? lockReason : null,
          });
        if (error) throw error;
      }

      // Log to delivery_access_logs
      await supabase.from('delivery_access_logs').insert({
        tenant_id: tenantId,
        action_type: lock ? 'lockdown_activated' : 'lockdown_deactivated',
        performed_by: user.id,
        details: lock ? `Lockdown activated: ${lockReason}` : 'Lockdown deactivated',
        new_values: { is_locked: lock, reason: lockReason },
      });
    },
    onSuccess: (_, lock) => {
      queryClient.invalidateQueries({ queryKey: ['lockdown-config'] });
      toast({
        title: lock ? '🔒 Lockdown Activated' : '🔓 Lockdown Deactivated',
        description: lock ? 'All role and access changes are now frozen.' : 'Normal operations resumed.',
      });
      setLockReason('');
    },
    onError: (e: Error) => {
      toast({ title: 'Failed', description: e.message, variant: 'destructive' });
    },
  });

  const toggleAutoLock = useMutation({
    mutationFn: async (enabled: boolean) => {
      if (!tenantId || !user) throw new Error('Not authenticated');
      if (lockdownConfig) {
        const { error } = await supabase
          .from('access_lockdown_config')
          .update({ auto_lock_on_violations: enabled, updated_at: new Date().toISOString() })
          .eq('id', lockdownConfig.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('access_lockdown_config')
          .insert({ tenant_id: tenantId, auto_lock_on_violations: enabled });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lockdown-config'] });
      toast({ title: 'Auto-lock setting updated' });
    },
  });

  const updateThreshold = useMutation({
    mutationFn: async (threshold: number) => {
      if (!lockdownConfig) return;
      const { error } = await supabase
        .from('access_lockdown_config')
        .update({ violation_threshold: threshold, updated_at: new Date().toISOString() })
        .eq('id', lockdownConfig.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lockdown-config'] });
    },
  });

  const isLocked = lockdownConfig?.is_locked ?? false;

  return (
    <div className="space-y-4">
      {/* Current Status */}
      <Card className={isLocked ? 'border-red-500/50 bg-red-500/5' : ''}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            {isLocked ? <Lock className="h-4.5 w-4.5 text-red-500" /> : <Unlock className="h-4.5 w-4.5 text-green-500" />}
            Emergency Lockdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium">
                Status: {isLocked ? (
                  <Badge variant="destructive" className="ml-2">LOCKED</Badge>
                ) : (
                  <Badge className="ml-2 bg-green-500/20 text-green-700">NORMAL</Badge>
                )}
              </p>
              {isLocked && lockdownConfig?.locked_at && (
                <p className="text-xs text-muted-foreground mt-1">
                  Locked at {format(new Date(lockdownConfig.locked_at), 'dd MMM yyyy HH:mm')}
                  {lockdownConfig.lock_reason && ` — ${lockdownConfig.lock_reason}`}
                </p>
              )}
            </div>
          </div>

          {isLocked ? (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-red-700 dark:text-red-400">Lockdown Active</p>
                    <ul className="text-xs text-muted-foreground mt-1 space-y-0.5">
                      <li>• All role changes are frozen</li>
                      <li>• ACL modifications are blocked</li>
                      <li>• Permission matrix is read-only</li>
                      <li>• Only Super Admin / Tenant Admin can deactivate</li>
                    </ul>
                  </div>
                </div>
              </div>
              <Button variant="outline" onClick={() => toggleLockdown.mutate(false)} disabled={toggleLockdown.isPending}>
                <Unlock className="h-4 w-4 mr-2" />
                Deactivate Lockdown
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <Textarea
                placeholder="Reason for lockdown (required)..."
                value={lockReason}
                onChange={e => setLockReason(e.target.value)}
                className="min-h-[60px]"
              />
              <Button
                variant="destructive"
                onClick={() => toggleLockdown.mutate(true)}
                disabled={!lockReason.trim() || toggleLockdown.isPending}
              >
                <Lock className="h-4 w-4 mr-2" />
                Activate Emergency Lockdown
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Auto-Lock Settings */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Auto-Lock Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Auto-lock on violations</p>
              <p className="text-xs text-muted-foreground">Automatically activate lockdown when violation threshold is reached</p>
            </div>
            <Switch
              checked={lockdownConfig?.auto_lock_on_violations ?? false}
              onCheckedChange={(checked) => toggleAutoLock.mutate(checked)}
            />
          </div>
          <div className="flex items-center gap-3">
            <p className="text-sm">Violation threshold:</p>
            <Input
              type="number"
              className="w-20 h-8"
              value={lockdownConfig?.violation_threshold ?? 10}
              onChange={e => updateThreshold.mutate(parseInt(e.target.value) || 10)}
              min={1}
              max={100}
            />
            <p className="text-xs text-muted-foreground">violations per hour</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default LockdownPanel;
