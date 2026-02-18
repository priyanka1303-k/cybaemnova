import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Shield, Search, Filter } from 'lucide-react';
import { useModulePermissions, PermissionFlag } from '@/hooks/useModulePermissions';
import { useAccessControl } from '@/hooks/useAccessControl';
import { useToast } from '@/hooks/use-toast';

const FLAG_COLORS: Record<PermissionFlag, string> = {
  can_view: 'text-green-600',
  can_create: 'text-blue-600',
  can_edit: 'text-yellow-600',
  can_delete: 'text-red-600',
  can_approve: 'text-purple-600',
  can_export: 'text-cyan-600',
  can_bulk_update: 'text-orange-600',
  can_execute_ai: 'text-pink-600',
};

const FLAG_SHORT: Record<PermissionFlag, string> = {
  can_view: 'V',
  can_create: 'C',
  can_edit: 'E',
  can_delete: 'D',
  can_approve: 'A',
  can_export: 'X',
  can_bulk_update: 'B',
  can_execute_ai: 'AI',
};

const MODULE_CATEGORIES: Record<string, string[]> = {
  'Core CRM': ['leads', 'deals', 'clients', 'prospects', 'quotations', 'calling_tracker'],
  'Projects & Tasks': ['projects', 'tasks', 'subtasks', 'time_tracking', 'time_approval', 'sla'],
  'AI Features': ['ai_prospecting', 'ai_command_mode', 'ai_deal_coach', 'ai_revenue_guardian', 'ai_workload_optimizer'],
  'Power Tools': ['smart_filters', 'tags', 'bulk_inline_edit', 'export'],
  'Administration': ['authentication', 'users_roles', 'pricing_billing', 'email_configuration', 'dashboard_widgets'],
  'Platform': ['super_admin', 'tenant_management', 'backup_restore', 'data_delete', 'clear_data', 'system_audit', 'error_logs', 'system_health'],
};

const ModulePermissionMatrix: React.FC = () => {
  const { permissions, loading, togglePermission, uniqueModules, getPermission, PERMISSION_FLAGS, PERMISSION_LABELS } = useModulePermissions();
  const { activeRoles } = useAccessControl();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const filteredModules = uniqueModules.filter(([key, label]) => {
    const matchesSearch = !search || label.toLowerCase().includes(search.toLowerCase()) || key.includes(search.toLowerCase());
    const matchesCategory = !categoryFilter || (MODULE_CATEGORIES[categoryFilter]?.includes(key));
    return matchesSearch && matchesCategory;
  });

  const categories = Object.keys(MODULE_CATEGORIES);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Module Permission Matrix
          </CardTitle>
          <CardDescription>
            Granular permissions across {activeRoles.length} roles × {uniqueModules.length} modules × 8 actions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search modules..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              <Button
                variant={categoryFilter === null ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCategoryFilter(null)}
              >
                All
              </Button>
              {categories.map(cat => (
                <Button
                  key={cat}
                  variant={categoryFilter === cat ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setCategoryFilter(cat === categoryFilter ? null : cat)}
                >
                  {cat}
                </Button>
              ))}
            </div>
          </div>

          {/* Matrix */}
          <div className="overflow-x-auto border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky left-0 bg-background z-20 min-w-[180px]">Module</TableHead>
                  {activeRoles.map(role => (
                    <TableHead key={role.id} colSpan={8} className="text-center border-l min-w-[320px]">
                      <div className="flex items-center justify-center gap-1">
                        <span className="text-xs font-semibold">{role.role_name}</span>
                        {role.is_system_role && (
                          <Badge variant="secondary" className="text-[9px] px-1">S</Badge>
                        )}
                      </div>
                      <div className="flex gap-0.5 justify-center mt-1">
                        {PERMISSION_FLAGS.map(flag => (
                          <span key={flag} className={`text-[9px] font-mono ${FLAG_COLORS[flag]}`} title={PERMISSION_LABELS[flag]}>
                            {FLAG_SHORT[flag]}
                          </span>
                        ))}
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredModules.map(([moduleKey, moduleLabel]) => (
                  <TableRow key={moduleKey}>
                    <TableCell className="sticky left-0 bg-background z-10 font-medium text-sm">
                      {moduleLabel}
                    </TableCell>
                    {activeRoles.map(role => {
                      const perm = getPermission(role.id, moduleKey);
                      if (!perm) {
                        return (
                          <TableCell key={role.id} colSpan={8} className="text-center border-l">
                            <span className="text-xs text-muted-foreground">-</span>
                          </TableCell>
                        );
                      }
                      return (
                        <TableCell key={role.id} colSpan={8} className="border-l p-1">
                          <div className="flex items-center justify-center gap-1">
                            {PERMISSION_FLAGS.map(flag => (
                              <Checkbox
                                key={flag}
                                checked={perm[flag]}
                                onCheckedChange={(checked) => {
                                  togglePermission(perm.id, flag, !!checked);
                                }}
                                className="h-4 w-4"
                                title={`${PERMISSION_LABELS[flag]} - ${moduleLabel}`}
                              />
                            ))}
                          </div>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t text-xs">
            <span className="font-medium">Legend:</span>
            {PERMISSION_FLAGS.map(flag => (
              <span key={flag} className={FLAG_COLORS[flag]}>
                {FLAG_SHORT[flag]} = {PERMISSION_LABELS[flag]}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ModulePermissionMatrix;
