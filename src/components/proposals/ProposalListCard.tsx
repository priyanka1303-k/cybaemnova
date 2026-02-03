import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Plus, 
  Eye, 
  Download, 
  Send, 
  Clock, 
  CheckCircle, 
  XCircle,
  ChevronDown,
  ChevronUp,
  History,
  User
} from 'lucide-react';
import { useProposals, Proposal, ProposalStatus } from '@/hooks/useProposals';
import { formatCurrency, formatDate } from '@/lib/formatters';
import ProposalBuilderDialog from './ProposalBuilderDialog';
import ProposalVersionsDialog from './ProposalVersionsDialog';
import { downloadProposalPdf, openProposalPreview } from '@/lib/proposalPdf';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ProposalListCardProps {
  leadId?: string;
  closureId?: string;
  clientName?: string;
  clientIndustry?: string;
  services?: string[];
  amount?: number;
  currency?: string;
}

const ProposalListCard: React.FC<ProposalListCardProps> = ({
  leadId,
  closureId,
  clientName,
  clientIndustry,
  services,
  amount,
  currency,
}) => {
  const { proposals, isLoading, updateStatus, shareProposal } = useProposals(leadId, closureId);
  const [isExpanded, setIsExpanded] = useState(true);
  const [showBuilder, setShowBuilder] = useState(false);
  const [showVersions, setShowVersions] = useState<string | null>(null);

  const getStatusBadge = (status: ProposalStatus) => {
    switch (status) {
      case 'draft':
        return <Badge variant="secondary">Draft</Badge>;
      case 'review':
        return <Badge className="bg-amber-500 text-white">Review</Badge>;
      case 'approved':
        return <Badge className="bg-green-500 text-white">Approved</Badge>;
      case 'sent':
        return <Badge className="bg-blue-500 text-white">Sent</Badge>;
      case 'accepted':
        return <Badge className="bg-emerald-500 text-white">Accepted</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const handleDownload = (proposal: Proposal) => {
    downloadProposalPdf({
      proposalNumber: proposal.proposal_number,
      coverTitle: proposal.cover_title || `Proposal for ${proposal.client_name}`,
      clientName: proposal.client_name,
      clientIndustry: proposal.client_industry,
      contactPerson: proposal.contact_person,
      contactEmail: proposal.contact_email,
      executiveSummary: proposal.executive_summary,
      aboutCompany: proposal.about_company,
      scopeOfServices: proposal.scope_of_services,
      deliverables: proposal.deliverables,
      timeline: proposal.timeline,
      commercialsSummary: proposal.commercials_summary,
      whyUs: proposal.why_us,
      termsAndNextSteps: proposal.terms_and_next_steps,
      totalAmount: proposal.total_amount,
      currency: proposal.currency,
      validTill: proposal.valid_till,
      status: proposal.status,
      createdAt: proposal.created_at,
      version: proposal.current_version,
    });
  };

  const handlePreview = (proposal: Proposal) => {
    openProposalPreview({
      proposalNumber: proposal.proposal_number,
      coverTitle: proposal.cover_title || `Proposal for ${proposal.client_name}`,
      clientName: proposal.client_name,
      clientIndustry: proposal.client_industry,
      contactPerson: proposal.contact_person,
      contactEmail: proposal.contact_email,
      executiveSummary: proposal.executive_summary,
      aboutCompany: proposal.about_company,
      scopeOfServices: proposal.scope_of_services,
      deliverables: proposal.deliverables,
      timeline: proposal.timeline,
      commercialsSummary: proposal.commercials_summary,
      whyUs: proposal.why_us,
      termsAndNextSteps: proposal.terms_and_next_steps,
      totalAmount: proposal.total_amount,
      currency: proposal.currency,
      validTill: proposal.valid_till,
      status: proposal.status,
      createdAt: proposal.created_at,
      version: proposal.current_version,
    });
  };

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between text-base">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Sales Proposals
              {proposals.length > 0 && (
                <Badge variant="outline" className="ml-2">
                  {proposals.length}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowBuilder(true)}>
                <Plus className="w-4 h-4 mr-1" />
                New Proposal
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
            </div>
          </CardTitle>
        </CardHeader>

        {isExpanded && (
          <CardContent className="space-y-3">
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading proposals...</p>
            ) : proposals.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-2 opacity-20" />
                <p>No proposals yet</p>
                <p className="text-sm">Create a professional sales proposal</p>
              </div>
            ) : (
              proposals.map((proposal) => (
                <div
                  key={proposal.id}
                  className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{proposal.proposal_number}</span>
                        {getStatusBadge(proposal.status)}
                        <Badge variant="outline" className="text-xs">
                          v{proposal.current_version}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {proposal.cover_title || proposal.client_name}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(proposal.created_at)}
                        </span>
                        {proposal.creator && (
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {proposal.creator.full_name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-semibold text-lg">
                        {formatCurrency(proposal.total_amount)}
                      </p>
                      <p className="text-xs text-muted-foreground">{proposal.currency}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePreview(proposal)}
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      Preview
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownload(proposal)}
                    >
                      <Download className="w-4 h-4 mr-1" />
                      PDF
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowVersions(proposal.id)}
                    >
                      <History className="w-4 h-4 mr-1" />
                      History
                    </Button>

                    {proposal.status === 'approved' && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="default" size="sm">
                            <Send className="w-4 h-4 mr-1" />
                            Share
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem
                            onClick={() => shareProposal.mutate({ id: proposal.id, channel: 'email' })}
                          >
                            Email
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => shareProposal.mutate({ id: proposal.id, channel: 'portal' })}
                          >
                            Client Portal
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => shareProposal.mutate({ id: proposal.id, channel: 'whatsapp' })}
                          >
                            WhatsApp
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}

                    {proposal.status === 'draft' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateStatus.mutate({ id: proposal.id, status: 'review' })}
                      >
                        Submit for Review
                      </Button>
                    )}

                    {proposal.status === 'review' && (
                      <>
                        <Button
                          variant="default"
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() => updateStatus.mutate({ id: proposal.id, status: 'approved' })}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => updateStatus.mutate({ id: proposal.id, status: 'rejected' })}
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        )}
      </Card>

      <ProposalBuilderDialog
        open={showBuilder}
        onOpenChange={setShowBuilder}
        leadId={leadId}
        closureId={closureId}
        defaultData={{
          client_name: clientName || '',
          client_industry: clientIndustry,
          services,
          amount,
          currency,
        }}
      />

      {showVersions && (
        <ProposalVersionsDialog
          open={!!showVersions}
          onOpenChange={() => setShowVersions(null)}
          proposalId={showVersions}
        />
      )}
    </>
  );
};

export default ProposalListCard;
