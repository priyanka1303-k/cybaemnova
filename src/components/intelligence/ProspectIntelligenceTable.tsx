import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from '@/components/ui/sheet';
import {
  Globe, MapPin, Users, MoreVertical, Eye, Star, Trash2, Mail,
  Phone, EyeOff, ExternalLink, Building2, RefreshCw,
} from 'lucide-react';
import { format } from 'date-fns';
import {
  useIntelligenceProspects, IntelligenceProspect, IntelligenceFilters,
  useProspectSignals,
} from '@/hooks/useIntelligenceProspects';
import { IntentBadge, AccountHeatMeter, SignalChips } from './IntentComponents';
import { ProspectTierBadge } from './ProspectTierBadge';
import { EnrichmentStatusBadge } from './EnrichmentStatusPanel';
import { useAuth } from '@/contexts/AuthContext';

// ─── Detail Sheet ────────────────────────────────────────────────────────────

interface ProspectDetailSheetProps {
  prospect: IntelligenceProspect | null;
  onClose: () => void;
}

const ProspectDetailSheet: React.FC<ProspectDetailSheetProps> = ({ prospect, onClose }) => {
  const { signals } = useProspectSignals(prospect?.id || '');
  if (!prospect) return null;

  return (
    <Sheet open={!!prospect} onOpenChange={onClose}>
      <SheetContent className="w-[480px] sm:w-[540px] overflow-y-auto">
        <SheetHeader className="pb-4">
          <SheetTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            {prospect.company_name}
          </SheetTitle>
          <SheetDescription>
            <IntentBadge level={prospect.intent_level} score={prospect.intent_score} />
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5">
          <AccountHeatMeter heat={prospect.account_heat} />

          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <span className="text-sm text-muted-foreground">Buying Probability</span>
            <span className="text-lg font-bold text-foreground">{prospect.buying_probability}%</span>
          </div>

          {prospect.ai_summary && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">AI Intelligence Summary</p>
              <p className="text-sm text-foreground leading-relaxed">{prospect.ai_summary}</p>
            </div>
          )}

          {prospect.ai_recommended_service && (
            <div className="p-3 rounded-lg border border-primary/20 bg-primary/5">
              <p className="text-xs font-semibold text-primary mb-1">Recommended Service</p>
              <p className="text-sm">{prospect.ai_recommended_service}</p>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Company Details</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {prospect.industry && <div><span className="text-muted-foreground">Industry: </span>{prospect.industry}</div>}
              {prospect.employee_range && <div><span className="text-muted-foreground">Employees: </span>{prospect.employee_range}</div>}
              {prospect.revenue_range && <div><span className="text-muted-foreground">Revenue: </span>{prospect.revenue_range}</div>}
              {prospect.founding_year && <div><span className="text-muted-foreground">Founded: </span>{prospect.founding_year}</div>}
              {(prospect.city || prospect.country) && (
                <div className="col-span-2 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-muted-foreground" />
                  <span>{[prospect.city, prospect.state, prospect.country].filter(Boolean).join(', ')}</span>
                </div>
              )}
              {prospect.website && (
                <div className="col-span-2 flex items-center gap-1">
                  <Globe className="w-3 h-3 text-muted-foreground" />
                  <a href={prospect.website} target="_blank" rel="noopener noreferrer"
                    className="text-primary hover:underline truncate"
                  >
                    {prospect.domain || prospect.website}
                  </a>
                </div>
              )}
            </div>
          </div>

          {prospect.tech_stack?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tech Stack</p>
              <div className="flex flex-wrap gap-1">
                {prospect.tech_stack.map((t, i) => (
                  <Badge key={i} variant="secondary" className="text-xs">{t}</Badge>
                ))}
              </div>
            </div>
          )}

          {prospect.intent_signals?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Intent Signals</p>
              <div className="space-y-2">
                {prospect.intent_signals.map((signal, i) => (
                  <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-muted/50 text-sm">
                    <span className="font-bold text-primary shrink-0">+{signal.score_impact}</span>
                    <div>
                      <p className="font-medium">{signal.title}</p>
                      {signal.description && <p className="text-muted-foreground text-xs mt-0.5">{signal.description}</p>}
                      {signal.detected_at && (
                        <p className="text-muted-foreground text-xs mt-0.5">
                          {format(new Date(signal.detected_at), 'MMM d, yyyy')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {prospect.primary_contact_name && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Primary Contact</p>
              <div className="p-3 rounded-lg border">
                <p className="font-medium">{prospect.primary_contact_name}</p>
                {prospect.primary_contact_title && (
                  <p className="text-sm text-muted-foreground">{prospect.primary_contact_title}</p>
                )}
                <div className="flex gap-2 mt-2">
                  {prospect.primary_contact_email && (
                    <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                      <a href={`mailto:${prospect.primary_contact_email}`}>
                        <Mail className="w-3 h-3 mr-1" /> Email
                      </a>
                    </Button>
                  )}
                  {prospect.primary_contact_phone && (
                    <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                      <a href={`tel:${prospect.primary_contact_phone}`}>
                        <Phone className="w-3 h-3 mr-1" /> Call
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {prospect.ai_talking_points?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">AI Talking Points</p>
              <ul className="space-y-1">
                {prospect.ai_talking_points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-primary mt-0.5">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

// ─── Delete Confirm Dialog ────────────────────────────────────────────────────

interface DeleteConfirmDialogProps {
  prospect: IntelligenceProspect | null;
  onConfirm: () => void;
  onCancel: () => void;
}

const DeleteConfirmDialog: React.FC<DeleteConfirmDialogProps> = ({ prospect, onConfirm, onCancel }) => (
  <AlertDialog open={!!prospect} onOpenChange={open => !open && onCancel()}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Delete Prospect Permanently?</AlertDialogTitle>
        <AlertDialogDescription>
          This will permanently delete <strong>{prospect?.company_name}</strong> and all associated signals.
          This action <strong>cannot be undone</strong>.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel onClick={onCancel}>Cancel</AlertDialogCancel>
        <AlertDialogAction
          onClick={onConfirm}
          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
        >
          Delete Permanently
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

// ─── Main Table ───────────────────────────────────────────────────────────────

interface ProspectIntelligenceTableProps {
  filters: IntelligenceFilters;
}

const ProspectIntelligenceTable: React.FC<ProspectIntelligenceTableProps> = ({ filters }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { prospects, isLoading, updateOutreach, toggleWatchlist, ignoreProspect, deleteProspect } =
    useIntelligenceProspects(filters);
  const [selectedProspect, setSelectedProspect] = useState<IntelligenceProspect | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IntelligenceProspect | null>(null);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (prospects.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <Building2 className="w-12 h-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Prospects Found</h3>
          <p className="text-muted-foreground text-sm text-center max-w-md">
            Run Auto Discovery to populate the intelligence engine with real, signal-based B2B prospects.
          </p>
        </CardContent>
      </Card>
    );
  }

  const outreachLabel: Record<string, string> = {
    none: 'None', emailed: 'Emailed', called: 'Called',
    linkedin: 'LinkedIn', replied: 'Replied', meeting_set: 'Meeting Set',
  };

  return (
    <>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Industry</TableHead>
                <TableHead>Intent</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Signals</TableHead>
                <TableHead>Enrichment</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Outreach</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {prospects.map(p => (
                <TableRow
                  key={p.id}
                  className="cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setSelectedProspect(p)}
                >
                  <TableCell>
                    <div className="space-y-0.5">
                      <p className="font-medium text-sm">{p.company_name}</p>
                      {p.domain && (
                        <a
                          href={`https://${p.domain}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="text-xs text-primary hover:underline flex items-center gap-0.5"
                        >
                          <Globe className="w-3 h-3" /> {p.domain}
                        </a>
                      )}
                      {p.employee_range && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Users className="w-3 h-3" /> {p.employee_range}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-start gap-1 text-muted-foreground">
                      <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                      <span className="text-xs">{[p.city, p.country].filter(Boolean).join(', ') || '—'}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground">{p.industry || '—'}</span>
                  </TableCell>
                  <TableCell>
                    <IntentBadge level={p.intent_level} score={p.intent_score} />
                  </TableCell>
                  <TableCell>
                    <ProspectTierBadge score={p.intent_score} showLabel={false} />
                  </TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <SignalChips signals={p.intent_signals || []} max={2} />
                  </TableCell>
                  <TableCell>
                    <EnrichmentStatusBadge status={p.enrichment_status} />
                  </TableCell>
                  <TableCell>
                    {p.primary_contact_name ? (
                      <div>
                        <p className="text-xs font-medium">{p.primary_contact_name}</p>
                        <p className="text-xs text-muted-foreground">{p.primary_contact_title}</p>
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Select
                      value={p.outreach_status}
                      onValueChange={v => updateOutreach.mutate({ id: p.id, status: v as any })}
                    >
                      <SelectTrigger className="h-7 text-xs w-[110px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(outreachLabel).map(([val, label]) => (
                          <SelectItem key={val} value={val} className="text-xs">{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setSelectedProspect(p)}>
                          <Eye className="w-4 h-4 mr-2" /> Quick View
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate(`/prospect-intelligence/${p.id}`)}>
                          <ExternalLink className="w-4 h-4 mr-2" /> Full Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toggleWatchlist.mutate({ id: p.id, prospect: p })}>
                          <Star className="w-4 h-4 mr-2" />
                          {(p.watchlisted_by || []).includes(user?.id || '') ? 'Remove from Watchlist' : 'Add to Watchlist'}
                        </DropdownMenuItem>
                        {p.website && (
                          <DropdownMenuItem asChild>
                            <a href={p.website} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="w-4 h-4 mr-2" /> Visit Website
                            </a>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => ignoreProspect.mutate(p.id)}>
                          <EyeOff className="w-4 h-4 mr-2" /> Hide (Soft Remove)
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => setDeleteTarget(p)}
                        >
                          <Trash2 className="w-4 h-4 mr-2" /> Delete Permanently
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ProspectDetailSheet
        prospect={selectedProspect}
        onClose={() => setSelectedProspect(null)}
      />

      <DeleteConfirmDialog
        prospect={deleteTarget}
        onConfirm={() => {
          if (deleteTarget) {
            deleteProspect.mutate(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
};

export default ProspectIntelligenceTable;
