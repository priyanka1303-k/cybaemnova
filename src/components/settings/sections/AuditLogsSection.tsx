import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollText, Activity, Server } from 'lucide-react';

const AuditLogsSection: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold text-foreground">Audit & Logs</h2>
      <p className="text-sm text-muted-foreground">Activity logs, user actions, and system events</p>
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-primary/10">
              <Activity className="h-4 w-4 text-primary" />
            </div>
            Activity Logs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            View all user actions, data changes, and system events. Activity logs are automatically captured for compliance.
          </p>
        </CardContent>
      </Card>
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-2 rounded-lg bg-primary/10">
              <Server className="h-4 w-4 text-primary" />
            </div>
            System Logs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Monitor system health, background job execution, and integration sync events.
          </p>
        </CardContent>
      </Card>
    </div>
    <Card>
      <CardContent className="py-12 text-center">
        <ScrollText className="h-10 w-10 mx-auto mb-3 text-muted-foreground opacity-40" />
        <p className="text-sm text-muted-foreground">
          Audit logs are available in the Security section and individual module views.
        </p>
      </CardContent>
    </Card>
  </div>
);

export default AuditLogsSection;
