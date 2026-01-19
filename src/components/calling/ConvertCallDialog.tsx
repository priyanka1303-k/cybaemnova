import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { MultiSelect } from '@/components/ui/multi-select';
import { Users, Handshake, Loader2, AlertCircle } from 'lucide-react';
import { useDailyCallLogs } from '@/hooks/useDailyCallLogs';
import { useLeads } from '@/hooks/useLeads';
import { useClosures } from '@/hooks/useClosures';
import { useServices } from '@/hooks/useServices';
import { useIndustries } from '@/hooks/useIndustries';
import { CLIENT_CATEGORY_LABELS, CURRENCY_OPTIONS } from '@/types/crm';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { ReferenceDetailsSection } from '@/components/leads/ReferenceDetailsSection';

interface CallData {
  id: string;
  business_name: string;
  mobile: string;
  city?: string;
  contact_person?: string;
}

interface ConvertCallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  callData: CallData | null;
  conversionType: 'lead' | 'deal' | null;
}

const leadSchema = z.object({
  client_category: z.enum(['local_service', 'clinic', 'real_estate', 'restaurant', 'coaching', 'manufacturer'] as const),
  interested_services: z.array(z.string()).min(1, 'Select at least one service'),
  expected_amount: z.coerce.number().min(0).optional(),
  expected_currency: z.string().optional(),
  industry_id: z.string().optional(),
  // Reference fields
  reference_type: z.string().optional(),
  reference_name: z.string().optional(),
  reference_mobile: z.string().optional(),
  reference_email: z.string().email().optional().or(z.literal('')),
  reference_company: z.string().optional(),
  internal_referrer_id: z.string().optional(),
  reference_notes: z.string().optional(),
});

const dealSchema = z.object({
  client_category: z.enum(['local_service', 'clinic', 'real_estate', 'restaurant', 'coaching', 'manufacturer'] as const),
  selected_services: z.array(z.string()).min(1, 'Select at least one service'),
  amount: z.coerce.number().min(1, 'Deal amount is required'),
  currency: z.string().default('INR'),
  payment_status: z.enum(['pending', 'received'] as const).default('pending'),
  industry_id: z.string().optional(),
  // Reference fields
  reference_type: z.string().optional(),
  reference_name: z.string().optional(),
  reference_mobile: z.string().optional(),
  reference_email: z.string().email().optional().or(z.literal('')),
  reference_company: z.string().optional(),
  internal_referrer_id: z.string().optional(),
  reference_notes: z.string().optional(),
});

type LeadFormData = z.infer<typeof leadSchema>;
type DealFormData = z.infer<typeof dealSchema>;

