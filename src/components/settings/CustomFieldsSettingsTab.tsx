import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCustomFields, useFieldPermissions, FIELD_TYPE_LABELS, ENTITY_TYPE_LABELS, CustomFieldType, CustomizableEntity } from '@/hooks/useCustomFields';
import { Loader2, Plus, Edit2, Trash2, Shield } from 'lucide-react';
import { TENANT_ROLE_LABELS, AppRole } from '@/types/crm';

const CustomFieldsSettingsTab: React.FC = () => {
  const [selectedEntity, setSelectedEntity] = useState<CustomizableEntity>('lead');
  const { fields, isLoading, createField, updateField, deleteField } = useCustomFields(selectedEntity);
  const { permissions, updatePermission } = useFieldPermissions();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [permissionsFieldId, setPermissionsFieldId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    field_key: '',
    field_label: '',
    field_type: 'text' as CustomFieldType,
    is_required: false,
    default_value: '',
    help_text: '',
    dropdown_options: '',
    display_order: 0,
  });

  const handleCreate = () => {
    createField.mutate({
      entity_type: selectedEntity,
      field_key: formData.field_key.toLowerCase().replace(/\s+/g, '_'),
      field_label: formData.field_label,
      field_type: formData.field_type,
      is_required: formData.is_required,
      is_active: true,
      default_value: formData.default_value || null,
      help_text: formData.help_text || null,
      dropdown_options: formData.field_type === 'dropdown' 
        ? formData.dropdown_options.split(',').map(o => o.trim()).filter(Boolean)
        : null,
      display_order: formData.display_order,
      validation_rules: null,
    });
    setIsAddOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      field_key: '',
      field_label: '',
      field_type: 'text',
      is_required: false,
      default_value: '',
      help_text: '',
      dropdown_options: '',
      display_order: fields.length,
    });
  };

  const handlePermissionChange = (fieldId: string, role: AppRole, updates: Partial<{ can_view: boolean; can_edit: boolean; is_hidden: boolean }>) => {
    const existingPerm = permissions.find(p => p.field_definition_id === fieldId && p.role === role);
    updatePermission.mutate({
      field_definition_id: fieldId,
      role,
      can_view: updates.can_view ?? existingPerm?.can_view ?? true,
      can_edit: updates.can_edit ?? existingPerm?.can_edit ?? false,
      is_hidden: updates.is_hidden ?? existingPerm?.is_hidden ?? false,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Custom Fields</h3>
          <p className="text-sm text-muted-foreground">
            Add and configure custom fields for any entity
          </p>
        </div>
        <Button onClick={() => setIsAddOpen(true)}>
          <Plus className="w-4 h-4 mr-2" /> Add Field
        </Button>
      </div>

      <Tabs value={selectedEntity} onValueChange={(v) => setSelectedEntity(v as CustomizableEntity)}>
        <TabsList className="grid grid-cols-6 w-full">
          {Object.entries(ENTITY_TYPE_LABELS).map(([key, label]) => (
            <TabsTrigger key={key} value={key} className="text-xs">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={selectedEntity} className="mt-4">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : fields.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No custom fields configured for {ENTITY_TYPE_LABELS[selectedEntity]}</p>
                <Button variant="outline" className="mt-4" onClick={() => setIsAddOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" /> Add First Field
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field Label</TableHead>
                    <TableHead>Key</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Required</TableHead>
                    <TableHead>Order</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fields.map((field) => (
                    <TableRow key={field.id}>
                      <TableCell className="font-medium">{field.field_label}</TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono">{field.field_key}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{FIELD_TYPE_LABELS[field.field_type]}</Badge>
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={field.is_required}
                          onCheckedChange={(v) => updateField.mutate({ id: field.id, is_required: v })}
                        />
                      </TableCell>
                      <TableCell className="text-sm">{field.display_order}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPermissionsFieldId(field.id)}
                            title="Permissions"
                          >
                            <Shield className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteField.mutate(field.id)}
                            className="text-destructive"
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Add Field Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Custom Field to {ENTITY_TYPE_LABELS[selectedEntity]}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Field Label</Label>
                <Input
                  value={formData.field_label}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    field_label: e.target.value,
                    field_key: e.target.value.toLowerCase().replace(/\s+/g, '_'),
                  })}
                  placeholder="e.g. Company Size"
                />
              </div>
              <div className="space-y-2">
                <Label>Field Key</Label>
                <Input
                  value={formData.field_key}
                  onChange={(e) => setFormData({ ...formData, field_key: e.target.value })}
                  placeholder="company_size"
                  className="font-mono text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Field Type</Label>
                <Select
                  value={formData.field_type}
                  onValueChange={(v) => setFormData({ ...formData, field_type: v as CustomFieldType })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(FIELD_TYPE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Display Order</Label>
                <Input
                  type="number"
                  value={formData.display_order}
                  onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>

            {formData.field_type === 'dropdown' && (
              <div className="space-y-2">
                <Label>Dropdown Options (comma-separated)</Label>
                <Input
                  value={formData.dropdown_options}
                  onChange={(e) => setFormData({ ...formData, dropdown_options: e.target.value })}
                  placeholder="Option 1, Option 2, Option 3"
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>Default Value</Label>
              <Input
                value={formData.default_value}
                onChange={(e) => setFormData({ ...formData, default_value: e.target.value })}
                placeholder="Optional default value"
              />
            </div>

            <div className="space-y-2">
              <Label>Help Text</Label>
              <Input
                value={formData.help_text}
                onChange={(e) => setFormData({ ...formData, help_text: e.target.value })}
                placeholder="Optional description for users"
              />
            </div>

            <div className="flex items-center gap-2">
              <Switch
                checked={formData.is_required}
                onCheckedChange={(v) => setFormData({ ...formData, is_required: v })}
              />
              <Label>Required field</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!formData.field_label || !formData.field_key}>
              Create Field
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Permissions Dialog */}
      <Dialog open={!!permissionsFieldId} onOpenChange={() => setPermissionsFieldId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Field Permissions</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-center">View</TableHead>
                  <TableHead className="text-center">Edit</TableHead>
                  <TableHead className="text-center">Hidden</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.entries(TENANT_ROLE_LABELS).map(([role, label]) => {
                  const perm = permissions.find(
                    p => p.field_definition_id === permissionsFieldId && p.role === role
                  );
                  return (
                    <TableRow key={role}>
                      <TableCell>{label}</TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={perm?.can_view ?? true}
                          onCheckedChange={(v) => 
                            handlePermissionChange(permissionsFieldId!, role as AppRole, { can_view: v })
                          }
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={perm?.can_edit ?? false}
                          onCheckedChange={(v) => 
                            handlePermissionChange(permissionsFieldId!, role as AppRole, { can_edit: v })
                          }
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch
                          checked={perm?.is_hidden ?? false}
                          onCheckedChange={(v) => 
                            handlePermissionChange(permissionsFieldId!, role as AppRole, { is_hidden: v })
                          }
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomFieldsSettingsTab;
