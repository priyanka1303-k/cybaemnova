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
} from 'lucide-react';
import { useQuotations, Quotation, QuotationStatus } from '@/hooks/useQuotations';
import { useUsers } from '@/hooks/useUsers';
import { formatCurrency, formatDate } from '@/lib/formatters';
import CreateQuotationDialog from './CreateQuotationDialog';
import QuotationAuditDialog from './QuotationAuditDialog';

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
}

const STATUS_CONFIG: Record<QuotationStatus, { label: string; color: string; icon: React.ReactNode }> = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-700', icon: <FileText className="w-3 h-3" /> },
  sent: { label: 'Sent', color: 'bg-blue-100 text-blue-700', icon: <Send className="w-3 h-3" /> },
  revised: { label: 'Revised', color: 'bg-amber-100 text-amber-700', icon: <Clock className="w-3 h-3" /> },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-700', icon: <CheckCircle className="w-3 h-3" /> },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700', icon: <XCircle className="w-3 h-3" /> },
  expired: { label: 'Expired', color: 'bg-gray-100 text-gray-500', icon: <Clock className="w-3 h-3" /> },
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
}) => {
  const { quotations, isLoading, shareQuotation, updateStatus, assignQuotation } = useQuotations(
    leadId,
    closureId,
    clientId
  );
  const { users } = useUsers();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [auditDialogOpen, setAuditDialogOpen] = useState(false);
  const [selectedQuotationId, setSelectedQuotationId] = useState<string | null>(null);

  const handleShare = async (quotation: Quotation, channel: 'email' | 'portal' | 'whatsapp') => {
    await shareQuotation.mutateAsync({ id: quotation.id, channel });
  };

  const handleStatusChange = async (quotation: Quotation, status: QuotationStatus) => {
    await updateStatus.mutateAsync({ id: quotation.id, status });
  };

  const handleAssign = async (quotationId: string, ownerId: string) => {
    await assignQuotation.mutateAsync({ id: quotationId, ownerId });
  };

  const openAuditLog = (quotationId: string) => {
    setSelectedQuotationId(quotationId);
    setAuditDialogOpen(true);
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
                className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">#{quotation.quotation_number}</span>
                    {quotation.title && (
                      <span className="text-muted-foreground">- {quotation.title}</span>
                    )}
                    <Badge className={STATUS_CONFIG[quotation.status].color}>
                      {STATUS_CONFIG[quotation.status].icon}
                      <span className="ml-1">{STATUS_CONFIG[quotation.status].label}</span>
                    </Badge>
                    {quotation.share_with_client ? (
                      <Badge variant="outline" className="text-green-600 border-green-300">
                        <Globe className="w-3 h-3 mr-1" />
                        Shared
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-600 border-amber-300">
                        <Eye className="w-3 h-3 mr-1" />
                        Internal Only
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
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
                </div>

                <div className="flex items-center gap-2">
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
                      {/* Share options - only if not already shared */}
                      {!quotation.share_with_client && (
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
                      {quotation.status === 'draft' && (
                        <DropdownMenuItem onClick={() => handleStatusChange(quotation, 'sent')}>
                          <Send className="w-4 h-4 mr-2 text-blue-600" />
                          Mark as Sent
                        </DropdownMenuItem>
                      )}
                      
                      <DropdownMenuSeparator />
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

      <QuotationAuditDialog
        open={auditDialogOpen}
        onOpenChange={setAuditDialogOpen}
        quotationId={selectedQuotationId}
      />
    </>
  );
};

export default QuotationListCard;
