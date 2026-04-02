import React, { useState, useMemo } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useDealPipeline } from '@/hooks/useDealPipeline';
import { formatCurrency } from '@/lib/formatters';
import { Loader2, Search, IndianRupee, User, Calendar } from 'lucide-react';
import { format } from 'date-fns';

const STAGE_COLORS: Record<string, string> = {
  'New': 'border-t-blue-500',
  'Contacted': 'border-t-cyan-500',
  'Qualified': 'border-t-violet-500',
  'Proposal Sent': 'border-t-amber-500',
  'Negotiation': 'border-t-orange-500',
  'Won': 'border-t-green-500',
  'Lost': 'border-t-red-500',
};

const getInitials = (name: string) =>
  name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

interface Props {
  onDealClick?: (dealId: string) => void;
}

const DealPipelineKanban: React.FC<Props> = ({ onDealClick }) => {
  const { stages, deals, isLoading, moveDeal } = useDealPipeline();
  const [searchQuery, setSearchQuery] = useState('');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');

  // Get unique owners for filter
  const owners = useMemo(() => {
    const map = new Map<string, string>();
    deals.forEach(d => {
      if (d.sales_executive_id && d.owner?.full_name) {
        map.set(d.sales_executive_id, d.owner.full_name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [deals]);

  // Filtered deals
  const filteredDeals = useMemo(() => {
    return deals.filter(d => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!d.business_name.toLowerCase().includes(q) && !d.mobile?.includes(q)) return false;
      }
      if (ownerFilter !== 'all' && d.sales_executive_id !== ownerFilter) return false;
      return true;
    });
  }, [deals, searchQuery, ownerFilter]);

  // Map deals to stages — unassigned go to first stage
  const getDealsByStage = (stageId: string) => {
    const firstStageId = stages[0]?.id;
    return filteredDeals.filter(d => {
      if (d.current_stage_id === stageId) return true;
      if (!d.current_stage_id && stageId === firstStageId) return true;
      return false;
    });
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const dealId = result.draggableId;
    const newStageId = result.destination.droppableId;
    const deal = deals.find(d => d.id === dealId);
    if (!deal) return;
    if (deal.current_stage_id === newStageId) return;
    moveDeal.mutate({ dealId, stageId: newStageId });
  };

  // Calculate stage totals
  const getStageTotals = (stageId: string) => {
    const stageDeals = getDealsByStage(stageId);
    const total = stageDeals.reduce((sum, d) => sum + (d.amount || 0), 0);
    return { count: stageDeals.length, total };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search deals..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Select value={ownerFilter} onValueChange={setOwnerFilter}>
          <SelectTrigger className="w-[180px] h-9">
            <SelectValue placeholder="All Owners" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Owners</SelectItem>
            {owners.map(o => (
              <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-4" style={{ minHeight: '60vh' }}>
          {stages.map(stage => {
            const { count, total } = getStageTotals(stage.id);
            const stageDeals = getDealsByStage(stage.id);
            const colorClass = STAGE_COLORS[stage.stage_name] || 'border-t-muted-foreground';

            return (
              <div
                key={stage.id}
                className={cn(
                  'flex flex-col rounded-lg border border-border/50 bg-muted/20 border-t-2 min-w-[250px] w-[250px] shrink-0',
                  colorClass
                )}
              >
                {/* Stage Header */}
                <div className="px-3 py-2.5 border-b border-border/30">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-[11px] font-bold text-foreground uppercase tracking-wider">
                      {stage.stage_name}
                    </h3>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                      {count}
                    </span>
                  </div>
                  {total > 0 && (
                    <p className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                      <IndianRupee className="h-2.5 w-2.5" />
                      {total.toLocaleString('en-IN')}
                    </p>
                  )}
                  {stage.probability_percent != null && (
                    <p className="text-[9px] text-muted-foreground/70">{stage.probability_percent}% probability</p>
                  )}
                </div>

                {/* Droppable Area */}
                <Droppable droppableId={stage.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={cn(
                        'p-1.5 space-y-1.5 flex-1 transition-colors duration-150 overflow-y-auto',
                        snapshot.isDraggingOver && 'bg-primary/[0.04]'
                      )}
                      style={{ maxHeight: 'calc(60vh - 80px)' }}
                    >
                      {stageDeals.map((deal, index) => (
                        <Draggable key={deal.id} draggableId={deal.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={cn(
                                'p-2.5 rounded-md border bg-card cursor-pointer transition-all duration-150',
                                'hover:shadow-md hover:border-primary/30',
                                snapshot.isDragging && 'shadow-lg ring-1 ring-primary/20'
                              )}
                              onClick={() => onDealClick?.(deal.id)}
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-start justify-between gap-1">
                                  <h4 className="text-[12px] font-medium leading-snug line-clamp-2 flex-1">
                                    {deal.business_name}
                                  </h4>
                                  {deal.owner?.full_name && (
                                    <Avatar className="h-5 w-5 shrink-0">
                                      <AvatarFallback className="text-[8px] bg-primary/10 text-primary font-semibold">
                                        {getInitials(deal.owner.full_name)}
                                      </AvatarFallback>
                                    </Avatar>
                                  )}
                                </div>

                                {deal.deal_number && (
                                  <span className="text-[9px] text-muted-foreground">
                                    #{deal.deal_number}
                                  </span>
                                )}

                                <div className="flex items-center justify-between">
                                  <span className="text-[11px] font-semibold text-foreground flex items-center gap-0.5">
                                    <IndianRupee className="h-3 w-3" />
                                    {(deal.amount || 0).toLocaleString('en-IN')}
                                  </span>
                                  <Badge
                                    variant="outline"
                                    className={cn('text-[8px] px-1 py-0', {
                                      'border-green-500 text-green-600': deal.payment_status === 'paid',
                                      'border-amber-500 text-amber-600': deal.payment_status === 'partial',
                                      'border-muted-foreground text-muted-foreground': deal.payment_status === 'pending',
                                    })}
                                  >
                                    {deal.payment_status}
                                  </Badge>
                                </div>

                                <div className="flex items-center gap-2 text-[9px] text-muted-foreground">
                                  {deal.owner?.full_name && (
                                    <span className="flex items-center gap-0.5 truncate">
                                      <User className="h-2.5 w-2.5" />
                                      {deal.owner.full_name}
                                    </span>
                                  )}
                                  <span className="flex items-center gap-0.5">
                                    <Calendar className="h-2.5 w-2.5" />
                                    {format(new Date(deal.created_at), 'dd MMM')}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
};

export default DealPipelineKanban;
