import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useRoleGovernance, RoleTemplate } from '@/hooks/useRoleGovernance';
import { FilePlus2, Plus, Loader2, Shield, Users, Briefcase, Settings, HeartHandshake, DollarSign, Eye } from 'lucide-react';

const TEMPLATE_ICONS: Record<string, React.ElementType> = {
  founder_admin: Shield,
  sales_lead: Users,
  sales_executive: Briefcase,
  delivery_support: Settings,
  marketing: HeartHandshake,
  finance: DollarSign,
  client_readonly: Eye,
  default: FilePlus2,
};

export const RoleTemplatesSection: React.FC = () => {
  const { roleTemplates, createRoleFromTemplate } = useRoleGovernance();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<RoleTemplate | null>(null);
  const [newRoleData, setNewRoleData] = useState({
    roleKey: '',
    roleName: '',
    description: '',
  });

  const handleSelectTemplate = (template: RoleTemplate) => {
    setSelectedTemplate(template);
    setNewRoleData({
      roleKey: `${template.template_key}_custom`,
      roleName: `${template.template_name} (Custom)`,
      description: template.description || '',
    });
    setCreateDialogOpen(true);
  };

  const handleCreateRole = async () => {
    if (!selectedTemplate) return;
    
    await createRoleFromTemplate.mutateAsync({
      template: selectedTemplate,
      roleKey: newRoleData.roleKey.toLowerCase().replace(/\s/g, '_'),
      roleName: newRoleData.roleName,
      description: newRoleData.description,
    });
    
    setCreateDialogOpen(false);
    setSelectedTemplate(null);
    setNewRoleData({ roleKey: '', roleName: '', description: '' });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FilePlus2 className="h-5 w-5" />
          Role Templates
        </CardTitle>
        <CardDescription>
          Create new roles from pre-configured templates with default permissions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {roleTemplates.map((template) => {
            const IconComponent = TEMPLATE_ICONS[template.template_key] || TEMPLATE_ICONS.default;
            return (
              <div
                key={template.id}
                className="border rounded-lg p-4 hover:border-primary/50 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <IconComponent className="h-5 w-5 text-primary" />
                  </div>
                  <Badge variant="outline" className="text-xs capitalize">
                    {template.role_type}
                  </Badge>
                </div>
                <h4 className="font-medium mb-1">{template.template_name}</h4>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                  {template.description}
                </p>
                <div className="flex flex-wrap gap-1 mb-4">
                  {Object.entries(template.default_module_access || {})
                    .filter(([_, hasAccess]) => hasAccess)
                    .slice(0, 3)
                    .map(([moduleKey]) => (
                      <Badge key={moduleKey} variant="secondary" className="text-xs">
                        {moduleKey.replace(/_/g, ' ')}
                      </Badge>
                    ))}
                  {Object.values(template.default_module_access || {}).filter(Boolean).length > 3 && (
                    <Badge variant="secondary" className="text-xs">
                      +{Object.values(template.default_module_access || {}).filter(Boolean).length - 3}
                    </Badge>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => handleSelectTemplate(template)}
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Use Template
                </Button>
              </div>
            );
          })}
        </div>

        {/* Create Role from Template Dialog */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Role from Template</DialogTitle>
            </DialogHeader>
            {selectedTemplate && (
              <div className="space-y-4">
                <div className="p-3 rounded-lg bg-muted/50 border">
                  <p className="text-sm font-medium">Template: {selectedTemplate.template_name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{selectedTemplate.description}</p>
                </div>
                
                <div className="space-y-2">
                  <Label>Role Key *</Label>
                  <Input
                    value={newRoleData.roleKey}
                    onChange={(e) => setNewRoleData({ 
                      ...newRoleData, 
                      roleKey: e.target.value.toLowerCase().replace(/\s/g, '_') 
                    })}
                    placeholder="e.g. senior_sales_lead"
                  />
                  <p className="text-xs text-muted-foreground">Unique identifier (lowercase, no spaces)</p>
                </div>

                <div className="space-y-2">
                  <Label>Role Name *</Label>
                  <Input
                    value={newRoleData.roleName}
                    onChange={(e) => setNewRoleData({ ...newRoleData, roleName: e.target.value })}
                    placeholder="e.g. Senior Sales Lead"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Description</Label>
                  <Input
                    value={newRoleData.description}
                    onChange={(e) => setNewRoleData({ ...newRoleData, description: e.target.value })}
                    placeholder="Role description"
                  />
                </div>

                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                  <p className="text-sm text-blue-800">
                    <strong>Note:</strong> The new role will inherit all default permissions from the template. 
                    You can modify permissions after creation.
                  </p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleCreateRole} 
                disabled={createRoleFromTemplate.isPending || !newRoleData.roleKey || !newRoleData.roleName}
              >
                {createRoleFromTemplate.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Create Role
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default RoleTemplatesSection;
