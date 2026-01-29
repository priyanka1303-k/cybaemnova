import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { MultiSelect } from '@/components/ui/multi-select';
import { useClosures } from '@/hooks/useClosures';
import { useServices } from '@/hooks/useServices';
import { useIndustries } from '@/hooks/useIndustries';
import { PAYMENT_STATUS_LABELS, PAYMENT_MODE_LABELS, CURRENCY_OPTIONS } from '@/types/crm';
import { Loader2, ArrowRightCircle } from 'lucide-react';
import { GlobalClientSelector } from '@/components/clients/GlobalClientSelector';

const closureSchema = z.object({
  client_id: z.string().optional(),
  business_name: z.string().min(1, 'Business name is required').max(200),
  mobile: z.string().min(10, 'Valid mobile number required').max(15),
  client_email: z.string().email().optional().or(z.literal('')),
  industry_id: z.string().optional(),
  selected_services: z.array(z.string()),
  amount: z.coerce.number().min(1, 'Amount must be greater than 0'),
  currency: z.string().min(1, 'Currency is required'),
  payment_status: z.enum(['pending', 'received']),
  payment_mode: z.enum(['upi', 'bank', 'cash']).optional(),
  wrong_commitment: z.boolean(),
  remarks: z.string().max(500).optional(),
});

type ClosureFormData = z.infer<typeof closureSchema>;

interface ConvertToClosureDialogProps {
  lead: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const ConvertToClosureDialog: React.FC<ConvertToClosureDialogProps> = ({ 
  lead, 
  open, 
  onOpenChange,
  onSuccess 
}) => {
  const { createClosure } = useClosures();
  const { services } = useServices();
  const { industries } = useIndustries();

  const activeServices = services.filter(s => s.is_active);
  const activeIndustries = industries.filter(i => i.is_active);
  const serviceOptions = activeServices.map(s => ({ value: s.id, label: s.name }));

  const form = useForm<ClosureFormData>({
    resolver: zodResolver(closureSchema),
    defaultValues: {
      client_id: lead?.client_id || '',
      business_name: lead?.business_name || '',
      mobile: lead?.mobile || '',
      client_email: lead?.email || '',
      industry_id: lead?.industry_id || '',
      selected_services: lead?.interested_services || [],
      // Carry forward expected_amount from lead - NO DEFAULT
      amount: lead?.expected_amount || undefined,
      currency: lead?.expected_currency || 'INR',
      payment_status: 'pending',
      payment_mode: undefined,
      wrong_commitment: false,
      remarks: '',
    },
  });

  React.useEffect(() => {
    if (lead) {
      form.reset({
        client_id: lead.client_id || '',
        business_name: lead.business_name || '',
        mobile: lead.mobile || '',
        client_email: lead.email || '',
        industry_id: lead.industry_id || '',
        selected_services: lead.interested_services || [],
        // Carry forward expected_amount from lead - NO DEFAULT
        amount: lead.expected_amount || undefined,
        currency: lead.expected_currency || 'INR',
        payment_status: 'pending',
        payment_mode: undefined,
        wrong_commitment: false,
        remarks: '',
      });
    }
  }, [lead, form]);

  const handleClientSelect = (clientId: string | null, clientData?: any) => {
    form.setValue('client_id', clientId || '');
    if (clientData) {
      form.setValue('business_name', clientData.business_name || '');
      form.setValue('mobile', clientData.mobile || '');
      form.setValue('client_email', clientData.email || '');
      if (clientData.industry_id) {
        form.setValue('industry_id', clientData.industry_id);
      }
    }
  };

  const onSubmit = async (data: ClosureFormData) => {
    await createClosure.mutateAsync({
      business_name: data.business_name,
      mobile: data.mobile,
      client_id: data.client_id || null,
      client_email: data.client_email || null,
      industry_id: data.industry_id || null,
      selected_services: data.selected_services,
      amount: data.amount,
      currency: data.currency,
      payment_status: data.payment_status,
      payment_mode: data.payment_mode || null,
      wrong_commitment: data.wrong_commitment,
      remarks: data.remarks || null,
      lead_id: lead.id,
      // Keep client_category for backward compatibility
      client_category: lead.client_category || 'local_service',
    });
    onSuccess?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightCircle className="w-5 h-5 text-green-500" />
            Convert Lead to Deal
          </DialogTitle>
          <DialogDescription>
            Converting lead #{lead?.lead_number} - {lead?.business_name}
            {lead?.expected_amount && (
              <span className="ml-2 text-primary font-medium">
                (Expected: {CURRENCY_OPTIONS.find(c => c.value === lead.expected_currency)?.symbol || '₹'}{lead.expected_amount.toLocaleString()})
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Client Selector */}
            <FormField
              control={form.control}
              name="client_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Select Client (Business)</FormLabel>
                  <FormControl>
                    <GlobalClientSelector
                      value={field.value}
                      onSelect={handleClientSelect}
                      placeholder="Search or add client..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="business_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client / Business Name *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter business name" {...field} />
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
                    <FormLabel>Mobile Number *</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter mobile number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="client_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="Enter email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="industry_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ''}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {activeIndustries.map((industry) => (
                          <SelectItem key={industry.id} value={industry.id}>
                            {industry.name}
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
              name="selected_services"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Service Types (auto-filled from lead)</FormLabel>
                  <FormControl>
                    <MultiSelect
                      options={serviceOptions}
                      selected={field.value}
                      onChange={field.onChange}
                      placeholder="Select services..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Deal Amount *</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="Enter amount" 
                        {...field}
                        value={field.value || ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="currency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currency *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CURRENCY_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="payment_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Status *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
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
              name="payment_mode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Mode</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value || ''}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select mode" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(PAYMENT_MODE_LABELS).map(([value, label]) => (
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
              name="wrong_commitment"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Wrong Commitment</FormLabel>
                    <p className="text-sm text-muted-foreground">Check if wrong commitment was made to the client</p>
                  </div>
                </FormItem>
              )}
            />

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
              <Button type="submit" disabled={createClosure.isPending} className="bg-green-600 hover:bg-green-700">
                {createClosure.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Convert to Deal
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default ConvertToClosureDialog;
