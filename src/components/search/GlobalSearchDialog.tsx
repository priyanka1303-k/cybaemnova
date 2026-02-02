import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import {
  Briefcase,
  Building2,
  CheckSquare,
  Phone,
  Sparkles,
  User,
  Headphones,
  Loader2,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useGlobalSearchContext } from '@/contexts/GlobalSearchContext';
import { useSearchAnalytics } from '@/hooks/useSearchAnalytics';

interface GlobalSearchResult {
  id: string;
  type: 'lead' | 'closure' | 'client' | 'task' | 'prospect' | 'call' | 'user' | 'support';
  title: string;
  subtitle?: string;
  metadata?: Record<string, string>;
  url: string;
}

const typeIcons: Record<GlobalSearchResult['type'], React.ReactNode> = {
  lead: <Briefcase className="h-4 w-4" />,
  closure: <Briefcase className="h-4 w-4" />,
  client: <Building2 className="h-4 w-4" />,
  task: <CheckSquare className="h-4 w-4" />,
  prospect: <Sparkles className="h-4 w-4" />,
  call: <Phone className="h-4 w-4" />,
  user: <User className="h-4 w-4" />,
  support: <Headphones className="h-4 w-4" />,
};

const typeLabels: Record<GlobalSearchResult['type'], string> = {
  lead: 'Leads',
  closure: 'Deals',
  client: 'Clients',
  task: 'Tasks',
  prospect: 'AI Prospects',
  call: 'Prospects',
  user: 'Team',
  support: 'Support',
};

