import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useLeads } from '@/hooks/useLeads';
import { LEAD_SOURCE_LABELS, CLIENT_CATEGORY_LABELS, CALL_STATUS_LABELS } from '@/types/crm';
import { Loader2 } from 'lucide-react';

const leadSchema = z.object({
  business_name: z.string().min(1, 'Business name is required').max(200),
  contact_person: z.string().min(1, 'Contact person is required').max(100),
  mobile: z.string().min(10, 'Valid mobile number required').max(15),
  city: z.string().min(1, 'City is required').max(100),
  lead_source: z.enum(['google_ads', 'meta', 'telecalling', 'whatsapp', 'referral']),
  client_category: z.enum(['local_service', 'clinic', 'real_estate', 'restaurant', 'coaching', 'manufacturer']),
  call_status: z.enum(['not_connected', 'interested', 'call_back', 'closed', 'lost']),
  next_followup_date: z.string().optional(),
  remarks: z.string().max(500).optional(),
});

type LeadFormData = z.infer<typeof leadSchema>;

interface EditLeadDialogProps {
  lead: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const EditLeadDialog: React.FC<EditLeadDialogProps> = ({ lead, open, onOpenChange }) => {
  const { updateLead } = useLeads();

  const form = useForm<LeadFormData>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      business_name: lead?.business_name || '',
      contact_person: lead?.contact_person || '',
      mobile: lead?.mobile || '',
      city: lead?.city || '',
      lead_source: lead?.lead_source || 'telecalling',
      client_category: lead?.client_category || 'local_service',
      call_status: lead?.call_status || 'not_connected',
      next_followup_date: lead?.next_followup_date || '',
      remarks: lead?.remarks || '',
    },
  });

  React.useEffect(() => {
    if (lead) {
      form.reset({
        business_name: lead.business_name || '',
        contact_person: lead.contact_person || '',
        mobile: lead.mobile || '',
        city: lead.city || '',
        lead_source: lead.lead_source || 'telecalling',
        client_category: lead.client_category || 'local_service',
        call_status: lead.call_status || 'not_connected',
        next_followup_date: lead.next_followup_date || '',
        remarks: lead.remarks || '',
      });
    }
  }, [lead, form]);

  const onSubmit = async (data: LeadFormData) => {
    await updateLead.mutateAsync({
      id: lead.id,
      ...data,
      next_followup_date: data.next_followup_date || null,
      remarks: data.remarks || null,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Lead #{lead?.lead_number}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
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
              <FormField
                control={form.control}
                name="contact_person"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Person *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter contact person" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="mobile"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mobile Number *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter mobile number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter city" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="lead_source"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lead Source *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select source" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(LEAD_SOURCE_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="client_category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Category *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(CLIENT_CATEGORY_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="call_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Call Status *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(CALL_STATUS_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="next_followup_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Next Follow-up Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="remarks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Remarks</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Add any notes..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateLead.isPending}>
                {updateLead.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Update Lead
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default EditLeadDialog;
