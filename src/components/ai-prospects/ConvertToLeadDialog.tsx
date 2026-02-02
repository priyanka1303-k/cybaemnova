import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Loader2, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowRight, 
  Building2, 
  User, 
  Phone, 
  Mail, 
  MapPin,
  Target,
  GitMerge,
  ExternalLink,
} from 'lucide-react';
import { useIndustries } from '@/hooks/useIndustries';
import { useServices } from '@/hooks/useServices';
import { MultiSelect } from '@/components/ui/multi-select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { AIProspect } from '@/hooks/useAIProspects';

interface ConvertToLeadDialogProps {
  prospect: AIProspect | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (leadId: string) => void;
}

interface ConversionResult {
  success: boolean;
  error?: string;
  message?: string;
  lead_id?: string;
  duplicate_lead_id?: string;
  duplicate_type?: 'mobile' | 'email';
}

interface LeadFormData {
  business_name: string;
  contact_person: string;
  mobile: string;
  email: string;
  city: string;
  industry_id: string;
  lead_source: string;
  client_category: string;
  remarks: string;
  lead_score: number;
  interested_services: string[];
  expected_amount: string;
}

const LEAD_SOURCES = [
  { value: 'telecalling', label: 'Telecalling' },
  { value: 'website', label: 'Website' },
  { value: 'referral', label: 'Referral' },
  { value: 'social_media', label: 'Social Media' },
  { value: 'google_ads', label: 'Google Ads' },
  { value: 'meta_ads', label: 'Meta Ads' },
  { value: 'walk_in', label: 'Walk-in' },
  { value: 'event', label: 'Event' },
  { value: 'cold_call', label: 'Cold Call' },
  { value: 'partner', label: 'Partner' },
];

const CLIENT_CATEGORIES = [
  { value: 'local_service', label: 'Local Service' },
  { value: 'small_business', label: 'Small Business' },
  { value: 'medium_enterprise', label: 'Medium Enterprise' },
  { value: 'large_enterprise', label: 'Large Enterprise' },
  { value: 'startup', label: 'Startup' },
  { value: 'government', label: 'Government' },
  { value: 'nonprofit', label: 'Non-Profit' },
];

