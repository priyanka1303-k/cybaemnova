import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Calendar, MapPin } from 'lucide-react';
import { useEntityMeetings } from '@/hooks/useMeetingWorkspace';
import MeetingWorkspaceDialog from './MeetingWorkspaceDialog';
import { format } from 'date-fns';

interface Props {
  entityType: 'prospect' | 'lead' | 'deal' | 'client';
  entityId: string;
  entityName?: string;
}

const EntityMeetingsPanel: React.FC<Props> = ({ entityType, entityId, entityName }) => {
  const { data: meetings = [], isLoading } = useEntityMeetings(entityType, entityId);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<any>(null);

  return (
    <Card>
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Calendar className="w-4 h-4" /> Meetings ({meetings.length})
        </CardTitle>
        <Button size="sm" onClick={() => { setSelected(null); setOpen(true); }}>
          <Plus className="w-3 h-3 mr-1" /> New
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading && <div className="text-xs text-muted-foreground">Loading…</div>}
        {!isLoading && meetings.length === 0 && (
          <div className="text-xs text-muted-foreground text-center py-6">No meetings yet. Create the first one.</div>
        )}
        {meetings.map((m: any) => (
          <button
            key={m.id}
            onClick={() => { setSelected(m); setOpen(true); }}
            className="w-full text-left border rounded-md p-2 hover:bg-accent transition"
          >
            <div className="flex items-center justify-between">
              <div className="font-medium text-sm">{m.title}</div>
              <Badge variant="outline" className="text-xs">{m.status || 'scheduled'}</Badge>
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-3 mt-1">
              <span>{format(new Date(m.start_time), 'MMM d, h:mm a')}</span>
              {m.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{m.location}</span>}
              {m.objective && <Badge variant="secondary" className="text-xs">{m.objective}</Badge>}
            </div>
          </button>
        ))}
      </CardContent>
      <MeetingWorkspaceDialog
        open={open}
        onOpenChange={setOpen}
        meeting={selected}
        entityType={entityType}
        entityId={entityId}
        entityName={entityName}
      />
    </Card>
  );
};

export default EntityMeetingsPanel;
