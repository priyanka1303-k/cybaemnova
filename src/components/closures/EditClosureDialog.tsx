import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useClosures } from '@/hooks/useClosures';
import { useIndustries } from '@/hooks/useIndustries';
import { PAYMENT_STATUS_LABELS, PAYMENT_MODE_LABELS } from '@/types/crm';
import { Loader2 } from 'lucide-react';
import { ReferenceDetailsSection } from '@/components/leads/ReferenceDetailsSection';
import PaymentTypeFields from './PaymentTypeFields';
import { useAuth } from '@/contexts/AuthContext';
import { checkClosureDuplicatesNow, tagAsDuplicate, type ClosureDuplicateMatch } from '@/hooks/useDuplicateCheck';
import DuplicateWarningDialog from '@/components/duplicates/DuplicateWarningDialog';

const closureSchema = z.object({
  business_name: z.string().min(1, 'Business name is required').max(200),
  mobile: z.string().min(10, 'Valid mobile number required').max(15),
  client_email: z.string().email().optional().or(z.literal('')),
  industry_id: z.string().optional(),
  amount: z.coerce.number().min(1, 'Amount is required'),
  payment_type: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  custom_cycle_count: z.coerce.number().optional(),
  payment_status: z.enum(['pending', 'partial', 'paid']),
  payment_mode: z.enum(['upi', 'bank', 'cash']).optional(),
  wrong_commitment: z.boolean(),
  remarks: z.string().max(500).optional(),
  website_url: z.string().url().optional().or(z.literal('')),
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

interface EditClosureDialogProps {
  closure: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const EditClosureDialog: React.FC<EditClosureDialogProps> = ({ closure, open, onOpenChange }) => {
  const { updateClosure } = useClosures();
  const { industries } = useIndustries();
  const activeIndustries = industries.filter(i => i.is_active);
  const { tenantId } = useAuth();
  const [pendingData, setPendingData] = React.useState<ClosureFormData | null>(null);
  const [dupOpen, setDupOpen] = React.useState(false);
  const [dupMatches, setDupMatches] = React.useState<ClosureDuplicateMatch[]>([]);

  const form = useForm<ClosureFormData>({
    resolver: zodResolver(closureSchema),
    defaultValues: {
      business_name: closure?.business_name || '',
      mobile: closure?.mobile || '',
      client_email: closure?.client_email || '',
      industry_id: closure?.industry_id || '',
      amount: closure?.amount || 0,
      payment_type: closure?.payment_type || '',
      start_date: closure?.start_date || '',
      end_date: closure?.end_date || '',
      custom_cycle_count: closure?.custom_cycle_count || 1,
      payment_status: closure?.payment_status || 'pending',
      payment_mode: closure?.payment_mode || undefined,
      wrong_commitment: closure?.wrong_commitment || false,
      remarks: closure?.remarks || '',
      website_url: closure?.website_url || '',
      reference_type: closure?.reference_type || '',
      reference_name: closure?.reference_name || '',
      reference_mobile: closure?.reference_mobile || '',
      reference_email: closure?.reference_email || '',
      reference_company: closure?.reference_company || '',
      internal_referrer_id: closure?.internal_referrer_id || '',
      reference_notes: closure?.reference_notes || '',
    },
  });

  React.useEffect(() => {
    if (closure) {
      form.reset({
        business_name: closure.business_name || '',
        mobile: closure.mobile || '',
        client_email: closure.client_email || '',
        industry_id: closure.industry_id || '',
        amount: closure.amount || 0,
        payment_type: closure.payment_type || '',
        start_date: closure.start_date || '',
        end_date: closure.end_date || '',
        custom_cycle_count: closure.custom_cycle_count || 1,
        payment_status: closure.payment_status || 'pending',
        payment_mode: closure.payment_mode || undefined,
        wrong_commitment: closure.wrong_commitment || false,
        remarks: closure.remarks || '',
        website_url: closure.website_url || '',
        reference_type: closure.reference_type || '',
        reference_name: closure.reference_name || '',
        reference_mobile: closure.reference_mobile || '',
        reference_email: closure.reference_email || '',
        reference_company: closure.reference_company || '',
        internal_referrer_id: closure.internal_referrer_id || '',
        reference_notes: closure.reference_notes || '',
      });
    }
  }, [closure, form]);

  const proceedUpdate = async (data: ClosureFormData, tagWithMatch?: { id: string; score: number }) => {
    await updateClosure.mutateAsync({
      id: closure.id,
      ...data,
      client_email: data.client_email || null,
      industry_id: data.industry_id || null,
      payment_type: data.payment_type || null,
      start_date: data.start_date || null,
      end_date: data.end_date || null,
      custom_cycle_count: data.custom_cycle_count || 1,
      payment_mode: data.payment_mode || null,
      remarks: data.remarks || null,
      website_url: data.website_url || null,
      reference_type: data.reference_type || null,
      reference_name: data.reference_name || null,
      reference_mobile: data.reference_mobile || null,
      reference_email: data.reference_email || null,
      reference_company: data.reference_company || null,
      internal_referrer_id: data.internal_referrer_id || null,
      reference_notes: data.reference_notes || null,
    });
    if (tagWithMatch) {
      await tagAsDuplicate('closures', closure.id, tagWithMatch);
    }
    onOpenChange(false);
  };

  const onSubmit = async (data: ClosureFormData) => {
    if (!tenantId) return proceedUpdate(data);
    const changed = data.client_email !== closure.client_email || data.mobile !== closure.mobile || data.business_name !== closure.business_name;
    if (!changed) return proceedUpdate(data);
    const matches = await checkClosureDuplicatesNow(tenantId, {
      business_name: data.business_name,
      email: data.client_email,
      mobile: data.mobile,
      excludeId: closure.id,
    });
    if (matches.length === 0) return proceedUpdate(data);
    setDupMatches(matches);
    setPendingData(data);
    setDupOpen(true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl lg:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Edit Deal #{closure?.deal_number}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Section: Basic Information */}
            <div className="space-y-4 rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground">Basic Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                            <SelectItem value="__none" disabled>No industries found. Add in Settings.</SelectItem>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount (per cycle) *</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="Enter amount" {...field} />
                    </FormControl>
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

              {/* Payment Type Section */}
              <PaymentTypeFields form={form} currency={closure?.currency || 'INR'} />
            </div>

            {/* Section: Additional Details */}
            <div className="space-y-4 rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground">Additional Details</h3>
              <FormField
                control={form.control}
                name="website_url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website URL</FormLabel>
                    <FormControl>
                      <Input type="url" placeholder="https://..." {...field} />
                    </FormControl>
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
            </div>

            {/* Reference Details Section */}
            <ReferenceDetailsSection form={form} isOpen={!!closure?.reference_type} />

            <div className="flex justify-end gap-3 pt-4 sticky bottom-0 bg-background pb-2 border-t border-border -mx-4 px-4 sm:-mx-6 sm:px-6">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateClosure.isPending}>
                {updateClosure.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Update Deal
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
        onCancel={() => { setPendingData(null); setDupMatches([]); }}
        onContinue={async () => {
          setDupOpen(false);
          if (!pendingData) return;
          const top = dupMatches[0];
          await proceedUpdate(pendingData, top ? { id: top.id, score: top.score } : undefined);
          setPendingData(null);
          setDupMatches([]);
        }}
      />
    </Dialog>
  );
};

export default EditClosureDialog;
