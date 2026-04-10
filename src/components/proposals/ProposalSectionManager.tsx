import React from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { GripVertical, Eye, EyeOff, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

export interface ProposalSection {
  id: string;
  title: string;
  key: string;
  visible: boolean;
  removable: boolean;
}

interface ProposalSectionManagerProps {
  sections: ProposalSection[];
  onReorder: (sections: ProposalSection[]) => void;
  onToggleVisibility: (id: string) => void;
  onRemove?: (id: string) => void;
  activeSection?: string;
  onSelectSection?: (id: string) => void;
}

const ProposalSectionManager: React.FC<ProposalSectionManagerProps> = ({
  sections, onReorder, onToggleVisibility, onRemove, activeSection, onSelectSection,
}) => {
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const items = Array.from(sections);
    const [moved] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, moved);
    onReorder(items);
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <Droppable droppableId="proposal-sections">
        {(provided) => (
          <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-1">
            {sections.map((section, index) => (
              <Draggable key={section.id} draggableId={section.id} index={index}>
                {(prov, snap) => (
                  <div
                    ref={prov.innerRef}
                    {...prov.draggableProps}
                    className={cn(
                      'flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors cursor-pointer',
                      snap.isDragging && 'bg-accent shadow-md',
                      activeSection === section.id ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted',
                      !section.visible && 'opacity-50'
                    )}
                    onClick={() => onSelectSection?.(section.id)}
                  >
                    <div {...prov.dragHandleProps} className="cursor-grab active:cursor-grabbing text-muted-foreground">
                      <GripVertical className="h-3.5 w-3.5" />
                    </div>
                    <span className="flex-1 truncate text-xs">{section.title}</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); onToggleVisibility(section.id); }}
                      className="text-muted-foreground hover:text-foreground p-0.5"
                    >
                      {section.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    </button>
                    {section.removable && onRemove && (
                      <button
                        onClick={(e) => { e.stopPropagation(); onRemove(section.id); }}
                        className="text-muted-foreground hover:text-destructive p-0.5"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
};

export default ProposalSectionManager;
