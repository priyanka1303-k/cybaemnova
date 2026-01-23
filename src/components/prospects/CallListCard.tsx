import React from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Users, 
  Phone, 
  UserCheck, 
  MoreVertical,
  UserPlus,
  Eye
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { type CallList, CALL_LIST_PRIORITY_LABELS } from '@/hooks/useProspects';

interface CallListCardProps {
  list: CallList;
  onSelect: () => void;
  onAddProspect: () => void;
  isAdmin: boolean;
}

const priorityColors: Record<string, string> = {
  low: 'bg-slate-100 text-slate-700',
  medium: 'bg-blue-100 text-blue-700',
  high: 'bg-orange-100 text-orange-700',
  urgent: 'bg-red-100 text-red-700',
};

export const CallListCard: React.FC<CallListCardProps> = ({
  list,
  onSelect,
  onAddProspect,
  isAdmin,
}) => {
  const callProgress = list.total_prospects > 0 
    ? Math.round((list.called_count / list.total_prospects) * 100) 
    : 0;
  
  const conversionRate = list.called_count > 0 
    ? Math.round((list.converted_count / list.called_count) * 100) 
    : 0;

  return (
    <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={onSelect}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg">{list.list_name}</CardTitle>
            {list.description && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                {list.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Badge className={priorityColors[list.priority]}>
              {CALL_LIST_PRIORITY_LABELS[list.priority]}
            </Badge>
            {isAdmin && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onAddProspect(); }}>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add Prospect
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onSelect(); }}>
                    <Eye className="w-4 h-4 mr-2" />
                    View Prospects
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-2 rounded-lg bg-muted/50">
            <Users className="w-4 h-4 mx-auto text-muted-foreground mb-1" />
            <p className="text-lg font-semibold">{list.total_prospects}</p>
            <p className="text-xs text-muted-foreground">Prospects</p>
          </div>
          <div className="p-2 rounded-lg bg-muted/50">
            <Phone className="w-4 h-4 mx-auto text-muted-foreground mb-1" />
            <p className="text-lg font-semibold">{list.called_count}</p>
            <p className="text-xs text-muted-foreground">Called</p>
          </div>
          <div className="p-2 rounded-lg bg-muted/50">
            <UserCheck className="w-4 h-4 mx-auto text-muted-foreground mb-1" />
            <p className="text-lg font-semibold">{list.converted_count}</p>
            <p className="text-xs text-muted-foreground">Converted</p>
          </div>
        </div>

        {/* Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Call Progress</span>
            <span className="font-medium">{callProgress}%</span>
          </div>
          <Progress value={callProgress} className="h-2" />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
          <span>
            {list.assigned_user?.full_name || 'Unassigned'}
          </span>
          <span>
            {format(new Date(list.created_at), 'MMM d, yyyy')}
          </span>
        </div>
      </CardContent>
    </Card>
  );
};
