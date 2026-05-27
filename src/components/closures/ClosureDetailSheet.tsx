import React from 'react';
import ClassificationPanel from '@/components/classification/ClassificationPanel';
import EntityMeetingsPanel from '@/components/meetings/EntityMeetingsPanel';
import EntityVisitsPanel from '@/components/shared/EntityVisitsPanel';
import { AIDealCoach } from '@/components/ai/AIDealCoach';
import AINextBestAction from '@/components/ai/AINextBestAction';
import EntityCallHistory from '@/components/calling/EntityCallHistory';
import FollowUpReminderPanel from '@/components/reminders/FollowUpReminderPanel';
import { DealMomentumBadge } from './DealMomentumBadge';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Building2, 
  Phone, 
  Mail, 
  Calendar, 
  FileText,
  CreditCard,
  Pencil,
  Truck,
  ClipboardList,
  Banknote,
  Timer,
  Wrench,
} from 'lucide-react';
import EntityTimeTracker from '@/components/shared/EntityTimeTracker';
import { formatDate, formatPhone, formatCurrency } from '@/lib/formatters';
import { PAYMENT_STATUS_LABELS } from '@/types/crm';
import StatusBadge from '@/components/common/StatusBadge';
import QuotationListCard from '@/components/quotations/QuotationListCard';
import ProformaInvoiceList from '@/components/quotations/ProformaInvoiceList';
import ExternalInvoiceStatusCard from '@/components/closures/ExternalInvoiceStatusCard';
import BillingSopChecklist from '@/components/quotations/BillingSopChecklist';
import PaymentDialog from '@/components/payments/PaymentDialog';
import { AssignedUsersSection } from '@/components/shared/AssignedUsersSection';
import EntityChatPanel from '@/components/chat/EntityChatPanel';
import { PaymentMilestonesCard } from '@/components/payments/PaymentMilestonesCard';
import SubDealsSection from './SubDealsSection';
import LinkedAgreementsPanel from '@/components/agreements/LinkedAgreementsPanel';

interface ClosureDetailSheetProps {
  closure: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  isDeliveryRole?: boolean;
  hideFinance?: boolean;
}

