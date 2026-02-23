import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Send, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useLeads } from '@/hooks/useLeads';
import { cn } from '@/lib/utils';

const LeadsSubmittedWidget: React.FC = () => {
  const { leads } = useLeads();

  const submitted = leads.length;
  const converted = leads.filter(l => l.call_status === 'won').length;
  const pending = leads.filter(l => !['won', 'lost', 'closed'].includes(l.call_status)).length;
  const lost = leads.filter(l => ['lost', 'closed'].includes(l.call_status)).length;

  const stats = [
    { label: 'Submitted', count: submitted, icon: Send, color: 'text-primary' },
    { label: 'Converted', count: converted, icon: CheckCircle2, color: 'text-success' },
    { label: 'Pending', count: pending, icon: Clock, color: 'text-warning' },
    { label: 'Lost', count: lost, icon: XCircle, color: 'text-destructive' },
  ];

  return (
    <Card className="h-full border-border/60">
      <CardHeader className="py-2 px-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
          <Send className="h-3.5 w-3.5" />
          My Leads Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {submitted === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <Send className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-xs text-muted-foreground">No leads submitted</p>
            <p className="text-[10px] text-muted-foreground/70">Submit your first lead to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {stats.map(s => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="flex items-center gap-2 p-2 rounded-md bg-muted/30">
                  <Icon className={cn('h-3.5 w-3.5', s.color)} />
                  <div>
                    <p className="text-sm font-bold leading-none">{s.count}</p>
                    <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default LeadsSubmittedWidget;
