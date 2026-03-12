import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Check, Plus, X, Users } from 'lucide-react';
import { useUsers } from '@/hooks/useUsers';
import { useEntityAssignments } from '@/hooks/useEntityAssignments';
import { useAuth } from '@/contexts/AuthContext';

interface AssignedUsersSectionProps {
  entityType: 'lead' | 'closure' | 'prospect' | 'purchase_request' | 'purchase_order' | 'vendor' | 'purchase_task';
  entityId: string;
}

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

export const AssignedUsersSection: React.FC<AssignedUsersSectionProps> = ({ entityType, entityId }) => {
  const [open, setOpen] = useState(false);
  const { assignments, assignUser, removeAssignment } = useEntityAssignments(entityType, entityId);
  const { salesUsers, deliveryUsers } = useUsers();
  const { role } = useAuth();
  const canAssign = role === 'admin' || role === 'branch_manager' || role === 'sales_manager' || role === 'sales_executive' || role === 'tenant_admin';

  const allUsers = [...salesUsers, ...deliveryUsers].filter(
    (u, i, arr) => arr.findIndex(x => x.id === u.id) === i
  );
  const assignedUserIds = new Set(assignments.map(a => a.user_id));

  return (
    <div className="space-y-3 border rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Users className="h-4 w-4" />
          Assigned Users ({assignments.length})
        </div>
        {canAssign && (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-7 gap-1">
                <Plus className="h-3 w-3" /> Assign
              </Button>
            </PopoverTrigger>
            <PopoverContent className="p-0 w-56 z-50 bg-background" align="end">
              <Command>
                <CommandInput placeholder="Search users..." />
                <CommandList>
                  <CommandEmpty>No users found.</CommandEmpty>
                  <CommandGroup>
                    {allUsers.map((user) => {
                      const isAssigned = assignedUserIds.has(user.id);
                      return (
                        <CommandItem
                          key={user.id}
                          onSelect={() => {
                            if (!isAssigned) assignUser.mutate(user.id);
                            setOpen(false);
                          }}
                          disabled={isAssigned}
                          className="flex items-center gap-2"
                        >
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-[10px]">{getInitials(user.full_name)}</AvatarFallback>
                          </Avatar>
                          <span className="text-sm">{user.full_name}</span>
                          {isAssigned && <Check className="h-3 w-3 ml-auto text-primary" />}
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        )}
      </div>

      {assignments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No additional users assigned.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {assignments.map((a) => (
            <Badge key={a.id} variant="secondary" className="flex items-center gap-1 pr-1">
              <Avatar className="h-5 w-5">
                <AvatarFallback className="text-[9px]">{getInitials(a.full_name)}</AvatarFallback>
              </Avatar>
              <span className="text-xs">{a.full_name}</span>
              {canAssign && (
                <button
                  onClick={() => removeAssignment.mutate(a.id)}
                  className="ml-0.5 rounded-full hover:bg-destructive/20 p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
};

export default AssignedUsersSection;
