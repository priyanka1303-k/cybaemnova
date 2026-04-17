import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useClosures } from '@/hooks/useClosures';
import { useIndustries } from '@/hooks/useIndustries';
import { PAYMENT_STATUS_LABELS, PAYMENT_MODE_LABELS, CURRENCY_OPTIONS } from '@/types/crm';
import { Plus, Loader2 } from 'lucide-react';
import { ReferenceDetailsSection } from '@/components/leads/ReferenceDetailsSection';
import { GlobalClientSelector } from '@/components/clients/GlobalClientSelector';
import PaymentTypeFields from './PaymentTypeFields';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { checkClosureDuplicatesNow, tagAsDuplicate, type ClosureDuplicateMatch } from '@/hooks/useDuplicateCheck';
import DuplicateWarningDialog from '@/components/duplicates/DuplicateWarningDialog';

const closureSchema = z.object({
  client_id: z.string().optional(),
  business_name: z.string().min(1, 'Business name is required').max(200),
  mobile: z.string().min(10, 'Valid mobile number required').max(15),
  client_email: z.string().email().optional().or(z.literal('')),
  industry_id: z.string().optional(),
  amount: z.coerce.number().min(1, 'Amount must be greater than 0'),
  currency: z.string().min(1, 'Currency is required'),
  payment_type: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  custom_cycle_count: z.coerce.number().optional(),
  payment_status: z.enum(['pending', 'partial', 'paid']),
  payment_mode: z.enum(['upi', 'bank', 'cash']).optional(),
  wrong_commitment: z.boolean(),
  remarks: z.string().max(500).optional(),
  // Reference fields
  reference_type: z.string().optional(),
  reference_name: z.string().optional(),
  reference_mobile: z.string().optional(),
  reference_email: z.string().email().optional().or(z.literal('')),
  reference_company: z.string().optional(),
  internal_referrer_id: z.string().optional(),
  reference_notes: z.string().optional(),
});

type ClosureFormData = z.infer<typeof closureSchema>;

interface AddClosureDialogProps {
  trigger?: React.ReactNode;
  leadData?: {
    lead_id: string;
    business_name: string;
    mobile: string;
    industry_id?: string;
    expected_amount?: number;
    expected_currency?: string;
    client_id?: string;
  };
}

