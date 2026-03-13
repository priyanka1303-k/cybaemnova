import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  FileText,
  Plus,
  MoreHorizontal,
  Send,
  Mail,
  MessageSquare,
  Globe,
  User,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  History,
  GitBranch,
  AlertTriangle,
  FileCheck,
  Download,
  Edit,
} from 'lucide-react';
import { useQuotations, Quotation, QuotationStatus } from '@/hooks/useQuotations';
import { useQuotationApprovals } from '@/hooks/useQuotationGovernance';
import { useUsers } from '@/hooks/useUsers';
import { formatCurrency, formatDate } from '@/lib/formatters';
import CreateQuotationDialog from './CreateQuotationDialog';
import EditQuotationDialog from './EditQuotationDialog';
import QuotationAuditDialog from './QuotationAuditDialog';
import QuotationVersionHistory from './QuotationVersionHistory';
import ProformaInvoiceList from './ProformaInvoiceList';
import QuotationSlaBadge from './QuotationSlaBadge';
import QuotationPdfActions from './QuotationPdfActions';
import QuotationTasksPanel from './QuotationTasksPanel';
import QuotationWorkflowProgress from './QuotationWorkflowProgress';

interface QuotationListCardProps {
  leadId?: string;
  closureId?: string;
  clientId?: string;
  businessName: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
  expectedAmount?: number;
  expectedCurrency?: string;
  interestedServices?: string[];
  canCreate?: boolean;
  showProformas?: boolean;
}