export const ConvertCallDialog: React.FC<ConvertCallDialogProps> = ({
  open,
  onOpenChange,
  callData,
  conversionType,
}) => {
  const [duplicateCheck, setDuplicateCheck] = React.useState<{ exists: boolean; type?: string } | null>(null);
  const [isChecking, setIsChecking] = React.useState(false);
  
  const { convertToLead, convertToDeal } = useDailyCallLogs();
  const { createLead } = useLeads();
  const { createClosure } = useClosures();
  const { services } = useServices();
  const { industries } = useIndustries();

  const leadForm = useForm<LeadFormData>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      client_category: 'local_service',
      interested_services: [],
      expected_amount: 0,
      expected_currency: 'INR',
      industry_id: '',
      reference_type: '',
      reference_name: '',
      reference_mobile: '',
      reference_email: '',
      reference_company: '',
      internal_referrer_id: '',
      reference_notes: '',
    },
  });

  const dealForm = useForm<DealFormData>({
    resolver: zodResolver(dealSchema),
    defaultValues: {
      client_category: 'local_service',
      selected_services: [],
      amount: 0,
      currency: 'INR',
      payment_status: 'pending',
      industry_id: '',
      reference_type: '',
      reference_name: '',
      reference_mobile: '',
      reference_email: '',
      reference_company: '',
      internal_referrer_id: '',
      reference_notes: '',
    },
  });

  // Check for duplicates when dialog opens
  React.useEffect(() => {
    const checkDuplicate = async () => {
      if (!callData?.mobile || !open) return;
      
      setIsChecking(true);
      try {
        // Check leads
        const { data: existingLead } = await supabase
          .from('leads')
          .select('id')
          .eq('mobile', callData.mobile)
          .eq('is_duplicate', false)
          .maybeSingle();

        if (existingLead) {
          setDuplicateCheck({ exists: true, type: 'lead' });
          return;
        }

        // Check closures
        const { data: existingClosure } = await supabase
          .from('closures')
          .select('id')
          .eq('mobile', callData.mobile)
          .maybeSingle();

        if (existingClosure) {
          setDuplicateCheck({ exists: true, type: 'deal' });
          return;
        }

        setDuplicateCheck({ exists: false });
      } finally {
        setIsChecking(false);
      }
    };

    checkDuplicate();
  }, [callData?.mobile, open]);

  const serviceOptions = services?.map(s => ({ value: s.id, label: s.name })) || [];

  const onSubmitLead = async (data: LeadFormData) => {
    if (!callData) return;

    try {
      const leadData = {
        business_name: callData.business_name,
        contact_person: callData.contact_person || callData.business_name,
        mobile: callData.mobile,
        city: callData.city || 'Unknown',
        lead_source: 'telecalling' as const,
        client_category: data.client_category,
        interested_services: data.interested_services,
        expected_amount: data.expected_amount,
        expected_currency: data.expected_currency,
        industry_id: data.industry_id || null,
        call_status: 'interested' as const,
        // Reference fields
        reference_type: data.reference_type || null,
        reference_name: data.reference_name || null,
        reference_mobile: data.reference_mobile || null,
        reference_email: data.reference_email || null,
        reference_company: data.reference_company || null,
        internal_referrer_id: data.internal_referrer_id || null,
        reference_notes: data.reference_notes || null,
      };

      const result = await createLead.mutateAsync(leadData);
      await convertToLead.mutateAsync({ callLogId: callData.id, leadId: result.id });
      
      leadForm.reset();
      onOpenChange(false);
    } catch (error) {
      // Error handled in hooks
    }
  };

  const onSubmitDeal = async (data: DealFormData) => {
    if (!callData) return;

    try {
      const dealData = {
        business_name: callData.business_name,
        mobile: callData.mobile,
        client_category: data.client_category,
        selected_services: data.selected_services,
        amount: data.amount,
        currency: data.currency,
        payment_status: data.payment_status,
        industry_id: data.industry_id || null,
        // Reference fields
        reference_type: data.reference_type || null,
        reference_name: data.reference_name || null,
        reference_mobile: data.reference_mobile || null,
        reference_email: data.reference_email || null,
        reference_company: data.reference_company || null,
        internal_referrer_id: data.internal_referrer_id || null,
        reference_notes: data.reference_notes || null,
      };

      const result = await createClosure.mutateAsync(dealData);
      // result is { closure, userId } - extract the closure ID
      await convertToDeal.mutateAsync({ callLogId: callData.id, closureId: result.closure.id });
      
      dealForm.reset();
      onOpenChange(false);
    } catch (error) {
      // Error handled in hooks
    }
  };

  if (!callData || !conversionType) return null;

  const isLead = conversionType === 'lead';
  const isPending = isLead ? createLead.isPending : createClosure.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isLead ? <Users className="w-5 h-5" /> : <Handshake className="w-5 h-5" />}
            Convert to {isLead ? 'Lead' : 'Deal'}
          </DialogTitle>
        </DialogHeader>

        {isChecking && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            Checking for duplicates...
          </div>
        )}

        {duplicateCheck?.exists && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              A {duplicateCheck.type} already exists with mobile {callData.mobile}. 
              Cannot create duplicate.
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-2 p-3 bg-muted rounded-lg">
          <p className="text-sm font-medium">{callData.business_name}</p>
          <p className="text-sm text-muted-foreground">{callData.mobile}</p>
          {callData.city && <p className="text-sm text-muted-foreground">{callData.city}</p>}
        </div>

        {!duplicateCheck?.exists && isLead && (
          <Form {...leadForm}>
            <form onSubmit={leadForm.handleSubmit(onSubmitLead)} className="space-y-4">
              <FormField
                control={leadForm.control}
                name="client_category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Category *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(CLIENT_CATEGORY_LABELS).map(([value, label]) => (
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
                control={leadForm.control}
                name="interested_services"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Services *</FormLabel>
                    <FormControl>
                      <MultiSelect
                        options={serviceOptions}
                        selected={field.value}
                        onChange={field.onChange}
                        placeholder="Select services"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={leadForm.control}
                name="industry_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select industry" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {industries?.map((ind) => (
                          <SelectItem key={ind.id} value={ind.id}>
                            {ind.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={leadForm.control}
                  name="expected_amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Expected Amount</FormLabel>
                      <FormControl>
                        <Input type="number" min={0} placeholder="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={leadForm.control}
                  name="expected_currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CURRENCY_OPTIONS.map((curr) => (
                            <SelectItem key={curr.value} value={curr.value}>
                              {curr.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Reference Details Section */}
              <ReferenceDetailsSection form={leadForm} />

              <div className="flex gap-2">
                <Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={isPending}>
                  {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Create Lead
                </Button>
              </div>
            </form>
          </Form>
        )}

        {!duplicateCheck?.exists && !isLead && (
          <Form {...dealForm}>
            <form onSubmit={dealForm.handleSubmit(onSubmitDeal)} className="space-y-4">
              <FormField
                control={dealForm.control}
                name="client_category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Category *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(CLIENT_CATEGORY_LABELS).map(([value, label]) => (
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
                control={dealForm.control}
                name="selected_services"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Services *</FormLabel>
                    <FormControl>
                      <MultiSelect
                        options={serviceOptions}
                        selected={field.value}
                        onChange={field.onChange}
                        placeholder="Select services"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={dealForm.control}
                name="industry_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select industry" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {industries?.map((ind) => (
                          <SelectItem key={ind.id} value={ind.id}>
                            {ind.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={dealForm.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Deal Amount *</FormLabel>
                      <FormControl>
                        <Input type="number" min={0} placeholder="0" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={dealForm.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CURRENCY_OPTIONS.map((curr) => (
                            <SelectItem key={curr.value} value={curr.value}>
                              {curr.label}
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
                control={dealForm.control}
                name="payment_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="received">Received</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Reference Details Section */}
              <ReferenceDetailsSection form={dealForm} />

              <div className="flex gap-2">
                <Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={isPending}>
                  {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Create Deal
                </Button>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
};
