import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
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
import { Plus, Loader2 } from 'lucide-react';
import { ReferenceDetailsSection } from './ReferenceDetailsSection';
import { GlobalClientSelector } from '@/components/clients/GlobalClientSelector';
import { useDuplicateLeadCheck, tagAsDuplicate, checkLeadDuplicatesNow, type LeadDuplicateMatch } from '@/hooks/useDuplicateCheck';
import DuplicateWarningDialog from '@/components/duplicates/DuplicateWarningDialog';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const leadSchema = z.object({
  client_id: z.string().optional(),
  business_name: z.string().min(1, 'Business name is required').max(200),
  contact_person: z.string().min(1, 'Contact person is required').max(100),
  mobile: z.string().min(10, 'Valid mobile number required').max(15),
  email: z.string().email().optional().or(z.literal('')),
  website: z.string().url().optional().or(z.literal('')),
  city: z.string().min(1, 'City is required').max(100),
  lead_source: z.enum(['google_ads', 'meta', 'telecalling', 'whatsapp', 'referral', 'calling']),
  industry_id: z.string().min(1, 'Client category is required'),
  interested_services: z.array(z.string()).min(1, 'At least one service type is required'),
  call_status: z.enum(['new', 'not_connected', 'contacted', 'interested', 'not_interested', 'qualified', 'follow_up', 'proposal_sent', 'negotiation', 'won', 'lost', 'customer_not_responding']),
  lead_priority: z.string().optional(),
  probability: z.coerce.number().min(0).max(100).optional(),
  next_followup_date: z.string().optional(),
  remarks: z.string().max(500).optional(),
  customer_requirement: z.string().max(2000).optional(),
  expected_amount: z.coerce.number().min(1, 'Expected amount must be greater than 0'),
  expected_currency: z.string().min(1, 'Currency is required'),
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

interface AddLeadDialogProps {
  trigger?: React.ReactNode;
}

const AddLeadDialog: React.FC<AddLeadDialogProps> = ({ trigger }) => {
  const [open, setOpen] = React.useState(false);
  const [pendingData, setPendingData] = React.useState<LeadFormData | null>(null);
  const [dupOpen, setDupOpen] = React.useState(false);
  const [dupMatches, setDupMatches] = React.useState<LeadDuplicateMatch[]>([]);
  const navigate = useNavigate();
  const { createLead } = useLeads();
  const { services } = useServices();
  const { industries } = useIndustries();

  const activeServices = services.filter(s => s.is_active);
  const activeIndustries = industries.filter(i => i.is_active);

  const serviceOptions = activeServices.map(s => ({ value: s.id, label: s.name }));

  const form = useForm<LeadFormData>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      client_id: '',
      business_name: '',
      contact_person: '',
      mobile: '',
      email: '',
      website: '',
      city: '',
      lead_source: 'telecalling',
      industry_id: '',
      interested_services: [],
      call_status: 'new',
      lead_priority: 'medium',
      probability: undefined,
      next_followup_date: '',
      remarks: '',
      customer_requirement: '',
      expected_amount: undefined,
      expected_currency: 'INR',
      reference_type: '',
      reference_name: '',
      reference_mobile: '',
      reference_email: '',
      reference_company: '',
      internal_referrer_id: '',
      reference_notes: '',
    },
  });

  const handleClientSelect = (clientId: string | null, clientData?: any) => {
    form.setValue('client_id', clientId || '');
    if (clientData) {
      form.setValue('business_name', clientData.business_name || '');
      form.setValue('contact_person', clientData.contact_person || '');
      form.setValue('mobile', clientData.mobile || '');
      form.setValue('email', clientData.email || '');
      form.setValue('city', clientData.city || '');
      if (clientData.industry_id) {
        form.setValue('industry_id', clientData.industry_id);
      }
    }
  };

  const buildPayload = (data: LeadFormData) => ({
    client_id: data.client_id || null,
    business_name: data.business_name,
    contact_person: data.contact_person,
    mobile: data.mobile,
    email: data.email || null,
    website: data.website ? (data.website.startsWith('http') ? data.website : `https://${data.website}`) : null,
    city: data.city,
    lead_source: data.lead_source,
    industry_id: data.industry_id,
    interested_services: data.interested_services,
    call_status: data.call_status,
    lead_priority: data.lead_priority || null,
    probability: data.probability || null,
    next_followup_date: data.next_followup_date || null,
    remarks: data.remarks || null,
    customer_requirement: data.customer_requirement || null,
    expected_amount: data.expected_amount,
    expected_currency: data.expected_currency,
    reference_type: data.reference_type || null,
    reference_name: data.reference_name || null,
    reference_mobile: data.reference_mobile || null,
    reference_email: data.reference_email || null,
    reference_company: data.reference_company || null,
    internal_referrer_id: data.internal_referrer_id || null,
    reference_notes: data.reference_notes || null,
  });

  const { tenantId } = useAuth();

  const proceedCreate = async (data: LeadFormData, tagWithMatch?: { id: string; score: number }) => {
    const result: any = await createLead.mutateAsync(buildPayload(data));
    const newId = result?.id || result?.[0]?.id;
    if (newId && tagWithMatch) {
      await tagAsDuplicate('leads', newId, tagWithMatch);
    }
    form.reset();
    setOpen(false);
  };

  const onSubmit = async (data: LeadFormData) => {
    if (!tenantId) return proceedCreate(data);
    const matches = await checkLeadDuplicatesNow(tenantId, {
      email: data.email,
      mobile: data.mobile,
      business_name: data.business_name,
      website: data.website,
    });
    if (matches.length === 0) return proceedCreate(data);
    setDupMatches(matches);
    setPendingData(data);
    setDupOpen(true);
  };


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button><Plus className="w-4 h-4 mr-2" />Add Prospect</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl lg:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Add New Prospect</DialogTitle>
          <DialogDescription>Create a new prospect. Select an existing client or enter new details.</DialogDescription>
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
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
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
            </div>

            {/* Section: Classification */}
            <div className="space-y-4 rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground">Classification</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="industry_id"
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
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                    <FormLabel>Service Type * (Select at least one)</FormLabel>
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
            </div>

            {/* Section: Financial */}
            <div className="space-y-4 rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground">Financial Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="expected_amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Expected Deal Amount *</FormLabel>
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
            </div>

            {/* Section: Customer Requirement */}
            <div className="space-y-4 rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground">Customer Requirement</h3>
              <FormField
                control={form.control}
                name="customer_requirement"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Requirement / Expectation</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Describe the client's specific needs, expectations, or requirements..." rows={4} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Section: Follow-up & Notes */}
            <div className="space-y-4 rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold text-foreground">Follow-up & Notes</h3>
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
              <Button type="submit" disabled={createLead.isPending}>
                {createLead.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save Prospect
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
        onView={(id) => { setDupOpen(false); setOpen(false); navigate(`/leads?highlight=${id}`); }}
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

export default AddLeadDialog;