const STATUS_CONFIG: Record<QuotationStatus, { label: string; color: string; icon: React.ReactNode }> = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300', icon: <FileText className="w-3 h-3" /> },
  sent: { label: 'Sent', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300', icon: <Send className="w-3 h-3" /> },
  revised: { label: 'Revised', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300', icon: <Clock className="w-3 h-3" /> },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300', icon: <CheckCircle className="w-3 h-3" /> },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300', icon: <XCircle className="w-3 h-3" /> },
  expired: { label: 'Expired', color: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400', icon: <Clock className="w-3 h-3" /> },
  pending_approval: { label: 'Pending Approval', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300', icon: <AlertTriangle className="w-3 h-3" /> },
  in_review: { label: 'In Review', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300', icon: <Eye className="w-3 h-3" /> },
  sent_to_client: { label: 'Sent to Client', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300', icon: <Send className="w-3 h-3" /> },
};

const APPROVAL_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' },
  pending_approval: { label: 'Pending Approval', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300' },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300' },
  sent_to_client: { label: 'Sent to Client', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300' },
  revised: { label: 'Revised', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300' },
  expired: { label: 'Expired', color: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400' },
  converted: { label: 'Converted', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' },
};

const QuotationListCard: React.FC<QuotationListCardProps> = ({
  leadId,
  closureId,
  clientId,
  businessName,
  contactPerson,
  contactEmail,
  contactPhone,
  expectedAmount,
  expectedCurrency,
  interestedServices,
  canCreate = true,
  showProformas = false,
}) => {
  const { quotations, isLoading, shareQuotation, updateStatus, assignQuotation } = useQuotations(
    leadId,
    closureId,
    clientId
  );
  const { requestApproval } = useQuotationApprovals();
  const { users } = useUsers();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState<Quotation | null>(null);
  const [auditDialogOpen, setAuditDialogOpen] = useState(false);
  const [versionDialogOpen, setVersionDialogOpen] = useState(false);
  const [selectedQuotationId, setSelectedQuotationId] = useState<string | null>(null);

  // Check if quotation can be edited
  // Editable if: Draft, Rejected, or Revision Requested
  // NOT editable if: Approved, Accepted by Client
  const canEditQuotation = (q: Quotation) => {
    const editableStatuses: QuotationStatus[] = ['draft', 'rejected', 'revised', 'in_review'];
    const isApprovedOrAccepted = q.approval_status === 'approved' || q.approval_status === 'sent_to_client';
    return editableStatuses.includes(q.status) && !isApprovedOrAccepted;
  };

  const openEditDialog = (quotation: Quotation) => {
    setEditingQuotation(quotation);
    setEditDialogOpen(true);
  };

  const handleShare = async (quotation: Quotation, channel: 'email' | 'portal' | 'whatsapp') => {
    // Check if quotation requires approval and is not approved
    if (quotation.requires_approval && quotation.approval_status !== 'approved') {
      return; // Cannot share unapproved quotation
    }
    await shareQuotation.mutateAsync({ id: quotation.id, channel });
  };

  const handleStatusChange = async (quotation: Quotation, status: QuotationStatus) => {
    await updateStatus.mutateAsync({ id: quotation.id, status });
  };

  const handleAssign = async (quotationId: string, ownerId: string) => {
    await assignQuotation.mutateAsync({ id: quotationId, ownerId });
  };

  const handleRequestApproval = async (quotation: Quotation, type: 'quotation' | 'discount') => {
    await requestApproval.mutateAsync({
      quotation_id: quotation.id,
      approval_type: type,
      discount_percent: type === 'discount' ? quotation.discount_percent : undefined,
      original_amount: quotation.amount,
      discounted_amount: quotation.total_amount,
    });
  };

  const openAuditLog = (quotationId: string) => {
    setSelectedQuotationId(quotationId);
    setAuditDialogOpen(true);
  };

  const openVersionHistory = (quotationId: string) => {
    setSelectedQuotationId(quotationId);
    setVersionDialogOpen(true);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-muted rounded w-1/3" />
            <div className="h-20 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Quotations ({quotations.length})
          </CardTitle>
          {canCreate && (
            <Button size="sm" onClick={() => setCreateDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-1" />
              Create Quotation
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {quotations.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No quotations yet</p>
              {canCreate && (
                <Button variant="link" onClick={() => setCreateDialogOpen(true)}>
                  Create first quotation
                </Button>
              )}
            </div>
          ) : (
            quotations.map((quotation) => (
              <div
                key={quotation.id}
                className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-muted/50 rounded-lg border gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium font-mono">
                      {quotation.formatted_number || `#${quotation.quotation_number}`}
                    </span>
                    {quotation.title && (
                      <span className="text-muted-foreground">- {quotation.title}</span>
                    )}
                    {quotation.current_version > 1 && (
                      <Badge variant="outline" className="text-xs">
                        <GitBranch className="w-3 h-3 mr-1" />
                        v{quotation.current_version}
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={STATUS_CONFIG[quotation.status]?.color || 'bg-muted'}>
                      {STATUS_CONFIG[quotation.status]?.icon}
                      <span className="ml-1">{STATUS_CONFIG[quotation.status]?.label}</span>
                    </Badge>
                    
                    {quotation.approval_status && quotation.approval_status !== 'draft' && (
                      <Badge className={APPROVAL_STATUS_CONFIG[quotation.approval_status]?.color || 'bg-muted'}>
                        {quotation.approval_status === 'pending_approval' && <AlertTriangle className="w-3 h-3 mr-1" />}
                        {APPROVAL_STATUS_CONFIG[quotation.approval_status]?.label}
                      </Badge>
                    )}
                    
                    {quotation.share_with_client ? (
                      <Badge variant="outline" className="text-green-600 border-green-300 dark:text-green-400 dark:border-green-700">
                        <Globe className="w-3 h-3 mr-1" />
                        Shared
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-600 border-amber-300 dark:text-amber-400 dark:border-amber-700">
                        <Eye className="w-3 h-3 mr-1" />
                        Internal Only
                      </Badge>
                    )}
                    
                    {/* SLA Badge */}
                    {quotation.sla_deadline && (
                      <QuotationSlaBadge
                        slaStatus={quotation.sla_status as any}
                        slaDeadline={quotation.sla_deadline}
                        currentStageEnteredAt={quotation.current_stage_entered_at}
                      />
                    )}
                    
                    {quotation.discount_percent > 0 && (
                      <Badge 
                        variant="outline" 
                        className={quotation.discount_approved 
                          ? 'text-green-600 border-green-300 dark:text-green-400 dark:border-green-700' 
                          : 'text-red-600 border-red-300 dark:text-red-400 dark:border-red-700'
                        }
                      >
                        {quotation.discount_percent}% off
                        {quotation.discount_approved && <CheckCircle className="w-3 h-3 ml-1" />}
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {formatCurrency(quotation.total_amount)}
                    </span>
                    {quotation.quotation_owner && (
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {quotation.quotation_owner.full_name}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(quotation.created_at)}
                    </span>
                    {quotation.valid_till && (
                      <span>Valid till: {formatDate(quotation.valid_till)}</span>
                    )}
                  </div>
                  <div className="mt-2">
                    <QuotationWorkflowProgress status={quotation.status} compact />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Edit Button - visible when editable */}
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDialog(quotation)}
                          disabled={!canEditQuotation(quotation)}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {canEditQuotation(quotation) 
                          ? 'Edit quotation details' 
                          : `Cannot edit - ${quotation.status === 'approved' ? 'Quotation is approved' : 'Quotation is ' + quotation.status}`
                        }
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  
                  {/* PDF Actions */}
                  <QuotationPdfActions quotation={quotation} compact />
                  
                  {/* Quick assign */}
                  <Select
                    value={quotation.quotation_owner_id || ''}
                    onValueChange={(value) => handleAssign(quotation.id, value)}
                  >
                    <SelectTrigger className="w-36 h-8">
                      <SelectValue placeholder="Assign to..." />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.full_name || user.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {/* Approval Actions */}
                      {quotation.approval_status === 'draft' && (
                        <>
                          <DropdownMenuItem onClick={() => handleRequestApproval(quotation, 'quotation')}>
                            <FileCheck className="w-4 h-4 mr-2" />
                            Request Approval
                          </DropdownMenuItem>
                          {quotation.discount_percent > 0 && !quotation.discount_approved && (
                            <DropdownMenuItem onClick={() => handleRequestApproval(quotation, 'discount')}>
                              <AlertTriangle className="w-4 h-4 mr-2" />
                              Request Discount Approval
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                        </>
                      )}
                      
                      {/* Share options - only if approved or no approval required */}
                      {!quotation.share_with_client && 
                       (quotation.approval_status === 'approved' || !quotation.requires_approval) && (
                        <>
                          <DropdownMenuItem onClick={() => handleShare(quotation, 'email')}>
                            <Mail className="w-4 h-4 mr-2" />
                            Share via Email
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleShare(quotation, 'portal')}>
                            <Globe className="w-4 h-4 mr-2" />
                            Share to Client Portal
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleShare(quotation, 'whatsapp')}>
                            <MessageSquare className="w-4 h-4 mr-2" />
                            Share via WhatsApp
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                        </>
                      )}
                      
                      {/* Status changes */}
                      {quotation.status !== 'approved' && (
                        <DropdownMenuItem onClick={() => handleStatusChange(quotation, 'approved')}>
                          <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                          Mark as Approved
                        </DropdownMenuItem>
                      )}
                      {quotation.status !== 'rejected' && (
                        <DropdownMenuItem onClick={() => handleStatusChange(quotation, 'rejected')}>
                          <XCircle className="w-4 h-4 mr-2 text-red-600" />
                          Mark as Rejected
                        </DropdownMenuItem>
                      )}
                      {quotation.status !== 'pending_approval' && (
                        <DropdownMenuItem onClick={() => handleStatusChange(quotation, 'pending_approval' as QuotationStatus)}>
                          <AlertTriangle className="w-4 h-4 mr-2 text-amber-600" />
                          Mark as Pending Approval
                        </DropdownMenuItem>
                      )}
                      {quotation.status !== 'in_review' && (
                        <DropdownMenuItem onClick={() => handleStatusChange(quotation, 'in_review' as QuotationStatus)}>
                          <Eye className="w-4 h-4 mr-2 text-purple-600" />
                          Mark as In Review
                        </DropdownMenuItem>
                      )}
                      {quotation.status !== 'sent_to_client' && (
                        <DropdownMenuItem onClick={() => handleStatusChange(quotation, 'sent_to_client' as QuotationStatus)}>
                          <Send className="w-4 h-4 mr-2 text-blue-600" />
                          Mark as Sent to Client
                        </DropdownMenuItem>
                      )}
                      {quotation.status === 'draft' && (
                        <DropdownMenuItem onClick={() => handleStatusChange(quotation, 'sent')}>
                          <Send className="w-4 h-4 mr-2 text-blue-600" />
                          Mark as Sent
                        </DropdownMenuItem>
                      )}
                      
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => openVersionHistory(quotation.id)}>
                        <GitBranch className="w-4 h-4 mr-2" />
                        Version History
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openAuditLog(quotation.id)}>
                        <History className="w-4 h-4 mr-2" />
                        View Audit Log
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Quotation Tasks */}
      {quotations.length > 0 && quotations.map(q => (
        <QuotationTasksPanel
          key={`tasks-${q.id}`}
          quotationId={q.id}
          quotationTitle={q.formatted_number || `Quotation #${q.quotation_number}`}
        />
      ))}

      {/* Proforma Invoices Section */}
      {showProformas && quotations.some(q => q.approval_status === 'approved') && (
        <ProformaInvoiceList
          quotationId={quotations.find(q => q.approval_status === 'approved')?.id}
          closureId={closureId}
          canCreateFromQuotation={true}
        />
      )}

      <CreateQuotationDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        leadId={leadId}
        closureId={closureId}
        clientId={clientId}
        defaultData={{
          business_name: businessName,
          contact_person: contactPerson,
          contact_email: contactEmail,
          contact_phone: contactPhone,
          expected_amount: expectedAmount,
          expected_currency: expectedCurrency,
          interested_services: interestedServices,
        }}
      />

      {/* Edit Quotation Dialog */}
      {editingQuotation && (
        <EditQuotationDialog
          open={editDialogOpen}
          onOpenChange={(open) => {
            setEditDialogOpen(open);
            if (!open) setEditingQuotation(null);
          }}
          quotation={editingQuotation}
        />
      )}

      <QuotationAuditDialog
        open={auditDialogOpen}
        onOpenChange={setAuditDialogOpen}
        quotationId={selectedQuotationId}
      />

      <QuotationVersionHistory
        open={versionDialogOpen}
        onOpenChange={setVersionDialogOpen}
        quotationId={selectedQuotationId}
      />
    </>
  );
};

export default QuotationListCard;