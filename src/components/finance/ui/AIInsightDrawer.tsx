import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import AIInsightCard from './AIInsightCard';

export default function AIInsightDrawer() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          size="lg"
          className="fixed bottom-6 right-6 z-40 h-12 px-4 rounded-full shadow-[var(--shadow-finance-float)] gap-2"
          style={{ background: 'var(--gradient-finance-ai)' }}
        >
          <Sparkles className="h-4 w-4" />
          <span className="font-semibold">AI Insights</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="px-5 py-4 border-b">
          <SheetTitle className="flex items-center gap-2">
            <span
              className="h-7 w-7 rounded-md flex items-center justify-center"
              style={{ background: 'var(--gradient-finance-ai)' }}
            >
              <Sparkles className="h-4 w-4 text-white" />
            </span>
            Finance AI Assistant
          </SheetTitle>
          <SheetDescription className="text-xs">
            Smart suggestions, risk alerts, and follow-ups powered by your finance data.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <AIInsightCard
            title="3 invoices likely to go overdue this week"
            description="Acme Corp, Initech, and Hooli have crossed 75% of their payment cycle. Suggest sending a polite reminder now."
            actionLabel="Send reminders"
            tone="warning"
          />
          <AIInsightCard
            title="Revenue trending +12.4% MoM"
            description="Your collected revenue this month is on track to exceed last month's total by ~₹2.4L based on current pace."
            actionLabel="See breakdown"
            tone="success"
          />
          <AIInsightCard
            title="2 subscriptions auto-renew tomorrow"
            description="Total expected ARR contribution: ₹1,18,000. Verify GST settings before invoices are generated."
            actionLabel="Review subscriptions"
            tone="ai"
          />
          <AIInsightCard
            title="Cash-flow gap predicted in 12 days"
            description="Outflows (vendor payouts + payroll) exceed expected inflows. Consider accelerating collections on top 5 overdue invoices."
            actionLabel="Open collections"
            tone="destructive"
          />
        </div>
        <div className="border-t p-3 text-[11px] text-muted-foreground text-center">
          Insights refresh every 15 minutes · Powered by Lovable AI
        </div>
      </SheetContent>
    </Sheet>
  );
}
