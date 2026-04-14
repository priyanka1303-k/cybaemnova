import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Plus, Send, Megaphone } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

const PAGE_TITLES: Record<string, string> = {
  '/marketing': 'Marketing Dashboard',
  '/marketing/campaigns': 'Campaigns',
  '/marketing/leads': 'Marketing Leads',
  '/marketing/lead-scoring': 'Lead Scoring',
  '/marketing/lead-nurturing': 'Lead Nurturing',
  '/marketing/lead-sources': 'Lead Sources',
  '/marketing/tasks': 'Tasks',
  '/marketing/time-tracking': 'Time Tracking',
  '/marketing/analytics': 'Analytics',
  '/marketing/reports': 'Reports',
  '/marketing/content-creator': 'AI Content Creator',
  '/marketing/content-calendar': 'Content Calendar',
  '/marketing/trends': 'Trends & SEO',
  '/marketing/post-publisher': 'Post & Publish',
  '/marketing/social-accounts': 'Social Accounts',
  '/marketing/lead-forms': 'Lead Forms',
  '/marketing/dm-dashboard': 'Digital Marketing Dashboard',
};

const PRIMARY_ACTIONS: Record<string, { label: string; icon: React.ElementType; path?: string }> = {
  '/marketing': { label: 'Create Campaign', icon: Plus, path: '/marketing/campaigns' },
  '/marketing/campaigns': { label: 'New Campaign', icon: Plus },
  '/marketing/leads': { label: 'Add Lead', icon: Plus },
  '/marketing/content-creator': { label: 'Create Content', icon: Plus },
  '/marketing/post-publisher': { label: 'New Post', icon: Send },
};

interface Props {
  onMobileMenuToggle?: () => void;
}

const MarketingModuleHeader: React.FC<Props> = ({ onMobileMenuToggle }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const title = PAGE_TITLES[location.pathname] || 'Marketing';
  const action = PRIMARY_ACTIONS[location.pathname];

  return (
    <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card/30">
      <div className="flex items-center gap-3">
        {/* Mobile menu toggle */}
        <button
          onClick={onMobileMenuToggle}
          className="lg:hidden p-1.5 rounded-lg text-muted-foreground hover:bg-muted/50"
        >
          <Megaphone className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-semibold text-foreground leading-tight">{title}</h1>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {action && (
          <Button
            size="sm"
            onClick={() => action.path ? navigate(action.path) : undefined}
            className="gap-1.5"
          >
            <action.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{action.label}</span>
          </Button>
        )}
      </div>
    </div>
  );
};

export default MarketingModuleHeader;