const ClosureDetailSheet: React.FC<ClosureDetailSheetProps> = ({
  closure,
  open,
  onOpenChange,
  onEdit,
  isDeliveryRole = false,
  hideFinance = false,
}) => {
  if (!closure) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader className="pb-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Deal #{closure.deal_number}
            </SheetTitle>
            {!hideFinance && (
              <StatusBadge 
                status={PAYMENT_STATUS_LABELS[closure.payment_status as keyof typeof PAYMENT_STATUS_LABELS] || closure.payment_status} 
                variant={closure.payment_status === 'paid' ? 'success' : closure.payment_status === 'partial' ? 'primary' : 'warning'} 
              />
            )}
            <DealMomentumBadge
              createdAt={closure.created_at}
              updatedAt={closure.updated_at}
              paymentStatus={closure.payment_status}
              compact
            />
          </div>
        </SheetHeader>

        <div className="space-y-6">
          {/* Quick Actions */}
          {!isDeliveryRole && (
            <div className="flex gap-2 flex-wrap">
              <Button variant="outline" size="sm" onClick={onEdit}>
                <Pencil className="w-4 h-4 mr-2" />
                Edit
              </Button>
              {!hideFinance && (
                <PaymentDialog closure={closure} trigger={
                  <Button variant="outline" size="sm">
                    <CreditCard className="w-4 h-4 mr-2" />
                    Payment
                  </Button>
                } />
              )}
            </div>
          )}

          {/* AI Next Best Action */}
          <AINextBestAction
            entityType="deal"
            entityId={closure.id}
            entityData={closure}
            compact
          />

          <Tabs defaultValue="details">
            <div className="overflow-x-auto -mx-1 px-1">
              <TabsList className="inline-flex h-9 w-max gap-0.5 p-1">
                <TabsTrigger value="details" className="text-xs px-2.5 py-1.5">Details</TabsTrigger>
                <TabsTrigger value="ai-coach" className="text-xs px-2.5 py-1.5">AI Coach</TabsTrigger>
                {!hideFinance && <TabsTrigger value="payments" className="text-xs px-2.5 py-1.5">Payments</TabsTrigger>}
                {!hideFinance && <TabsTrigger value="quotations" className="text-xs px-2.5 py-1.5">Quotes</TabsTrigger>}
                {!hideFinance && <TabsTrigger value="proformas" className="text-xs px-2.5 py-1.5">Proformas</TabsTrigger>}
                {!hideFinance && <TabsTrigger value="invoices" className="text-xs px-2.5 py-1.5">Invoice</TabsTrigger>}
                {!hideFinance && <TabsTrigger value="sop" className="text-xs px-2.5 py-1.5">SOP</TabsTrigger>}
                <TabsTrigger value="time" className="text-xs px-2.5 py-1.5"><Timer className="h-3 w-3 mr-1" />Time</TabsTrigger>
                <TabsTrigger value="calls" className="text-xs px-2.5 py-1.5"><Phone className="h-3 w-3 mr-1" />Calls</TabsTrigger>
                <TabsTrigger value="followups" className="text-xs px-2.5 py-1.5">Follow-ups</TabsTrigger>
                <TabsTrigger value="visits" className="text-xs px-2.5 py-1.5"><Wrench className="h-3 w-3 mr-1" />Visits</TabsTrigger>
                <TabsTrigger value="chat" className="text-xs px-2.5 py-1.5">Chat</TabsTrigger>
                <TabsTrigger value="classify" className="text-xs px-2.5 py-1.5">Classify</TabsTrigger>
                <TabsTrigger value="meetings" className="text-xs px-2.5 py-1.5">Meetings</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="classify" className="mt-4">
              <ClassificationPanel entityType="deal" entityId={closure.id} />
            </TabsContent>
            <TabsContent value="meetings" className="mt-4">
              <EntityMeetingsPanel entityType="deal" entityId={closure.id} entityName={closure.business_name} />
            </TabsContent>

            <TabsContent value="time" className="mt-4">
              <EntityTimeTracker
                entityType="deal"
                entityId={closure.id}
                entityName={`Deal #${closure.deal_number} - ${closure.business_name}`}
                projectId={closure.project_id}
              />
            </TabsContent>

            <TabsContent value="ai-coach" className="mt-4">
              <AIDealCoach closure={closure} />
            </TabsContent>

            <TabsContent value="payments" className="mt-4">
              <PaymentMilestonesCard
                closureId={closure.id}
                dealAmount={closure.amount}
                hideFinance={hideFinance}
              />
            </TabsContent>

            <TabsContent value="details" className="space-y-4 mt-4">
              {/* Business Info */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Business Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{closure.business_name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{formatPhone(closure.mobile)}</span>
                  </div>
                  {closure.client_email && (
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span>{closure.client_email}</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Deal Details - Hidden for delivery, finance fields hidden for non-finance roles */}
              {!isDeliveryRole && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Deal Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Industry</span>
                        <p className="font-medium">
                          {closure.industries?.name || '-'}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Created</span>
                        <p className="font-medium">{formatDate(closure.created_at)}</p>
                      </div>
                      {!hideFinance && (
                        <div>
                          <span className="text-muted-foreground">Amount (per cycle)</span>
                          <p className="font-medium text-lg">{formatCurrency(closure.amount)}</p>
                        </div>
                      )}
                      {!hideFinance && closure.payment_type && (
                        <div>
                          <span className="text-muted-foreground">Payment Type</span>
                          <p className="font-medium capitalize">{(closure.payment_type || 'one_time').replace(/_/g, ' ')}</p>
                        </div>
                      )}
                      {!hideFinance && closure.payment_type && closure.payment_type !== 'one_time' && (
                        <>
                          <div>
                            <span className="text-muted-foreground">Total Value</span>
                            <p className="font-medium text-lg text-primary">{formatCurrency(closure.total_value || closure.amount)}</p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">MRR</span>
                            <p className="font-medium text-success">{formatCurrency(closure.mrr || 0)}</p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">ARR</span>
                            <p className="font-medium text-primary">{formatCurrency(closure.arr || 0)}</p>
                          </div>
                          {closure.start_date && (
                            <div>
                              <span className="text-muted-foreground">Billing Period</span>
                              <p className="font-medium">{formatDate(closure.start_date)} — {closure.end_date ? formatDate(closure.end_date) : 'Ongoing'}</p>
                            </div>
                          )}
                        </>
                      )}
                      {!hideFinance && (
                        <div>
                          <span className="text-muted-foreground">Payment Status</span>
                          <p className="font-medium">
                            {PAYMENT_STATUS_LABELS[closure.payment_status as keyof typeof PAYMENT_STATUS_LABELS]}
                          </p>
                        </div>
                      )}
                    </div>
                    {closure.remarks && (
                      <div className="pt-2 border-t">
                        <span className="text-sm text-muted-foreground">Remarks</span>
                        <p className="mt-1 text-sm">{closure.remarks}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Linked Agreements + Sub-Deals */}
              {!isDeliveryRole && (
                <>
                  <LinkedAgreementsPanel link="deal_id" entityId={closure.id} />
                  <SubDealsSection
                    dealId={closure.id}
                    dealAmount={closure.amount}
                    calcMode={closure.amount_calc_mode || 'manual'}
                    currency={closure.currency}
                  />
                </>
              )}

              {/* Multi-user assignment */}
              {!isDeliveryRole && (
                <AssignedUsersSection entityType="closure" entityId={closure.id} />
              )}

              {/* Delivery Status */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Truck className="w-4 h-4" />
                    Delivery Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {closure.delivery_owner_id ? (
                    <Badge variant="secondary">
                      Delivery Assigned
                    </Badge>
                  ) : (
                    <Badge variant="outline">
                      Pending Assignment
                    </Badge>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="quotations" className="mt-4">
              <QuotationListCard
                closureId={closure.id}
                businessName={closure.business_name}
                contactEmail={closure.client_email}
                contactPhone={closure.mobile}
                expectedAmount={closure.amount}
                canCreate={!isDeliveryRole}
                showProformas={false}
              />
            </TabsContent>

            <TabsContent value="proformas" className="mt-4">
              {isDeliveryRole ? (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Proforma access restricted</p>
                    <p className="text-sm">Financial documents are not visible to your role</p>
                  </CardContent>
                </Card>
              ) : (
                <ProformaInvoiceList
                  closureId={closure.id}
                  canCreateFromQuotation={true}
                />
              )}
            </TabsContent>

            <TabsContent value="invoices" className="mt-4">
              <ExternalInvoiceStatusCard
                closureId={closure.id}
                dealAmount={closure.amount}
                currency={closure.currency}
                isDeliveryRole={isDeliveryRole}
              />
            </TabsContent>

            <TabsContent value="sop" className="mt-4">
              <BillingSopChecklist
                closureId={closure.id}
                isDeliveryRole={isDeliveryRole}
              />
            </TabsContent>
            <TabsContent value="calls" className="mt-4">
              <EntityCallHistory entityType="deal" entityId={closure.id} />
            </TabsContent>
            <TabsContent value="followups" className="mt-4">
              <FollowUpReminderPanel entityType="deal" entityId={closure.id} />
            </TabsContent>
            <TabsContent value="visits" className="mt-4">
              <EntityVisitsPanel entityType="deal" entityId={closure.id} entityName={closure.business_name} clientId={closure.client_id} />
            </TabsContent>
            <TabsContent value="chat" className="mt-4">
              <EntityChatPanel
                entityType="closure"
                entityId={closure.id}
                entityName={`Deal #${closure.deal_number}: ${closure.business_name}`}
              />
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default ClosureDetailSheet;
