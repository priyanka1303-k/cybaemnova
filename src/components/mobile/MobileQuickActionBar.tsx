import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  Plus, Phone, FileText, MessageSquare, Sparkles, 
  ChevronUp, X, UserPlus, Calendar, Target
} from 'lucide-react';
import { cn } from '@/lib/utils';
import AddLeadDialog from '@/components/leads/AddLeadDialog';

interface QuickAction {
  id: string;
  icon: React.ElementType;
  label: string;
  color: string;
  action: () => void;
}

export const MobileQuickActionBar: React.FC = () => {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { role } = useAuth();
  const isPartner = role === 'lead_partner';
  const [isExpanded, setIsExpanded] = useState(false);

  const expandedActions: QuickAction[] = [
    {
      id: 'add-prospect',
      icon: UserPlus,
      label: 'Add Prospect',
      color: 'bg-orange-500 text-white',
      action: () => navigate('/ai-prospects'),
    },
    {
      id: 'schedule',
      icon: Calendar,
      label: 'Schedule',
      color: 'bg-teal-500 text-white',
      action: () => navigate('/tasks'),
    },
    {
      id: 'targets',
      icon: Target,
      label: 'My Targets',
      color: 'bg-destructive text-destructive-foreground',
      action: () => navigate('/incentives'),
    },
  ];

  // Only show on mobile
  if (!isMobile) {
    return null;
  }

  return (
    <>
      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border safe-area-pb">
        {/* Expanded Actions Sheet */}
        {isExpanded && (
          <div className="absolute bottom-full left-0 right-0 bg-background border-t border-border p-4 animate-in slide-in-from-bottom duration-200">
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-medium">More Actions</span>
              <Button variant="ghost" size="icon" onClick={() => setIsExpanded(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {expandedActions.map((action) => (
                <Button
                  key={action.id}
                  variant="outline"
                  className="flex-col h-auto py-3"
                  onClick={() => {
                    action.action();
                    setIsExpanded(false);
                  }}
                >
                  <action.icon className="h-5 w-5 mb-1" />
                  <span className="text-xs">{action.label}</span>
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Primary Action Bar */}
        <div className="flex items-center justify-around p-2">
          {/* New Lead - hidden for lead partners */}
          {!isPartner && (
            <AddLeadDialog 
              trigger={
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-12 w-12 rounded-full bg-primary text-primary-foreground"
                      >
                        <Plus className="h-5 w-5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      <p>New Lead</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              }
            />
          )}

          {/* Start Call */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-12 w-12 rounded-full"
                  onClick={() => navigate('/calling')}
                >
                  <Phone className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p>Start Call</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Add Note */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-12 w-12 rounded-full"
                  onClick={() => navigate('/tasks')}
                >
                  <FileText className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p>Add Note</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Open Chat */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-12 w-12 rounded-full"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-chat-panel'))}
                >
                  <MessageSquare className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p>Open Chat</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Ask AI */}
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-12 w-12 rounded-full bg-gradient-to-r from-primary to-purple-500 text-primary-foreground"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-action-planner'))}
                >
                  <Sparkles className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p>Ask AI</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Expand Button */}
          <Button
            variant="ghost"
            size="icon"
            className="h-12 w-12 rounded-full"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            <ChevronUp className={cn(
              "h-5 w-5 transition-transform",
              isExpanded && "rotate-180"
            )} />
          </Button>
        </div>
      </div>

      {/* Safe area spacer */}
      <div className="h-16" />
    </>
  );
};
