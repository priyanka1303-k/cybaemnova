import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Phone, Loader2 } from 'lucide-react';
import { useDailyCallLogs, CALL_TYPE_LABELS, CALL_OUTCOME_LABELS, CallType, CallOutcome } from '@/hooks/useDailyCallLogs';

const callSchema = z.object({
  business_name: z.string().min(1, 'Business name is required'),
  contact_person: z.string().optional(),
  mobile: z.string().min(10, 'Valid mobile number required'),
  city: z.string().optional(),
  call_type: z.enum(['cold_call', 'follow_up', 'reference'] as const),
  call_outcome: z.enum(['not_reachable', 'busy', 'call_back', 'interested', 'not_interested', 'already_client'] as const),
  call_duration_minutes: z.coerce.number().min(0).optional(),
  notes: z.string().optional(),
});

type CallFormData = z.infer<typeof callSchema>;

interface AddCallDialogProps {
  trigger?: React.ReactNode;
  onCallAdded?: (callLog: { id: string; call_outcome: CallOutcome; business_name: string; mobile: string; city?: string }) => void;
}

export const AddCallDialog: React.FC<AddCallDialogProps> = ({ trigger, onCallAdded }) => {
  const [open, setOpen] = React.useState(false);
  const { createCallLog } = useDailyCallLogs();

  const form = useForm<CallFormData>({
    resolver: zodResolver(callSchema),
    defaultValues: {
      business_name: '',
      contact_person: '',
      mobile: '',
      city: '',
      call_type: 'cold_call',
      call_outcome: 'not_reachable',
      call_duration_minutes: 0,
      notes: '',
    },
  });

  const onSubmit = async (data: CallFormData) => {
    try {
      const result = await createCallLog.mutateAsync({
        business_name: data.business_name,
        mobile: data.mobile,
        call_type: data.call_type,
        call_outcome: data.call_outcome,
        contact_person: data.contact_person,
        city: data.city,
        call_duration_minutes: data.call_duration_minutes,
        notes: data.notes,
      });
      form.reset();
      setOpen(false);
      
      // If interested, trigger conversion flow
      if (data.call_outcome === 'interested' && onCallAdded) {
        onCallAdded({
          id: result.id,
          call_outcome: result.call_outcome,
          business_name: result.business_name,
          mobile: result.mobile,
          city: result.city || undefined,
        });
      }
    } catch (error) {
      // Error handled in hook
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="lg" className="gap-2">
            <Phone className="w-5 h-5" />
            Add Call
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Log New Call
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="business_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Business Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter business name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="contact_person"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Person</FormLabel>
                    <FormControl>
                      <Input placeholder="Name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="mobile"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mobile *</FormLabel>
                    <FormControl>
                      <Input placeholder="Mobile number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City</FormLabel>
                  <FormControl>
                    <Input placeholder="City" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="call_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Call Type *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(Object.entries(CALL_TYPE_LABELS) as [CallType, string][]).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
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
                name="call_outcome"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Outcome *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(Object.entries(CALL_OUTCOME_LABELS) as [CallOutcome, string][]).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="call_duration_minutes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Duration (minutes)</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} placeholder="0" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Call notes..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full" size="lg" disabled={createCallLog.isPending}>
              {createCallLog.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save Call
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
