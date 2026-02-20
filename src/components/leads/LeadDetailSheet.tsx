import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Building2, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  FileText,
  ArrowRightCircle,
  Pencil,
} from 'lucide-react';
import { formatDate, formatPhone, formatCurrency } from '@/lib/formatters';
import { LEAD_SOURCE_LABELS, CALL_STATUS_LABELS } from '@/types/crm';
import StatusBadge from '@/components/common/StatusBadge';
import InterestedLeadQuotationPanel from './InterestedLeadQuotationPanel';
import QuotationListCard from '@/components/quotations/QuotationListCard';
import { AssignedUsersSection } from '@/components/shared/AssignedUsersSection';

interface LeadDetailSheetProps {
  lead: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onConvert: () => void;
}

const LeadDetailSheet: React.FC<LeadDetailSheetProps> = ({
  lead,
  open,
  onOpenChange,
  onEdit,
  onConvert,
}) => {
  if (!lead) return null;

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'closed': return 'success';
      case 'interested': return 'primary';
      case 'call_back': return 'warning';
      case 'lost': return 'destructive';
      default: return 'muted';
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader className="pb-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Lead #{lead.lead_number}
            </SheetTitle>
            <StatusBadge 
              status={CALL_STATUS_LABELS[lead.call_status as keyof typeof CALL_STATUS_LABELS]} 
              variant={getStatusVariant(lead.call_status)} 
            />
          </div>
        </SheetHeader>

        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Pencil className="w-4 h-4 mr-2" />
              Edit
            </Button>
            {lead.call_status !== 'closed' && lead.call_status !== 'lost' && (
              <Button size="sm" onClick={onConvert}>
                <ArrowRightCircle className="w-4 h-4 mr-2" />
                Convert to Deal
              </Button>
            )}
          </div>

          <Tabs defaultValue={lead.call_status === 'interested' ? 'quotation' : 'details'}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="quotation">
                Quotation
                {lead.call_status === 'interested' && (
                  <Badge variant="secondary" className="ml-2 text-xs">!</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="space-y-4 mt-4">
              {/* Business Info */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Business Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{lead.business_name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span>{lead.contact_person}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{formatPhone(lead.mobile)}</span>
                  </div>
                  {lead.email && (
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span>{lead.email}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span>{lead.city}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Lead Details */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Lead Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Source</span>
                      <p className="font-medium">
                        {LEAD_SOURCE_LABELS[lead.lead_source as keyof typeof LEAD_SOURCE_LABELS]}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Created</span>
                      <p className="font-medium">{formatDate(lead.created_at)}</p>
                    </div>
                    {lead.expected_amount && (
                      <div>
                        <span className="text-muted-foreground">Expected Value</span>
                        <p className="font-medium">
                          {formatCurrency(lead.expected_amount)}
                        </p>
                      </div>
                    )}
                    {lead.next_followup_date && (
                      <div>
                        <span className="text-muted-foreground">Next Follow-up</span>
                        <p className="font-medium">{formatDate(lead.next_followup_date)}</p>
                      </div>
                    )}
                  </div>
                  {lead.remarks && (
                    <div className="pt-2 border-t">
                      <span className="text-sm text-muted-foreground">Remarks</span>
                      <p className="mt-1 text-sm">{lead.remarks}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Multi-user assignment */}
              <AssignedUsersSection entityType="lead" entityId={lead.id} />
            </TabsContent>

            <TabsContent value="quotation" className="mt-4">
              {/* Show quotation panel for interested leads */}
              {lead.call_status === 'interested' ? (
                <InterestedLeadQuotationPanel lead={lead} />
              ) : (
                <div className="space-y-4">
                  <QuotationListCard
                    leadId={lead.id}
                    businessName={lead.business_name}
                    contactPerson={lead.contact_person}
                    contactEmail={lead.email}
                    contactPhone={lead.mobile}
                    expectedAmount={lead.expected_amount}
                    expectedCurrency={lead.expected_currency}
                    interestedServices={lead.interested_services}
                    canCreate={lead.call_status !== 'lost'}
                  />
                </div>
              )}
            </TabsContent>

            <TabsContent value="history" className="mt-4">
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  <Calendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>Activity history coming soon</p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default LeadDetailSheet;