const AddClosureDialog: React.FC<AddClosureDialogProps> = ({ trigger, leadData }) => {
  const [open, setOpen] = React.useState(false);
  const { createClosure } = useClosures();
  const { industries } = useIndustries();
  const activeIndustries = industries.filter(i => i.is_active);
  const { tenantId } = useAuth();
  const navigate = useNavigate();
  const [pendingData, setPendingData] = React.useState<ClosureFormData | null>(null);
  const [dupOpen, setDupOpen] = React.useState(false);
  const [dupMatches, setDupMatches] = React.useState<ClosureDuplicateMatch[]>([]);

  const form = useForm<ClosureFormData>({
    resolver: zodResolver(closureSchema),
    defaultValues: {
      client_id: leadData?.client_id || '',
      business_name: leadData?.business_name || '',
      mobile: leadData?.mobile || '',
      client_email: '',
      industry_id: leadData?.industry_id || '',
      amount: leadData?.expected_amount || undefined,
      currency: leadData?.expected_currency || 'INR',
      payment_type: '',
      start_date: '',
      end_date: '',
      custom_cycle_count: 1,
      payment_status: 'pending',
      payment_mode: undefined,
      wrong_commitment: false,
      remarks: '',
      reference_type: '',
      reference_name: '',
      reference_mobile: '',
      reference_email: '',
      reference_company: '',
      internal_referrer_id: '',
      reference_notes: '',
    },
  });

  React.useEffect(() => {
    if (leadData) {
      form.reset({
        client_id: leadData.client_id || '',
        business_name: leadData.business_name || '',
        mobile: leadData.mobile || '',
        client_email: '',
        industry_id: leadData.industry_id || '',
        amount: leadData.expected_amount || undefined,
        currency: leadData.expected_currency || 'INR',
        payment_type: '',
        start_date: '',
        end_date: '',
        custom_cycle_count: 1,
        payment_status: 'pending',
        payment_mode: undefined,
        wrong_commitment: false,
        remarks: '',
        reference_type: '',
        reference_name: '',
        reference_mobile: '',
        reference_email: '',
        reference_company: '',
        internal_referrer_id: '',
        reference_notes: '',
      });
    }
  }, [leadData, form]);

  const handleClientSelect = (clientId: string | null, clientData?: any) => {
    form.setValue('client_id', clientId || '');
    if (clientData) {
      form.setValue('business_name', clientData.business_name || '');
      form.setValue('mobile', clientData.mobile || '');
      form.setValue('client_email', clientData.email || '');
      if (clientData.industry_id) form.setValue('industry_id', clientData.industry_id);
    }
  };

  const proceedCreate = async (data: ClosureFormData, tagWithMatch?: { id: string; score: number }) => {
    const result: any = await createClosure.mutateAsync({
      ...data,
      client_id: data.client_id || null,
      lead_id: leadData?.lead_id || null,
      client_email: data.client_email || null,
      industry_id: data.industry_id || null,
      payment_type: data.payment_type || null,
      start_date: data.start_date || null,
      end_date: data.end_date || null,
      custom_cycle_count: data.custom_cycle_count || 1,
      payment_mode: data.payment_mode || null,
      remarks: data.remarks || null,
      reference_type: data.reference_type || null,
      reference_name: data.reference_name || null,
      reference_mobile: data.reference_mobile || null,
      reference_email: data.reference_email || null,
      reference_company: data.reference_company || null,
      internal_referrer_id: data.internal_referrer_id || null,
      reference_notes: data.reference_notes || null,
    });
    const newId = result?.id || result?.[0]?.id;
    if (newId && tagWithMatch) {
      await tagAsDuplicate('closures', newId, tagWithMatch);
    }
    form.reset();
    setOpen(false);
  };

  const onSubmit = async (data: ClosureFormData) => {
    if (!tenantId) return proceedCreate(data);
    const matches = await checkClosureDuplicatesNow(tenantId, {
      business_name: data.business_name,
      email: data.client_email,
      mobile: data.mobile,
    });
    if (matches.length === 0) return proceedCreate(data);
    setDupMatches(matches);
    setPendingData(data);
    setDupOpen(true);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button><Plus className="w-4 h-4 mr-2" />New Deal</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl lg:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Add New Deal</DialogTitle>
          <DialogDescription>Create a new deal. Select an existing client or enter new details.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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

            {/* Section: Basic Information */}
            <div className="space-y-4 rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground">Basic Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      <FormLabel>Industry</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select industry" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {activeIndustries.length === 0 ? (
                            <SelectItem value="__none" disabled>No industries found. Add industry in Settings.</SelectItem>
                          ) : (
                            activeIndustries.map((industry) => (
                              <SelectItem key={industry.id} value={industry.id}>{industry.name}</SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Section: Financial Details */}
            <div className="space-y-4 rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground">Financial Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Deal Amount (per cycle) *</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="Enter deal amount" 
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
                            <SelectValue placeholder="Select currency" />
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
              </div>

              {/* Payment Type Section */}
              <PaymentTypeFields form={form} currency={form.watch('currency')} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="payment_status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Status *</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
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
              </div>
            </div>

            {/* Section: Additional Details */}
            <div className="space-y-4 rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground">Additional Details</h3>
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
            </div>

            {/* Reference Details Section */}
            <ReferenceDetailsSection form={form} />

            <div className="flex justify-end gap-3 pt-4 sticky bottom-0 bg-background pb-2 border-t border-border -mx-4 px-4 sm:-mx-6 sm:px-6">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createClosure.isPending}>
                {createClosure.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save Deal
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
      <DuplicateWarningDialog
        open={dupOpen}
        onOpenChange={setDupOpen}
        entityLabel="deal"
        matches={dupMatches.map(m => ({
          id: m.id,
          primary: m.business_name || m.client_email || m.mobile || 'Unknown',
          email: m.client_email,
          mobile: m.mobile,
          status: m.payment_status,
          score: m.score,
          match_reason: m.match_reason,
        }))}
        onView={(id) => { setDupOpen(false); setOpen(false); navigate(`/closures?highlight=${id}`); }}
        onCancel={() => { setPendingData(null); setDupMatches([]); }}
        onContinue={async () => {
          setDupOpen(false);
          if (!pendingData) return;
          const top = dupMatches[0];
          await proceedCreate(pendingData, top ? { id: top.id, score: top.score } : undefined);
          setPendingData(null);
          setDupMatches([]);
        }}
      />
    </Dialog>
  );
};

export default AddClosureDialog;
