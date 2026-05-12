import React from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Star, Briefcase, Building2 } from 'lucide-react';
import { HRCandidate, HRStatus, HR_STATUS_COLORS, HR_STATUS_LABELS } from '@/hooks/useHRModule';
import { cn } from '@/lib/utils';

export interface PipelineStage {
  id: string;
  label: string;
  statuses: HRStatus[];
  color: string;
}

export const PIPELINE_STAGES: PipelineStage[] = [
  { id: 'applied', label: 'Applied', statuses: ['application_received'], color: 'border-t-blue-500' },
  { id: 'screening', label: 'Screening', statuses: ['resume_screening', 'candidate_sourcing'], color: 'border-t-purple-500' },
  { id: 'shortlisted', label: 'Shortlisted', statuses: ['candidate_selected'], color: 'border-t-cyan-500' },
  { id: 'interview', label: 'Interview', statuses: ['interview_scheduled', 'interview_completed', 'technical_round'], color: 'border-t-amber-500' },
  { id: 'client_round', label: 'Client Round', statuses: ['hr_round'], color: 'border-t-violet-500' },
  { id: 'offered', label: 'Offered', statuses: ['offer_sent'], color: 'border-t-indigo-500' },
  { id: 'joined', label: 'Joined', statuses: ['offer_accepted', 'onboarding_in_progress', 'onboarding_completed'], color: 'border-t-green-500' },
  { id: 'rejected', label: 'Rejected', statuses: ['rejected'], color: 'border-t-red-500' },
];

// Map stage id to the first status in that stage (used when dragging)
const stageToStatus: Record<string, HRStatus> = {
  applied: 'application_received',
  screening: 'resume_screening',
  shortlisted: 'candidate_selected',
  interview: 'interview_scheduled',
  client_round: 'hr_round',
  offered: 'offer_sent',
  joined: 'offer_accepted',
  rejected: 'rejected',
};

interface Props {
  candidates: HRCandidate[];
  onStatusChange: (candidateId: string, newStatus: HRStatus) => void;
  onCandidateClick?: (candidate: HRCandidate) => void;
}

const getInitials = (name: string) =>
  name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

const getCandidateStage = (status: HRStatus): string => {
  for (const stage of PIPELINE_STAGES) {
    if (stage.statuses.includes(status)) return stage.id;
  }
  return 'applied';
};

const CandidatePipelineKanban: React.FC<Props> = ({ candidates, onStatusChange, onCandidateClick }) => {
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const newStageId = result.destination.droppableId;
    const candidateId = result.draggableId;
    const candidate = candidates.find(c => c.id === candidateId);
    if (!candidate) return;
    const currentStage = getCandidateStage(candidate.recruitment_status);
    if (currentStage !== newStageId) {
      onStatusChange(candidateId, stageToStatus[newStageId]);
    }
  };

  const getStageCandidates = (stage: PipelineStage) =>
    candidates.filter(c => stage.statuses.includes(c.recruitment_status));

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-8 gap-2 min-h-[55vh]">
        {PIPELINE_STAGES.map(stage => {
          const items = getStageCandidates(stage);
          return (
            <div key={stage.id} className={cn('flex flex-col rounded-lg border border-border/50 bg-muted/20 border-t-2', stage.color)}>
              <div className="px-3 py-2 border-b border-border/30">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-bold text-foreground uppercase tracking-wider">{stage.label}</h3>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{items.length}</span>
                </div>
              </div>
              <Droppable droppableId={stage.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={cn(
                      'p-1.5 space-y-1.5 min-h-[180px] flex-1 transition-colors duration-150',
                      snapshot.isDraggingOver && 'bg-primary/[0.04]'
                    )}
                  >
                    {items.map((candidate, index) => (
                      <Draggable key={candidate.id} draggableId={candidate.id} index={index}>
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
                            onClick={() => onCandidateClick?.(candidate)}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-start justify-between gap-1">
                                <h4 className="text-[12px] font-medium leading-snug line-clamp-2 flex-1">{candidate.full_name}</h4>
                                <Avatar className="h-5 w-5 shrink-0">
                                  <AvatarFallback className="text-[8px] bg-primary/10 text-primary font-semibold">
                                    {getInitials(candidate.full_name)}
                                  </AvatarFallback>
                                </Avatar>
                              </div>

                              {candidate.job_opening?.title && (
                                <span className="text-[10px] text-primary flex items-center gap-1 font-medium truncate">
                                  <Briefcase className="h-2.5 w-2.5 shrink-0" />
                                  <span className="truncate">{candidate.job_opening.title}</span>
                                </span>
                              )}

                              {candidate.present_company && (
                                <span className="text-[10px] text-muted-foreground flex items-center gap-1 truncate">
                                  <Building2 className="h-2.5 w-2.5 shrink-0" />
                                  <span className="truncate">{candidate.present_company}</span>
                                </span>
                              )}

                              <div className="flex items-center justify-between">
                                <Badge className={cn('text-[9px] px-1 py-0', HR_STATUS_COLORS[candidate.recruitment_status])}>
                                  {HR_STATUS_LABELS[candidate.recruitment_status]}
                                </Badge>
                                {candidate.rating && (
                                  <div className="flex items-center gap-0.5">
                                    <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                                    <span className="text-[9px] text-muted-foreground">{candidate.rating}</span>
                                  </div>
                                )}
                              </div>

                              {candidate.source && (
                                <span className="text-[9px] text-muted-foreground capitalize">via {candidate.source.replace('_', ' ')}</span>
                              )}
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
  );
};

export default CandidatePipelineKanban;
