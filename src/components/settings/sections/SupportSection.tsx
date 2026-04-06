import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HelpCircle, MessageSquare, Activity, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

const SupportSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Support</h2>
      <p className="text-sm text-muted-foreground">Help, tickets, and system status</p>
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-sky-500/10">
              <HelpCircle className="h-4 w-4 text-sky-500" />
            </div>
            Help Center
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Browse documentation, FAQs, and user guides.
          </p>
          <Button variant="outline" size="sm" className="gap-2">
            <ExternalLink className="h-3.5 w-3.5" /> Open Help Center
          </Button>
        </CardContent>
      </Card>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-violet-500/10">
              <MessageSquare className="h-4 w-4 text-violet-500" />
            </div>
            Submit a Ticket
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Contact our support team for technical assistance.
          </p>
          <Button variant="outline" size="sm" className="gap-2">
            <ExternalLink className="h-3.5 w-3.5" /> New Ticket
          </Button>
        </CardContent>
      </Card>
    </div>
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-2 rounded-lg bg-green-500/10">
            <Activity className="h-4 w-4 text-green-500" />
          </div>
          System Status
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-sm font-medium text-foreground">All systems operational</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">Last checked: just now</p>
      </CardContent>
    </Card>
  </div>
);

export default SupportSection;
