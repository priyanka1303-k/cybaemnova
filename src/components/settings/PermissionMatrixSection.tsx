import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAccessControl } from '@/hooks/useAccessControl';
import { Grid3X3, Check, X, Minus } from 'lucide-react';

const MODULES = [
  'leads', 'deals', 'calling_tracker', 'targets', 'incentives', 
  'weekly_reviews', 'board_dashboard', 'settings', 'integrations', 
  'ai_insights', 'delivery', 'team_dashboard', 'user_management', 'audit_logs'
];

export const PermissionMatrixSection: React.FC = () => {
  const { activeRoles, moduleAccess, featurePermissions } = useAccessControl();

  const getRoleModuleStatus = (roleId: string, moduleKey: string) => {
    const access = moduleAccess.find(m => m.role_id === roleId && m.module_key === moduleKey);
    return access?.has_access ?? false;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Grid3X3 className="h-5 w-5" />
          Permission Matrix Overview
        </CardTitle>
        <CardDescription>
          Visual overview of module access across all roles
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="sticky left-0 bg-background min-w-[150px]">Role</TableHead>
                {MODULES.map((module) => (
                  <TableHead key={module} className="text-center min-w-[80px] text-xs">
                    <span className="capitalize">{module.replace(/_/g, ' ')}</span>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeRoles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="sticky left-0 bg-background font-medium">
                    <div className="flex items-center gap-2">
                      {role.role_name}
                      {role.is_system_role && (
                        <Badge variant="secondary" className="text-xs">System</Badge>
                      )}
                    </div>
                  </TableCell>
                  {MODULES.map((module) => {
                    const hasAccess = getRoleModuleStatus(role.id, module);
                    return (
                      <TableCell key={module} className="text-center">
                        {hasAccess ? (
                          <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-green-100">
                            <Check className="h-4 w-4 text-green-600" />
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100">
                            <X className="h-4 w-4 text-gray-400" />
                          </div>
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-6 mt-4 pt-4 border-t">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-green-100">
              <Check className="h-3 w-3 text-green-600" />
            </div>
            <span className="text-sm text-muted-foreground">Has Access</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-100">
              <X className="h-3 w-3 text-gray-400" />
            </div>
            <span className="text-sm text-muted-foreground">No Access</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PermissionMatrixSection;
