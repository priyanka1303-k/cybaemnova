import React, { forwardRef } from 'react';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, UserPlus } from 'lucide-react';
import { useReferenceTypes } from '@/hooks/useReferenceTypes';
import { useUsers } from '@/hooks/useUsers';
import { UseFormReturn } from 'react-hook-form';

interface ReferenceDetailsSectionProps {
  form: UseFormReturn<any>;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const ReferenceDetailsSection = forwardRef<HTMLDivElement, ReferenceDetailsSectionProps>(
  ({ form, isOpen = false, onOpenChange }, ref) => {
    const { referenceTypes } = useReferenceTypes();
    const { users } = useUsers();
    const [open, setOpen] = React.useState(isOpen);

    const handleOpenChange = (newOpen: boolean) => {
      setOpen(newOpen);
      onOpenChange?.(newOpen);
    };

    const hasReferenceData = form.watch('reference_type') || form.watch('reference_name');

    return (
      <div ref={ref}>
        <Collapsible open={open || !!hasReferenceData} onOpenChange={handleOpenChange}>
          <CollapsibleTrigger asChild>
            <Button type="button" variant="outline" className="w-full justify-between">
              <span className="flex items-center gap-2">
                <UserPlus className="h-4 w-4" />
                Reference / Referral Details
                {hasReferenceData && (
                  <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">Added</span>
                )}
              </span>
              {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-4 space-y-4 border rounded-lg p-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="reference_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reference Type</FormLabel>
                    <Select 
                      onValueChange={(val) => field.onChange(val === 'none' ? '' : val)} 
                      value={field.value || 'none'}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {referenceTypes.map((type) => (
                          <SelectItem key={type.id} value={type.name}>
                            {type.display_label}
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
            name="reference_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reference Name</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value || ''} placeholder="Name of referrer" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="reference_mobile"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reference Mobile</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value || ''} placeholder="Mobile number" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="reference_email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reference Email</FormLabel>
                <FormControl>
                  <Input {...field} value={field.value || ''} type="email" placeholder="Email address" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="reference_company"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reference Company (Optional)</FormLabel>
              <FormControl>
                <Input {...field} value={field.value || ''} placeholder="Company name" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

            <FormField
              control={form.control}
              name="internal_referrer_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Internal User Reference (Optional)</FormLabel>
                  <Select 
                    onValueChange={(val) => field.onChange(val === 'none' ? '' : val)} 
                    value={field.value || 'none'}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Link to CRM user" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.full_name} ({user.email})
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
              name="reference_notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reference Notes</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      value={field.value || ''} 
                      placeholder="Additional notes about this referral" 
                      rows={2}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CollapsibleContent>
        </Collapsible>
      </div>
    );
  }
);

ReferenceDetailsSection.displayName = 'ReferenceDetailsSection';

export default ReferenceDetailsSection;
