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
import { MultiSelect } from '@/components/ui/multi-select';
import { useLeads } from '@/hooks/useLeads';
import { useServices } from '@/hooks/useServices';
import { useIndustries } from '@/hooks/useIndustries';
import { LEAD_SOURCE_LABELS, CALL_STATUS_LABELS, CURRENCY_OPTIONS, LEAD_PRIORITY_LABELS } from '@/types/crm';
import { Loader2 } from 'lucide-react';
import { ReferenceDetailsSection } from './ReferenceDetailsSection';
import { useAuth } from '@/contexts/AuthContext';
import { checkLeadDuplicatesNow, tagAsDuplicate, type LeadDuplicateMatch } from '@/hooks/useDuplicateCheck';
import DuplicateWarningDialog from '@/components/duplicates/DuplicateWarningDialog';

const leadSchema = z.object({
  business_name: z.string().min(1, 'Business name is required').max(200),
  contact_person: z.string().min(1, 'Contact person is required').max(100),
  mobile: z.string().min(10, 'Valid mobile number required').max(15),
  email: z.string().email().optional().or(z.literal('')),
  website: z.string().url().optional().or(z.literal('')),
  city: z.string().min(1, 'City is required').max(100),
  lead_source: z.enum(['google_ads', 'meta', 'telecalling', 'whatsapp', 'referral', 'calling']),
  industry_id: z.string().optional(),
  interested_services: z.array(z.string()),
  call_status: z.enum(['new', 'not_connected', 'contacted', 'interested', 'not_interested', 'qualified', 'follow_up', 'proposal_sent', 'negotiation', 'won', 'lost', 'customer_not_responding']),
  lead_priority: z.string().optional(),
  probability: z.coerce.number().min(0).max(100).optional(),
  next_followup_date: z.string().optional(),
  remarks: z.string().max(500).optional(),
  non_relevant_reason: z.string().max(500).optional(),
  customer_requirement: z.string().max(2000).optional(),
  expected_amount: z.coerce.number().min(1, 'Expected amount must be greater than 0').optional(),
  expected_currency: z.string().optional(),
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

interface EditLeadDialogProps {
  lead: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const EditLeadDialog: React.FC<EditLeadDialogProps> = ({ lead, open, onOpenChange }) => {
  const { updateLead } = useLeads();
  const { services } = useServices();
  const { industries } = useIndustries();
  const { tenantId } = useAuth();
  const [pendingData, setPendingData] = React.useState<LeadFormData | null>(null);
  const [dupOpen, setDupOpen] = React.useState(false);
  const [dupMatches, setDupMatches] = React.useState<LeadDuplicateMatch[]>([]);

  const activeServices = services.filter(s => s.is_active);
  const activeIndustries = industries.filter(i => i.is_active);
  const serviceOptions = activeServices.map(s => ({ value: s.id, label: s.name }));

  const form = useForm<LeadFormData>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      business_name: lead?.business_name || '',
      contact_person: lead?.contact_person || '',
      mobile: lead?.mobile || '',
      email: lead?.email || '',
      website: lead?.website || '',
      city: lead?.city || '',
      lead_source: lead?.lead_source || 'telecalling',
      industry_id: lead?.industry_id || '',
      interested_services: lead?.interested_services || [],
      call_status: lead?.call_status || 'not_connected',
      lead_priority: lead?.lead_priority || 'medium',
      probability: lead?.probability ?? undefined,
      next_followup_date: lead?.next_followup_date || '',
      remarks: lead?.remarks || '',
      non_relevant_reason: lead?.non_relevant_reason || '',
      customer_requirement: lead?.customer_requirement || '',
      expected_amount: lead?.expected_amount || undefined,
      expected_currency: lead?.expected_currency || 'INR',
      reference_type: lead?.reference_type || '',
      reference_name: lead?.reference_name || '',
      reference_mobile: lead?.reference_mobile || '',
      reference_email: lead?.reference_email || '',
      reference_company: lead?.reference_company || '',
      internal_referrer_id: lead?.internal_referrer_id || '',
      reference_notes: lead?.reference_notes || '',
    },
  });

  React.useEffect(() => {
    if (lead) {
      form.reset({
        business_name: lead.business_name || '',
        contact_person: lead.contact_person || '',
        mobile: lead.mobile || '',
        email: lead.email || '',
        website: lead.website || '',
        city: lead.city || '',
        lead_source: lead.lead_source || 'telecalling',
        industry_id: lead.industry_id || '',
        interested_services: lead.interested_services || [],
        call_status: lead.call_status || 'not_connected',
        lead_priority: lead.lead_priority || 'medium',
        probability: lead.probability ?? undefined,
        next_followup_date: lead.next_followup_date || '',
        remarks: lead.remarks || '',
        non_relevant_reason: lead.non_relevant_reason || '',
        customer_requirement: lead.customer_requirement || '',
        expected_amount: lead.expected_amount || undefined,
        expected_currency: lead.expected_currency || 'INR',
        reference_type: lead.reference_type || '',
        reference_name: lead.reference_name || '',
        reference_mobile: lead.reference_mobile || '',
        reference_email: lead.reference_email || '',
        reference_company: lead.reference_company || '',
        internal_referrer_id: lead.internal_referrer_id || '',
        reference_notes: lead.reference_notes || '',
      });
    }
  }, [lead, form]);

  const proceedUpdate = async (data: LeadFormData, tagWithMatch?: { id: string; score: number }) => {
    await updateLead.mutateAsync({
      id: lead.id,
      ...data,
      email: data.email || null,
      website: data.website ? (data.website.startsWith('http') ? data.website : `https://${data.website}`) : null,
      industry_id: data.industry_id || null,
      interested_services: data.interested_services,
      lead_priority: data.lead_priority || null,
      probability: data.probability ?? null,
      next_followup_date: data.next_followup_date || null,
      remarks: data.remarks || null,
      customer_requirement: data.customer_requirement || null,
      expected_amount: data.expected_amount || null,
      expected_currency: data.expected_currency || 'INR',
      reference_type: data.reference_type || null,
      reference_name: data.reference_name || null,
      reference_mobile: data.reference_mobile || null,
      reference_email: data.reference_email || null,
      reference_company: data.reference_company || null,
      internal_referrer_id: data.internal_referrer_id || null,
      reference_notes: data.reference_notes || null,
      non_relevant_reason: data.call_status === 'not_interested' ? (data.non_relevant_reason || null) : null,
    });
    if (tagWithMatch) {
      await tagAsDuplicate('leads', lead.id, tagWithMatch);
    }
    onOpenChange(false);
  };

  const onSubmit = async (data: LeadFormData) => {
    if (!tenantId) return proceedUpdate(data);
    // Only check duplicates if email/mobile/business actually changed
    const changed = data.email !== lead.email || data.mobile !== lead.mobile || data.business_name !== lead.business_name || data.website !== lead.website;
    if (!changed) return proceedUpdate(data);
    const matches = await checkLeadDuplicatesNow(tenantId, {
      email: data.email,
      mobile: data.mobile,
      business_name: data.business_name,
      website: data.website,
      excludeId: lead.id,
    });
    if (matches.length === 0) return proceedUpdate(data);
    setDupMatches(matches);
    setPendingData(data);
    setDupOpen(true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Prospect #{lead?.lead_number}</DialogTitle>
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
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="Enter email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website</FormLabel>
                    <FormControl>
                      <Input type="url" placeholder="https://example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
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
              <FormField
                control={form.control}
                name="lead_source"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prospect Source *</FormLabel>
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
            </div>

            <div className="grid grid-cols-2 gap-4">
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
              <FormField
                control={form.control}
                name="call_status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prospect Status *</FormLabel>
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
            </div>

            <FormField
              control={form.control}
              name="interested_services"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Service Type</FormLabel>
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

            {/* Expected Amount and Currency */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="expected_amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Expected Deal Amount</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="Enter expected amount" 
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
                name="expected_currency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currency</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || 'INR'}>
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

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="lead_priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || 'medium'}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(LEAD_PRIORITY_LABELS).map(([value, label]) => (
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
                name="probability"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Probability (%)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} max={100} placeholder="0-100" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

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

            <FormField
              control={form.control}
              name="customer_requirement"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer Requirement</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Describe the client's specific needs or expectations..." rows={4} {...field} />
                  </FormControl>
                  <FormMessage />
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

            {form.watch('call_status') === 'not_interested' && (
              <FormField
                control={form.control}
                name="non_relevant_reason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Non-Relevant Reason *</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Why is this prospect non-relevant?" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Reference Details Section */}
            <ReferenceDetailsSection form={form} />

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateLead.isPending}>
                {updateLead.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Update Prospect
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
      <DuplicateWarningDialog
        open={dupOpen}
        onOpenChange={setDupOpen}
        entityLabel="prospect"
        matches={dupMatches.map(m => ({
          id: m.id,
          primary: m.business_name || m.email || m.mobile || 'Unknown',
          email: m.email,
          mobile: m.mobile,
          status: m.call_status,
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

export default EditLeadDialog;
