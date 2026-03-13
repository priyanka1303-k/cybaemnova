import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, User, Calendar, Sparkles, AlertCircle } from 'lucide-react';
import { useUsers } from '@/hooks/useUsers';
import { useLeads } from '@/hooks/useLeads';
import QuotationListCard from '@/components/quotations/QuotationListCard';
import QuotationApprovalQueue from '@/components/quotations/QuotationApprovalQueue';

interface InterestedLeadQuotationPanelProps {
  lead: {
    id: string;
    lead_number: number;
    business_name: string;
    contact_person: string;
    mobile: string;
    email?: string;
    call_status: string;
    expected_amount?: number;
    expected_currency?: string;
    interested_services?: string[];
    quotation_requested?: boolean;
    quotation_owner_id?: string;
    expected_quotation_date?: string;
  };
}

const InterestedLeadQuotationPanel: React.FC<InterestedLeadQuotationPanelProps> = ({ lead }) => {
  const { users } = useUsers();
  const { updateLead } = useLeads();
  
  const [quotationRequested, setQuotationRequested] = useState(lead.quotation_requested || false);
  const [quotationOwnerId, setQuotationOwnerId] = useState(lead.quotation_owner_id || '');
  const [expectedQuotationDate, setExpectedQuotationDate] = useState(lead.expected_quotation_date || '');
  const [isSaving, setIsSaving] = useState(false);

  // Show quotation panel for interested, won, proposal_required, proposal_sent, negotiation leads
  const quotationEligibleStatuses = ['interested', 'won', 'proposal_required', 'proposal_sent', 'negotiation', 'requirement_discussion'];
  const isEligible = quotationEligibleStatuses.includes(lead.call_status);

  if (!isEligible) {
    return (
      <Card className="border-muted">
        <CardContent className="py-8 text-center text-muted-foreground">
          <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p className="font-medium">Quotation Not Available</p>
          <p className="text-sm mt-1">Quotation workflow is available when the lead status is Interested, Won, or in Proposal/Negotiation stages.</p>
        </CardContent>
      </Card>
    );
  }

  const handleSaveQuotationSettings = async () => {
    setIsSaving(true);
    try {
      await updateLead.mutateAsync({
        id: lead.id,
        quotation_requested: quotationRequested,
        quotation_owner_id: quotationOwnerId || null,
        expected_quotation_date: expectedQuotationDate || null,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-amber-600" />
            <div>
              <p className="font-medium text-amber-800 dark:text-amber-200">
                Lead is Interested!
              </p>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Configure quotation settings below to proceed with this lead.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quotation Settings */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Quotation Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Request Quotation Toggle */}
          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
            <div>
              <Label className="text-base">Request Quotation?</Label>
              <p className="text-sm text-muted-foreground">
                Enable to create and track a quotation for this lead
              </p>
            </div>
            <Switch
              checked={quotationRequested}
              onCheckedChange={setQuotationRequested}
            />
          </div>

          {quotationRequested && (
            <>
              {/* Quotation Owner */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Quotation Owner
                </Label>
                <Select value={quotationOwnerId} onValueChange={setQuotationOwnerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Assign quotation to..." />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.full_name || user.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  This user will be responsible for creating and managing the quotation
                </p>
              </div>

              {/* Expected Quotation Date */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Expected Quotation Date
                </Label>
                <Input
                  type="date"
                  value={expectedQuotationDate}
                  onChange={(e) => setExpectedQuotationDate(e.target.value)}
                />
              </div>

              {/* Important Notice */}
              <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5" />
                <div className="text-sm text-blue-800 dark:text-blue-200">
                  <p className="font-medium">Sharing Control</p>
                  <p>Quotations are NOT shared with clients by default. You must explicitly enable sharing when creating or managing a quotation.</p>
                </div>
              </div>

              {/* Save Button */}
              <Button 
                onClick={handleSaveQuotationSettings}
                disabled={isSaving}
                className="w-full"
              >
                {isSaving ? 'Saving...' : 'Save Quotation Settings'}
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* Quotation List */}
      {quotationRequested && (
        <>
          <QuotationListCard
            leadId={lead.id}
            businessName={lead.business_name}
            contactPerson={lead.contact_person}
            contactEmail={lead.email}
            contactPhone={lead.mobile}
            expectedAmount={lead.expected_amount}
            expectedCurrency={lead.expected_currency}
            interestedServices={lead.interested_services}
            canCreate={true}
          />
          
          {/* Pending Approvals */}
          <QuotationApprovalQueue />
        </>
      )}
    </div>
  );
};

export default InterestedLeadQuotationPanel;
