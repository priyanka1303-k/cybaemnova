import React, { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Role {
  id: string;
  role_key: string;
  role_name: string;
}

interface RoleSearchSelectProps {
  roles: Role[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
}

const RoleSearchSelect: React.FC<RoleSearchSelectProps> = ({ roles, value, onValueChange, placeholder = 'Select role...' }) => {
  const [open, setOpen] = useState(false);
  const selectedRole = roles.find(r => r.role_key === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal">
          {selectedRole?.role_name || placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search roles..." />
          <CommandList>
            <CommandEmpty>No role found.</CommandEmpty>
            <CommandGroup>
              {roles.map((role) => (
                <CommandItem
                  key={role.id}
                  value={role.role_name}
                  onSelect={() => {
                    onValueChange(role.role_key);
                    setOpen(false);
                  }}
                >
                  <Check className={cn("mr-2 h-4 w-4", value === role.role_key ? "opacity-100" : "opacity-0")} />
                  {role.role_name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export default RoleSearchSelect;
