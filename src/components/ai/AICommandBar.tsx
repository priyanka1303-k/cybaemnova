import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandSeparator } from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Zap, ArrowRight, AlertTriangle, CheckCircle2, Navigation, Search, Terminal, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

interface CommandResult {
  interpretation: {
    type: string;
    intent: string;
    module: string;
    parameters?: Record<string, unknown>;
    requires_confirmation: boolean;
    confirmation_message?: string;
    sql_description?: string;
    navigation_path?: string;
    is_permitted: boolean;
    denial_reason?: string;
  };
  results: any[] | null;
}

const QUICK_COMMANDS = [
  { label: 'Show hot leads', icon: Zap, category: 'Sales' },
  { label: 'Deals closing this month', icon: FileText, category: 'Sales' },
  { label: 'Overdue tasks', icon: AlertTriangle, category: 'Delivery' },
  { label: 'Show high-value prospects', icon: Search, category: 'AI' },
  { label: 'Go to dashboard', icon: Navigation, category: 'Navigation' },
];

export const AICommandBar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CommandResult | null>(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  // Ctrl+J shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'j') {
        e.preventDefault();
        setOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const executeCommand = useCallback(async (command: string) => {
    if (!command.trim() || !user) return;
    setLoading(true);
    setResult(null);

    try {
      const { data: session } = await supabase.auth.getSession();
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-command`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.session?.access_token}`,
          },
          body: JSON.stringify({ command }),
        }
      );

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Command failed');
      }

      const data = await response.json();
      setResult(data);

      // Auto-navigate if navigation type
      if (data.interpretation?.type === 'navigation' && data.interpretation?.navigation_path) {
        navigate(data.interpretation.navigation_path);
        setOpen(false);
        toast.success(`Navigating to ${data.interpretation.intent}`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Command failed');
    } finally {
      setLoading(false);
    }
  }, [user, navigate]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && query.trim()) {
      e.preventDefault();
      executeCommand(query);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setQuery('');
    setResult(null);
  };

  const typeIcon = (type: string) => {
    switch (type) {
      case 'query': return <Search className="h-4 w-4" />;
      case 'action': return <Zap className="h-4 w-4" />;
      case 'navigation': return <Navigation className="h-4 w-4" />;
      case 'report': return <FileText className="h-4 w-4" />;
      default: return <Terminal className="h-4 w-4" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="overflow-hidden p-0 max-w-2xl shadow-2xl border-primary/20">
        <Command className="rounded-lg" shouldFilter={false}>
          <div className="flex items-center border-b px-4 py-2 gap-2">
            <Terminal className="h-4 w-4 text-primary shrink-0" />
            <input
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground"
              placeholder="Type a command... (e.g., 'Show deals above 5 lakh')"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
            />
            {loading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
            <Badge variant="outline" className="text-[10px] shrink-0">
              ⌘J
            </Badge>
          </div>

          <div className="max-h-[400px] overflow-y-auto p-2">
            {/* Show result */}
            {result && (
              <div className="space-y-3">
                {/* Interpretation */}
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  {typeIcon(result.interpretation.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-[10px] capitalize">
                        {result.interpretation.type}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {result.interpretation.module}
                      </Badge>
                      {!result.interpretation.is_permitted && (
                        <Badge variant="destructive" className="text-[10px]">
                          Denied
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm">{result.interpretation.intent}</p>
                    {result.interpretation.denial_reason && (
                      <p className="text-xs text-destructive mt-1">{result.interpretation.denial_reason}</p>
                    )}
                    {result.interpretation.sql_description && (
                      <p className="text-xs text-muted-foreground mt-1">{result.interpretation.sql_description}</p>
                    )}
                  </div>
                </div>

                {/* Confirmation needed */}
                {result.interpretation.requires_confirmation && result.interpretation.is_permitted && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-warning/10 border border-warning/20">
                    <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">Confirmation Required</p>
                      <p className="text-xs text-muted-foreground">{result.interpretation.confirmation_message}</p>
                    </div>
                    <Button size="sm" variant="destructive" className="shrink-0">
                      Confirm
                    </Button>
                  </div>
                )}

                {/* Query results */}
                {result.results && result.results.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground px-1">
                      {result.results.length} results found
                    </p>
                    {result.results.slice(0, 10).map((item: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50 text-sm cursor-pointer transition-colors">
                        <CheckCircle2 className="h-3 w-3 text-muted-foreground shrink-0" />
                        <span className="flex-1 truncate">
                          {item.business_name || item.company_name || item.title || item.contact_person || JSON.stringify(item).slice(0, 80)}
                        </span>
                        {item.amount && (
                          <Badge variant="outline" className="text-[10px]">
                            ₹{Number(item.amount).toLocaleString('en-IN')}
                          </Badge>
                        )}
                        {item.status && (
                          <Badge variant="secondary" className="text-[10px] capitalize">
                            {item.status}
                          </Badge>
                        )}
                        {item.lead_score && (
                          <Badge variant="outline" className="text-[10px]">
                            Score: {item.lead_score}
                          </Badge>
                        )}
                      </div>
                    ))}
                    {result.results.length > 10 && (
                      <p className="text-xs text-muted-foreground text-center py-1">
                        +{result.results.length - 10} more results
                      </p>
                    )}
                  </div>
                )}

                {result.results && result.results.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No results found</p>
                )}
              </div>
            )}

            {/* Quick commands when no result */}
            {!result && !loading && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground px-2 py-1">Quick Commands</p>
                {QUICK_COMMANDS.map((cmd, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted/50 cursor-pointer transition-colors"
                    onClick={() => {
                      setQuery(cmd.label);
                      executeCommand(cmd.label);
                    }}
                  >
                    <cmd.icon className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm flex-1">{cmd.label}</span>
                    <Badge variant="outline" className="text-[10px]">{cmd.category}</Badge>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
};