export default function ConvertToLeadDialog({ 
  prospect, 
  open, 
  onOpenChange,
  onSuccess 
}: ConvertToLeadDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { industries = [] } = useIndustries();
  const { services = [] } = useServices();
  
  const [isConverting, setIsConverting] = useState(false);
  const [duplicateInfo, setDuplicateInfo] = useState<{
    type: 'mobile' | 'email';
    leadId: string;
  } | null>(null);
  const [forceConvert, setForceConvert] = useState(false);
  const [conversionSuccess, setConversionSuccess] = useState<{ leadId: string } | null>(null);
  
  const [formData, setFormData] = useState<LeadFormData>({
    business_name: '',
    contact_person: '',
    mobile: '',
    email: '',
    city: '',
    industry_id: '',
    lead_source: 'telecalling',
    client_category: 'local_service',
    remarks: '',
    lead_score: 0,
    interested_services: [],
    expected_amount: '',
  });

  // Pre-fill form when prospect changes
  useEffect(() => {
    if (prospect) {
      setFormData({
        business_name: prospect.company_name || '',
        contact_person: prospect.primary_contact_name || '',
        mobile: prospect.primary_contact_phone || '',
        email: prospect.primary_contact_email || '',
        city: prospect.city || '',
        industry_id: '', // Would need industry mapping
        lead_source: 'telecalling',
        client_category: mapCompanyTypeToCategory(prospect.company_type),
        remarks: prospect.ai_research_summary || '',
        lead_score: prospect.lead_score || 0,
        interested_services: (prospect.ai_recommended_services as string[] | null) || [],
        expected_amount: '',
      });
      setDuplicateInfo(null);
      setForceConvert(false);
      setConversionSuccess(null);
    }
  }, [prospect]);

  const mapCompanyTypeToCategory = (companyType: string | null): string => {
    if (!companyType) return 'local_service';
    const type = companyType.toLowerCase();
    if (type.includes('enterprise') || type.includes('large')) return 'large_enterprise';
    if (type.includes('medium')) return 'medium_enterprise';
    if (type.includes('startup')) return 'startup';
    if (type.includes('small')) return 'small_business';
    return 'local_service';
  };

  const validateForm = (): string[] => {
    const errors: string[] = [];
    if (!formData.business_name.trim()) errors.push('Business name is required');
    if (!formData.contact_person.trim()) errors.push('Contact person is required');
    if (!formData.mobile.trim()) errors.push('Mobile number is required');
    if (!formData.city.trim()) errors.push('City is required');
    return errors;
  };

  const handleConvert = async () => {
    const errors = validateForm();
    if (errors.length > 0) {
      toast({
        title: 'Validation Error',
        description: errors.join(', '),
        variant: 'destructive',
      });
      return;
    }

    if (!prospect) return;

    setIsConverting(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('convert_ai_prospect_to_lead', {
        p_prospect_id: prospect.id,
        p_user_id: userData.user.id,
        p_business_name: formData.business_name,
        p_contact_person: formData.contact_person,
        p_mobile: formData.mobile,
        p_email: formData.email || null,
        p_city: formData.city,
        p_industry_id: formData.industry_id || null,
        p_lead_source: formData.lead_source,
        p_client_category: formData.client_category,
        p_remarks: formData.remarks || null,
        p_lead_score: formData.lead_score || null,
        p_interested_services: formData.interested_services.length > 0 
          ? formData.interested_services 
          : null,
        p_expected_amount: formData.expected_amount 
          ? parseInt(formData.expected_amount) 
          : null,
        p_force_convert: forceConvert,
      });

      if (error) throw error;

      const result = data as unknown as ConversionResult;

      if (!result.success) {
        if (result.error === 'DUPLICATE_MOBILE' || result.error === 'DUPLICATE_EMAIL') {
          setDuplicateInfo({
            type: result.duplicate_type as 'mobile' | 'email',
            leadId: result.duplicate_lead_id as string,
          });
          toast({
            title: 'Duplicate Found',
            description: result.message,
            variant: 'destructive',
          });
        } else if (result.error === 'ALREADY_CONVERTED') {
          toast({
            title: 'Already Converted',
            description: result.message,
          });
          onOpenChange(false);
        } else {
          throw new Error(result.message || 'Conversion failed');
        }
      } else {
        // Success!
        setConversionSuccess({ leadId: result.lead_id as string });
        
        // Invalidate queries
        queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
        queryClient.invalidateQueries({ queryKey: ['leads'] });
        
        toast({
          title: 'Conversion Successful',
          description: 'Prospect has been converted to a lead',
        });
        
        if (onSuccess && result.lead_id) {
          onSuccess(result.lead_id);
        }
      }
    } catch (error) {
      console.error('Conversion error:', error);
      toast({
        title: 'Conversion Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: 'destructive',
      });
    } finally {
      setIsConverting(false);
    }
  };

  const handleViewDuplicate = () => {
    if (duplicateInfo) {
      window.open(`/leads?id=${duplicateInfo.leadId}`, '_blank');
    }
  };

  const handleForceConvert = () => {
    setForceConvert(true);
    setDuplicateInfo(null);
    handleConvert();
  };

  if (!prospect) return null;

  // Success state
  if (conversionSuccess) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="h-5 w-5" />
              Conversion Successful
            </DialogTitle>
          </DialogHeader>
          <div className="py-6 text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
            <div>
              <p className="text-lg font-medium">{formData.business_name}</p>
              <p className="text-sm text-muted-foreground">
                has been converted to a Lead
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 text-sm">
              <Badge variant="outline">Score: {formData.lead_score}</Badge>
              <Badge>{prospect.lead_classification?.toUpperCase()}</Badge>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button onClick={() => window.open(`/leads`, '_blank')}>
              <ExternalLink className="h-4 w-4 mr-2" />
              View Lead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRight className="h-5 w-5" />
            Convert Prospect to Lead
          </DialogTitle>
          <DialogDescription>
            Review and edit the information before converting this AI Prospect into a Lead.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-6">
            {/* Prospect Summary Card */}
            <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Source Prospect</span>
                <div className="flex gap-2">
                  <Badge variant={prospect.lead_classification === 'hot' ? 'destructive' : 'secondary'}>
                    {prospect.lead_classification?.toUpperCase() || 'UNKNOWN'}
                  </Badge>
                  <Badge variant="outline">Score: {prospect.lead_score || 0}</Badge>
                </div>
              </div>
              <p className="text-lg font-semibold">{prospect.company_name}</p>
              {prospect.ai_research_summary && (
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {prospect.ai_research_summary}
                </p>
              )}
            </div>

            {/* Duplicate Warning */}
            {duplicateInfo && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Duplicate Detected</AlertTitle>
                <AlertDescription className="space-y-3">
                  <p>
                    A lead with the same {duplicateInfo.type} already exists in the system.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={handleViewDuplicate}>
                      <ExternalLink className="h-4 w-4 mr-1" />
                      View Existing Lead
                    </Button>
                    <Button size="sm" variant="destructive" onClick={handleForceConvert}>
                      <GitMerge className="h-4 w-4 mr-1" />
                      Create Anyway
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            <Separator />

            {/* Form Fields */}
            <div className="grid gap-4">
              {/* Business Name */}
              <div className="grid gap-2">
                <Label className="flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Business Name *
                </Label>
                <Input
                  value={formData.business_name}
                  onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                  placeholder="Company / Business name"
                />
              </div>

              {/* Contact Person & Mobile */}
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Contact Person *
                  </Label>
                  <Input
                    value={formData.contact_person}
                    onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                    placeholder="Primary contact name"
                  />
                </div>
                <div className="grid gap-2">
                  <Label className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    Mobile *
                  </Label>
                  <Input
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    placeholder="Phone number"
                  />
                </div>
              </div>

              {/* Email & City */}
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Email
                  </Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Email address"
                  />
                </div>
                <div className="grid gap-2">
                  <Label className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    City *
                  </Label>
                  <Input
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="City"
                  />
                </div>
              </div>

              {/* Industry & Category */}
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Industry</Label>
                  <Select
                    value={formData.industry_id}
                    onValueChange={(v) => setFormData({ ...formData, industry_id: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select industry" />
                    </SelectTrigger>
                    <SelectContent>
                      {industries.map((ind) => (
                        <SelectItem key={ind.id} value={ind.id}>
                          {ind.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Client Category</Label>
                  <Select
                    value={formData.client_category}
                    onValueChange={(v) => setFormData({ ...formData, client_category: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CLIENT_CATEGORIES.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Lead Source & Score */}
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Lead Source</Label>
                  <Select
                    value={formData.lead_source}
                    onValueChange={(v) => setFormData({ ...formData, lead_source: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LEAD_SOURCES.map((src) => (
                        <SelectItem key={src.value} value={src.value}>
                          {src.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label className="flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Lead Score
                  </Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={formData.lead_score}
                    onChange={(e) => setFormData({ ...formData, lead_score: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>

              {/* Interested Services */}
              <div className="grid gap-2">
                <Label>Interested Services</Label>
                <MultiSelect
                  options={services.map(s => ({ value: s.id, label: s.name }))}
                  selected={formData.interested_services}
                  onChange={(values) => setFormData({ ...formData, interested_services: values })}
                  placeholder="Select services..."
                />
              </div>

              {/* Expected Amount */}
              <div className="grid gap-2">
                <Label>Expected Deal Value</Label>
                <Input
                  type="number"
                  value={formData.expected_amount}
                  onChange={(e) => setFormData({ ...formData, expected_amount: e.target.value })}
                  placeholder="Expected amount"
                />
              </div>

              {/* Remarks */}
              <div className="grid gap-2">
                <Label>Remarks / Notes</Label>
                <Textarea
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  placeholder="Additional notes from AI research..."
                  rows={3}
                />
              </div>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="gap-2 mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isConverting}>
            Cancel
          </Button>
          <Button onClick={handleConvert} disabled={isConverting}>
            {isConverting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Converting...
              </>
            ) : (
              <>
                <ArrowRight className="h-4 w-4 mr-2" />
                Convert to Lead
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
