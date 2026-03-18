import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useMarketingLeads, LEAD_STATUS_OPTIONS, SCORING_EVENTS } from '@/hooks/useMarketingLeads';
import { useMarketingCampaigns } from '@/hooks/useMarketingCampaigns';
import MarketingLeadEditDialog from './MarketingLeadEditDialog';
import { format } from 'date-fns';
import { Zap, ArrowRight, Plus, Mail, Phone, Building2, User, Globe, Loader2, Pencil, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId: string;
}

const MarketingLeadDetailDialog: React.FC<Props> = ({ open, onOpenChange, leadId }) => {
  const { leads, logEvent, convertToSalesLead, updateLead, softDeleteLead, canEditLead, canDeleteLead } = useMarketingLeads();
  const { campaigns } = useMarketingCampaigns();
  const [selectedEvent, setSelectedEvent] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const lead = leads.find(l => l.id === leadId);

  if (!lead) return null;

  const statusCfg = LEAD_STATUS_OPTIONS.find(s => s.value === lead.status);
  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-green-600';
    if (score >= 40) return 'text-amber-600';
    return 'text-muted-foreground';
  };

  const handleLogEvent = () => {
    if (!selectedEvent) return;
    const ev = SCORING_EVENTS.find(e => e.type === selectedEvent);
    if (!ev) return;
    logEvent.mutate({ leadId: lead.id, eventType: ev.type, scoreImpact: ev.score });
    setSelectedEvent('');
  };

  const handleDelete = () => {
    softDeleteLead.mutate(lead.id, { onSuccess: () => onOpenChange(false) });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {lead.lead_name}
              <Badge className={`text-xs ${statusCfg?.color || ''}`}>{statusCfg?.label || lead.status}</Badge>
              <Badge className={`text-xs font-bold ${getScoreColor(lead.lead_score)} bg-transparent`}>
                <Zap className="w-3 h-3 mr-0.5" /> Score: {lead.lead_score}
              </Badge>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Contact Info */}
            <Card>
              <CardContent className="p-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {lead.email && (
                    <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-muted-foreground" />{lead.email}</div>
                  )}
                  {lead.phone && (
                    <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-muted-foreground" />{lead.phone}</div>
                  )}
                  {lead.company_name && (
                    <div className="flex items-center gap-2"><Building2 className="w-4 h-4 text-muted-foreground" />{lead.company_name}</div>
                  )}
                  {lead.designation && (
                    <div className="flex items-center gap-2"><User className="w-4 h-4 text-muted-foreground" />{lead.designation}</div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Source & UTM */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Source & Tracking</CardTitle></CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-muted-foreground">Source:</span> <span className="capitalize">{lead.lead_source.replace('_', ' ')}</span></div>
                  <div><span className="text-muted-foreground">Campaign:</span> {(lead as any).campaign?.campaign_name || '—'}</div>
                  {lead.utm_source && <div><span className="text-muted-foreground">utm_source:</span> {lead.utm_source}</div>}
                  {lead.utm_medium && <div><span className="text-muted-foreground">utm_medium:</span> {lead.utm_medium}</div>}
                  {lead.utm_campaign && <div><span className="text-muted-foreground">utm_campaign:</span> {lead.utm_campaign}</div>}
                </div>
              </CardContent>
            </Card>

            {/* Lead Scoring */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Zap className="w-4 h-4" /> Lead Scoring Engine
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex-1">
                    <div className="h-3 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${lead.lead_score >= 70 ? 'bg-green-500' : lead.lead_score >= 40 ? 'bg-amber-500' : 'bg-muted-foreground/30'}`}
                        style={{ width: `${Math.min(lead.lead_score, 100)}%` }}
                      />
                    </div>
                  </div>
                  <span className={`text-lg font-bold ${getScoreColor(lead.lead_score)}`}>{lead.lead_score}/100</span>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                  <Globe className="w-3 h-3" />
                  {lead.lead_score >= 70 ? 'Ready for Sales (SQL)' : lead.lead_score >= 40 ? 'Marketing Qualified (MQL)' : 'Needs more engagement'}
                </div>

                <Separator className="my-3" />

                <div className="flex gap-2 items-end">
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground mb-1">Log Scoring Event</p>
                    <Select value={selectedEvent} onValueChange={setSelectedEvent}>
                      <SelectTrigger className="text-xs"><SelectValue placeholder="Select event..." /></SelectTrigger>
                      <SelectContent>
                        {SCORING_EVENTS.map(e => (
                          <SelectItem key={e.type} value={e.type}>
                            {e.label} (+{e.score} pts)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button size="sm" onClick={handleLogEvent} disabled={!selectedEvent || logEvent.isPending}>
                    {logEvent.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3 mr-1" />}
                    Log
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Notes */}
            {lead.notes && (
              <Card>
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm">{lead.notes}</p>
                </CardContent>
              </Card>
            )}

            {/* Conversion Info */}
            {lead.status === 'converted' && (
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-4 text-sm">
                  <p className="font-medium text-primary">✓ Converted to Sales Lead</p>
                  {lead.converted_at && <p className="text-xs text-muted-foreground mt-1">on {format(new Date(lead.converted_at), 'dd MMM yyyy HH:mm')}</p>}
                </CardContent>
              </Card>
            )}

            {/* Actions */}
            <div className="flex gap-2 justify-between">
              <div className="flex gap-2">
                {canEditLead(lead) && (
                  <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                    <Pencil className="w-4 h-4 mr-1" /> Edit
                  </Button>
                )}
                {canDeleteLead(lead) && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm" className="text-destructive border-destructive/30 hover:bg-destructive/10">
                        <Trash2 className="w-4 h-4 mr-1" /> Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Move to trash?</AlertDialogTitle>
                        <AlertDialogDescription>
                          "{lead.lead_name}" will be moved to trash. You can restore it later.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                          Move to Trash
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
              <div className="flex gap-2">
                {lead.status === 'sql' && (
                  <Button onClick={() => convertToSalesLead.mutate(lead.id)} disabled={convertToSalesLead.isPending}>
                    {convertToSalesLead.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
                    <ArrowRight className="w-4 h-4 mr-1" /> Convert to Sales Lead
                  </Button>
                )}
                {lead.status !== 'converted' && lead.status !== 'sql' && (
                  <Button
                    variant="outline"
                    onClick={() => updateLead.mutate({ id: lead.id, status: 'mql' })}
                    disabled={lead.status === 'mql'}
                  >
                    Mark as MQL
                  </Button>
                )}
              </div>
            </div>

            <p className="text-xs text-muted-foreground text-center">
              Created {format(new Date(lead.created_at), 'dd MMM yyyy')} · Updated {format(new Date(lead.updated_at), 'dd MMM yyyy')}
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {editOpen && (
        <MarketingLeadEditDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          lead={lead}
          campaigns={campaigns}
        />
      )}
    </>
  );
};

export default MarketingLeadDetailDialog;
