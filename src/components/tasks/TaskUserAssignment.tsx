import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Check, Plus, X, Users } from 'lucide-react';
import { useUsers } from '@/hooks/useUsers';

interface AssignedUser {
  id: string;
  user_id: string;
  full_name?: string;
}

interface TaskUserAssignmentProps {
  assignedUsers: AssignedUser[];
  onAssign: (userId: string) => void;
  onRemove: (assignmentId: string) => void;
  compact?: boolean;
}

const getInitials = (name?: string) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

const TaskUserAssignment = ({ assignedUsers, onAssign, onRemove, compact }: TaskUserAssignmentProps) => {
  const [open, setOpen] = useState(false);
  const { activeUsers } = useUsers();

  const assignedUserIds = new Set(assignedUsers.map(u => u.user_id));

  return (
    <div className="space-y-2">
      {!compact && (
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Assigned Users</span>
        </div>
      )}

      <div className="flex items-center gap-1 flex-wrap">
        {assignedUsers.map((au) => (
          <Badge key={au.id} variant="secondary" className="flex items-center gap-1 pr-1">
            <Avatar className="h-5 w-5">
              <AvatarFallback className="text-[9px]">{getInitials(au.full_name)}</AvatarFallback>
            </Avatar>
            <span className="text-xs">{au.full_name || 'Unknown'}</span>
            <button
              onClick={(e) => { e.stopPropagation(); onRemove(au.id); }}
              className="ml-0.5 rounded-full hover:bg-destructive/20 p-0.5"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-7 gap-1">
              <Plus className="h-3 w-3" /> Assign
            </Button>
          </PopoverTrigger>
          <PopoverContent className="p-0 w-56 z-50 bg-background" align="start">
            <Command>
              <CommandInput placeholder="Search users..." />
              <CommandList>
                <CommandEmpty>No users found.</CommandEmpty>
                <CommandGroup>
                  {activeUsers.map((user) => {
                    const isAssigned = assignedUserIds.has(user.id);
                    return (
                      <CommandItem
                        key={user.id}
                        onSelect={() => {
                          if (!isAssigned) {
                            onAssign(user.id);
                          }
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
      </div>
    </div>
  );
};

export default TaskUserAssignment;