export const GlobalSearchDialog: React.FC = () => {
  const navigate = useNavigate();
  const { role, user } = useAuth();
  const { isOpen, close } = useGlobalSearchContext();
  const { trackSearch } = useSearchAnalytics();
  const [query, setQuery] = useState('');
  const lastTrackedQuery = useRef('');

  const canViewAllData = role === 'admin';

  // Reset query when dialog closes
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
    }
  }, [isOpen]);

  // Keyboard shortcut
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const { data: results, isLoading } = useQuery({
    queryKey: ['global-search', query],
    queryFn: async () => {
      if (!query || query.length < 2) {
        return {
          leads: [] as GlobalSearchResult[],
          closures: [] as GlobalSearchResult[],
          clients: [] as GlobalSearchResult[],
          tasks: [] as GlobalSearchResult[],
          prospects: [] as GlobalSearchResult[],
          calls: [] as GlobalSearchResult[],
          users: [] as GlobalSearchResult[],
          support: [] as GlobalSearchResult[],
        };
      }

      const searchPattern = `%${query}%`;
      const resultData = {
        leads: [] as GlobalSearchResult[],
        closures: [] as GlobalSearchResult[],
        clients: [] as GlobalSearchResult[],
        tasks: [] as GlobalSearchResult[],
        prospects: [] as GlobalSearchResult[],
        calls: [] as GlobalSearchResult[],
        users: [] as GlobalSearchResult[],
        support: [] as GlobalSearchResult[],
      };

      // Search leads (respects RLS)
      try {
        const { data: leads } = await supabase
          .from('leads')
          .select('id, business_name, contact_person, mobile, city, call_status')
          .or(`business_name.ilike.${searchPattern},contact_person.ilike.${searchPattern},mobile.ilike.${searchPattern}`)
          .limit(5);

        if (leads) {
          resultData.leads = leads.map(l => ({
            id: l.id,
            type: 'lead' as const,
            title: l.business_name,
            subtitle: l.contact_person || l.mobile,
            metadata: { status: l.call_status, city: l.city || '' },
            url: '/leads',
          }));
        }
      } catch (e) {
        console.error('Error searching leads:', e);
      }

      // Search closures (respects RLS)
      try {
        const { data: closures } = await supabase
          .from('closures')
          .select('id, deal_number, business_name, mobile, payment_status')
          .or(`business_name.ilike.${searchPattern},mobile.ilike.${searchPattern}`)
          .limit(5);

        if (closures) {
          resultData.closures = closures.map(c => ({
            id: c.id,
            type: 'closure' as const,
            title: c.business_name,
            subtitle: `Deal #${c.deal_number}`,
            metadata: { status: c.payment_status },
            url: '/closures',
          }));
        }
      } catch (e) {
        console.error('Error searching closures:', e);
      }

      // Search clients (respects RLS)
      try {
        const { data: clients } = await supabase
          .from('clients')
          .select('id, business_name, contact_person, mobile, city')
          .or(`business_name.ilike.${searchPattern},contact_person.ilike.${searchPattern},mobile.ilike.${searchPattern}`)
          .limit(5);

        if (clients) {
          resultData.clients = clients.map(c => ({
            id: c.id,
            type: 'client' as const,
            title: c.business_name,
            subtitle: c.contact_person || c.mobile,
            metadata: { city: c.city || '' },
            url: '/clients',
          }));
        }
      } catch (e) {
        console.error('Error searching clients:', e);
      }

      // Search tasks
      try {
        const { data: tasks } = await supabase
          .from('tasks')
          .select('id, title, status, priority')
          .ilike('title', searchPattern)
          .limit(5);

        if (tasks) {
          resultData.tasks = tasks.map(t => ({
            id: t.id,
            type: 'task' as const,
            title: t.title,
            subtitle: `${t.priority} priority`,
            metadata: { status: t.status },
            url: '/tasks',
          }));
        }
      } catch (e) {
        console.error('Error searching tasks:', e);
      }

      // Search AI prospects
      try {
        const { data: aiProspects } = await supabase
          .from('ai_prospects')
          .select('id, company_name, city, status')
          .ilike('company_name', searchPattern)
          .limit(5);

        if (aiProspects) {
          resultData.prospects = aiProspects.map(p => ({
            id: p.id,
            type: 'prospect' as const,
            title: p.company_name,
            subtitle: p.city || 'Unknown location',
            metadata: { status: p.status || 'new' },
            url: '/ai-prospects',
          }));
        }
      } catch (e) {
        console.error('Error searching prospects:', e);
      }

      // Search prospect list (pre-calling)
      try {
        const { data: prospectList } = await supabase
          .from('prospects')
          .select('id, business_name, contact_person, mobile, status')
          .or(`business_name.ilike.${searchPattern},contact_person.ilike.${searchPattern}`)
          .limit(5);

        if (prospectList) {
          resultData.calls = prospectList.map(c => ({
            id: c.id,
            type: 'call' as const,
            title: c.business_name || 'Unknown Business',
            subtitle: c.contact_person || c.mobile,
            metadata: { outcome: c.status || 'new' },
            url: '/prospects',
          }));
        }
      } catch (e) {
        console.error('Error searching prospects:', e);
      }

      // Search users (admin only)
      if (canViewAllData) {
        try {
          const { data: users } = await supabase
            .from('profiles')
            .select('id, full_name, email')
            .or(`full_name.ilike.${searchPattern},email.ilike.${searchPattern}`)
            .limit(5);

          if (users) {
            resultData.users = users.map(u => ({
              id: u.id,
              type: 'user' as const,
              title: u.full_name || u.email,
              subtitle: u.email,
              url: '/team-directory',
            }));
          }
        } catch (e) {
          console.error('Error searching users:', e);
        }
      }

      // Search support tickets
      try {
        const { data: tickets } = await supabase
          .from('service_work_items')
          .select('id, title, work_item_type, status')
          .ilike('title', searchPattern)
          .limit(5);

        if (tickets) {
          resultData.support = tickets.map(t => ({
            id: t.id,
            type: 'support' as const,
            title: t.title,
            subtitle: t.work_item_type,
            metadata: { status: t.status },
            url: '/support',
          }));
        }
      } catch (e) {
        console.error('Error searching support:', e);
      }

      return resultData;
    },
    enabled: query.length >= 2 && isOpen,
    staleTime: 30000,
  });

  const totalResults = results
    ? Object.values(results).reduce((acc, arr) => acc + arr.length, 0)
    : 0;

  // Track search analytics when results change
  useEffect(() => {
    if (query.length >= 2 && !isLoading && results && query !== lastTrackedQuery.current) {
      lastTrackedQuery.current = query;
      trackSearch({
        query,
        module: 'global',
        resultCount: totalResults,
        searchType: 'global',
      });
    }
  }, [query, totalResults, isLoading, results]);

  const handleSelect = (result: GlobalSearchResult) => {
    close();
    navigate(result.url);
  };

  const renderGroup = (
    type: GlobalSearchResult['type'],
    items: GlobalSearchResult[]
  ) => {
    if (items.length === 0) return null;

    return (
      <CommandGroup heading={typeLabels[type]} key={type}>
        {items.map((item) => (
          <CommandItem
            key={`${item.type}-${item.id}`}
            onSelect={() => handleSelect(item)}
            className="flex items-center gap-3 cursor-pointer"
          >
            <span className="text-muted-foreground">{typeIcons[item.type]}</span>
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{item.title}</div>
              {item.subtitle && (
                <div className="text-sm text-muted-foreground truncate">
                  {item.subtitle}
                </div>
              )}
            </div>
            {item.metadata?.status && (
              <Badge variant="outline" className="text-xs capitalize">
                {item.metadata.status.replace('_', ' ')}
              </Badge>
            )}
          </CommandItem>
        ))}
      </CommandGroup>
    );
  };

  return (
    <CommandDialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <CommandInput
        placeholder="Search leads, deals, clients, tasks..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {isLoading && (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {!isLoading && query.length >= 2 && totalResults === 0 && (
          <CommandEmpty>No results found for "{query}"</CommandEmpty>
        )}

        {!isLoading && query.length < 2 && (
          <div className="py-6 text-center text-sm text-muted-foreground">
            Type at least 2 characters to search...
          </div>
        )}

        {!isLoading && results && totalResults > 0 && (
          <>
            {renderGroup('lead', results.leads)}
            {results.leads.length > 0 && results.closures.length > 0 && <CommandSeparator />}
            {renderGroup('closure', results.closures)}
            {(results.leads.length > 0 || results.closures.length > 0) && results.clients.length > 0 && <CommandSeparator />}
            {renderGroup('client', results.clients)}
            {renderGroup('task', results.tasks)}
            {renderGroup('prospect', results.prospects)}
            {renderGroup('call', results.calls)}
            {renderGroup('user', results.users)}
            {renderGroup('support', results.support)}
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
};
