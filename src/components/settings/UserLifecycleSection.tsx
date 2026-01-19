import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useRoleGovernance, LIFECYCLE_STATES, LifecycleState } from '@/hooks/useRoleGovernance';
import { useEnhancedUsers } from '@/hooks/useEnhancedUsers';
import { UserCog, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';

export const UserLifecycleSection: React.FC = () => {
  const { updateUserLifecycle } = useRoleGovernance();
  const { users } = useEnhancedUsers();
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    lifecycleState: '' as LifecycleState,
    pipStartDate: '',
    noticePeriodStart: '',
    noticePeriodEnd: '',
  });

  const selectedUser = users.find(u => u.id === selectedUserId);
  const currentLifecycleState = (selectedUser as any)?.lifecycle_state || 'active';

  const handleLifecycleChange = async () => {
    if (!selectedUserId || !formData.lifecycleState) return;

    await updateUserLifecycle.mutateAsync({
      userId: selectedUserId,
      lifecycleState: formData.lifecycleState,
      pipStartDate: formData.pipStartDate || undefined,
      noticePeriodStart: formData.noticePeriodStart || undefined,
      noticePeriodEnd: formData.noticePeriodEnd || undefined,
    });

    setDialogOpen(false);
    setSelectedUserId('');
    setFormData({ lifecycleState: '' as LifecycleState, pipStartDate: '', noticePeriodStart: '', noticePeriodEnd: '' });
  };

  const getLifecycleInfo = (state: string) => {
    return LIFECYCLE_STATES.find(s => s.value === state) || LIFECYCLE_STATES[1]; // Default to 'active'
  };

  // Group users by lifecycle state
  const usersByState = LIFECYCLE_STATES.map(state => ({
    ...state,
    users: users.filter(u => ((u as any).lifecycle_state || 'active') === state.value),
  }));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <UserCog className="h-5 w-5" />
              User Lifecycle Management
            </CardTitle>
            <CardDescription>
              Manage user states: Onboarding, Active, PIP, Notice Period, Exited
            </CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                Change User Lifecycle
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Change User Lifecycle State</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Select User *</Label>
                  <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select user" />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map((user) => {
                        const state = getLifecycleInfo((user as any).lifecycle_state || 'active');
                        return (
                          <SelectItem key={user.id} value={user.id}>
                            <div className="flex items-center gap-2">
                              <span>{user.full_name}</span>
                              <Badge className={`${state.color} text-xs`}>{state.label}</Badge>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                {selectedUser && (
                  <div className="p-3 rounded-lg bg-muted/50 border">
                    <p className="text-sm">
                      Current State: <Badge className={getLifecycleInfo(currentLifecycleState).color}>
                        {getLifecycleInfo(currentLifecycleState).label}
                      </Badge>
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>New Lifecycle State *</Label>
                  <Select 
                    value={formData.lifecycleState} 
                    onValueChange={(val) => setFormData({ ...formData, lifecycleState: val as LifecycleState })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select new state" />
                    </SelectTrigger>
                    <SelectContent>
                      {LIFECYCLE_STATES.map((state) => (
                        <SelectItem key={state.value} value={state.value}>
                          <div className="flex items-center gap-2">
                            <Badge className={`${state.color} text-xs`}>{state.label}</Badge>
                            <span className="text-muted-foreground text-xs">{state.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {formData.lifecycleState === 'on_pip' && (
                  <div className="space-y-2">
                    <Label>PIP Start Date</Label>
                    <Input
                      type="date"
                      value={formData.pipStartDate}
                      onChange={(e) => setFormData({ ...formData, pipStartDate: e.target.value })}
                    />
                  </div>
                )}

                {formData.lifecycleState === 'notice_period' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Notice Period Start</Label>
                      <Input
                        type="date"
                        value={formData.noticePeriodStart}
                        onChange={(e) => setFormData({ ...formData, noticePeriodStart: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Notice Period End</Label>
                      <Input
                        type="date"
                        value={formData.noticePeriodEnd}
                        onChange={(e) => setFormData({ ...formData, noticePeriodEnd: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {(formData.lifecycleState === 'exited' || formData.lifecycleState === 'disabled') && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-red-800">Warning: This action will:</p>
                        <ul className="text-sm text-red-700 mt-1 list-disc pl-4">
                          <li>Immediately freeze the user's access</li>
                          <li>Remove from active assignments</li>
                          <li>Preserve all historical data</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleLifecycleChange}
                  disabled={updateUserLifecycle.isPending || !selectedUserId || !formData.lifecycleState}
                  variant={formData.lifecycleState === 'exited' ? 'destructive' : 'default'}
                >
                  {updateUserLifecycle.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Update Lifecycle
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {usersByState.map((state) => (
            <div key={state.value} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <Badge className={state.color}>{state.label}</Badge>
                <span className="text-sm font-medium">{state.users.length}</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">{state.description}</p>
              {state.users.length > 0 ? (
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {state.users.slice(0, 5).map((user) => (
                    <div key={user.id} className="text-sm flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-current opacity-50"></div>
                      {user.full_name}
                    </div>
                  ))}
                  {state.users.length > 5 && (
                    <p className="text-xs text-muted-foreground">+{state.users.length - 5} more</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No users</p>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default UserLifecycleSection;
