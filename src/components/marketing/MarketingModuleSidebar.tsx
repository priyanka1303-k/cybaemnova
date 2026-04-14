import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  BarChart3, Megaphone, Sparkles, Calendar, Send, FileText,
  Users, Zap, Workflow, Globe, PieChart, TrendingUp, CheckSquare,
  Clock, Share2, ChevronRight, LayoutDashboard, FolderKanban
} from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ScrollArea } from '@/components/ui/scroll-area';

interface NavSection {
  label: string;
  icon: React.ElementType;
  items: { path: string; label: string; icon: React.ElementType }[];
}

const sections: NavSection[] = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    items: [
      { path: '/marketing', label: 'Overview', icon: BarChart3 },
      { path: '/marketing/dm-dashboard', label: 'Digital Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Campaigns',
    icon: FolderKanban,
    items: [
      { path: '/marketing/campaigns', label: 'All Campaigns', icon: FolderKanban },
    ],
  },
  {
    label: 'Content',
    icon: Sparkles,
    items: [
      { path: '/marketing/content-creator', label: 'AI Content', icon: Sparkles },
      { path: '/marketing/content-calendar', label: 'Calendar', icon: Calendar },
      { path: '/marketing/post-publisher', label: 'Post & Publish', icon: Send },
    ],
  },
  {
    label: 'Leads',
    icon: Users,
    items: [
      { path: '/marketing/leads', label: 'Marketing Leads', icon: Users },
      { path: '/marketing/lead-forms', label: 'Lead Forms', icon: FileText },
      { path: '/marketing/lead-scoring', label: 'Lead Scoring', icon: Zap },
      { path: '/marketing/lead-nurturing', label: 'Lead Nurturing', icon: Workflow },
    ],
  },
  {
    label: 'Analytics',
    icon: PieChart,
    items: [
      { path: '/marketing/analytics', label: 'Analytics', icon: PieChart },
      { path: '/marketing/reports', label: 'Reports', icon: BarChart3 },
      { path: '/marketing/trends', label: 'Trends & SEO', icon: TrendingUp },
    ],
  },
  {
    label: 'Operations',
    icon: CheckSquare,
    items: [
      { path: '/marketing/tasks', label: 'Tasks', icon: CheckSquare },
      { path: '/marketing/time-tracking', label: 'Time Tracking', icon: Clock },
      { path: '/marketing/lead-sources', label: 'Lead Sources', icon: Globe },
    ],
  },
  {
    label: 'Settings',
    icon: Share2,
    items: [
      { path: '/marketing/social-accounts', label: 'Social Accounts', icon: Share2 },
    ],
  },
];

interface MarketingModuleSidebarProps {
  className?: string;
}

const MarketingModuleSidebar: React.FC<MarketingModuleSidebarProps> = ({ className }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path;

  // Open groups that contain active item
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    sections.forEach(s => {
      if (s.items.some(i => isActive(i.path))) initial.add(s.label);
    });
    if (initial.size === 0) initial.add('Dashboard');
    return initial;
  });

  const toggleGroup = (label: string) => {
    setOpenGroups(prev => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  return (
    <div className={cn("w-56 flex-shrink-0 border-r border-border bg-card/50", className ?? "hidden lg:block")}>
      <ScrollArea className="h-full">
        <div className="py-4 px-3 space-y-1">
          <div className="px-3 mb-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-primary" />
              <span className="font-semibold text-sm text-foreground">Marketing</span>
            </div>
          </div>

          {sections.map(section => {
            const isOpen = openGroups.has(section.label);
            const hasActiveChild = section.items.some(i => isActive(i.path));

            // Single-item sections render as direct links
            if (section.items.length === 1) {
              const item = section.items[0];
              return (
                <button
                  key={section.label}
                  onClick={() => navigate(item.path)}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all duration-150',
                    isActive(item.path)
                      ? 'bg-primary/10 text-primary font-medium'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                >
                  <section.icon className="w-4 h-4 flex-shrink-0" />
                  <span>{section.label}</span>
                </button>
              );
            }

            return (
              <Collapsible key={section.label} open={isOpen} onOpenChange={() => toggleGroup(section.label)}>
                <CollapsibleTrigger
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all duration-150',
                    hasActiveChild
                      ? 'text-primary font-medium'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <section.icon className="w-4 h-4 flex-shrink-0" />
                    <span>{section.label}</span>
                  </div>
                  <ChevronRight className={cn('w-3.5 h-3.5 transition-transform duration-200', isOpen && 'rotate-90')} />
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-0.5 space-y-0.5">
                  {section.items.map(item => (
                    <button
                      key={item.path}
                      onClick={() => navigate(item.path)}
                      className={cn(
                        'w-full flex items-center gap-2.5 pl-10 pr-3 py-1.5 rounded-lg text-sm transition-all duration-150',
                        isActive(item.path)
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                      )}
                    >
                      <item.icon className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  ))}
                </CollapsibleContent>
              </Collapsible>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
};

export default MarketingModuleSidebar;
