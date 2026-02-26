import React from 'react';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useUsers } from '@/hooks/useUsers';
import { UseFormReturn } from 'react-hook-form';
import { useAuth } from '@/contexts/AuthContext';
import { isManagerRole } from '@/types/crm';
import { Badge } from '@/components/ui/badge';
import { User, Users } from 'lucide-react';

interface OwnershipSectionProps {
  form: UseFormReturn<any>;
  entityType: 'lead' | 'closure';
  showDeliveryOwner?: boolean;
  createdBy?: string;
}

export const OwnershipSection: React.FC<OwnershipSectionProps> = ({
  form,
  entityType,
  showDeliveryOwner = false,
  createdBy,
}) => {
  // Use centralized active user lists from useUsers - single source of truth from Settings
  const { salesUsers, deliveryUsers, users } = useUsers();
  const { role } = useAuth();
  const canAssign = isManagerRole(role);
  const createdByUser = users.find(u => u.id === createdBy);

  return (
    <div className="space-y-4 border rounded-lg p-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Users className="h-4 w-4" />
        Ownership
      </div>

      {createdByUser && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <User className="h-3 w-3" />
          Created by: <Badge variant="secondary">{createdByUser.full_name}</Badge>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="sales_executive_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Assigned Sales Executive</FormLabel>
              <Select 
                onValueChange={field.onChange} 
                value={field.value || ''} 
                disabled={!canAssign}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select sales executive" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {salesUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="secondary_user_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Secondary User (Optional)</FormLabel>
              <Select 
                onValueChange={field.onChange} 
                value={field.value || ''} 
                disabled={!canAssign}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select co-owner" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {salesUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {form.watch('secondary_user_id') && (
        <FormField
          control={form.control}
          name="secondary_user_access"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Secondary User Access</FormLabel>
              <Select 
                onValueChange={field.onChange} 
                value={field.value || 'read'} 
                disabled={!canAssign}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="read">Read Only</SelectItem>
                  <SelectItem value="write">Read & Write</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      {showDeliveryOwner && entityType === 'closure' && (
        <FormField
          control={form.control}
          name="delivery_owner_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Delivery Owner</FormLabel>
              <Select 
                onValueChange={field.onChange} 
                value={field.value || ''} 
                disabled={!canAssign}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Assigned after project start" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="">Not Assigned</SelectItem>
                  {deliveryUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
    </div>
  );
};

export default OwnershipSection;
