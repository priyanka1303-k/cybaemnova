import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HelpCircle, MessageSquare, Activity, ExternalLink, BookOpen, Headphones } from 'lucide-react';
import { Button } from '@/components/ui/button';

const SupportSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Support</h2>
      <p className="text-sm text-muted-foreground">Help, tickets & system status</p>
    </div>

    {/* System Status */}
    <Card className="rounded-xl shadow-sm border-green-200 dark:border-green-900/30">
      <CardContent className="py-4 flex items-center gap-3">
        <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse" />
        <div>
          <span className="text-sm font-medium text-foreground">All systems operational</span>
          <span className="text-xs text-muted-foreground ml-2">Last checked: just now</span>
        </div>
      </CardContent>
    </Card>

    <div className="grid gap-4 md:grid-cols-3">
      <Card className="rounded-xl shadow-sm hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-primary/10">
              <BookOpen className="h-4 w-4 text-primary" />
            </div>
            Documentation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Browse guides, FAQs, and user manuals.</p>
          <Button variant="outline" size="sm" className="gap-2 w-full">
            <ExternalLink className="h-3.5 w-3.5" /> Open Docs
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-xl shadow-sm hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-primary/10">
              <MessageSquare className="h-4 w-4 text-primary" />
            </div>
            Submit Ticket
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Contact our support team for help.</p>
          <Button variant="outline" size="sm" className="gap-2 w-full">
            <ExternalLink className="h-3.5 w-3.5" /> New Ticket
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-xl shadow-sm hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-primary/10">
              <Headphones className="h-4 w-4 text-primary" />
            </div>
            Live Chat
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Chat with a support agent in real time.</p>
          <Button variant="outline" size="sm" className="gap-2 w-full">
            <ExternalLink className="h-3.5 w-3.5" /> Start Chat
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
);

export default SupportSection;
