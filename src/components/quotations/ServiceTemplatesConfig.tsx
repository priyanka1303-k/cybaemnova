import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  FileText,
  Plus,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Loader2,
} from 'lucide-react';
import { useServiceTemplates, ServiceTemplate } from '@/hooks/useServiceTemplates';
import { useServices } from '@/hooks/useServices';

const ServiceTemplatesConfig: React.FC = () => {
  const { templates, isLoading, createTemplate, updateTemplate, deleteTemplate, canManageTemplates } = useServiceTemplates();
  const { services } = useServices();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ServiceTemplate | null>(null);
  const [formData, setFormData] = useState({
    service_id: '',
    template_name: '',
    default_subject: '',
    scope_wording: '',
    default_terms: '',
    default_validity_days: 30,
    is_locked: false,
  });

  const handleCreate = () => {
    setEditingTemplate(null);
    setFormData({
      service_id: '',
      template_name: '',
      default_subject: '',
      scope_wording: '',
      default_terms: '',
      default_validity_days: 30,
      is_locked: false,
    });
    setDialogOpen(true);
  };

  const handleEdit = (template: ServiceTemplate) => {
    setEditingTemplate(template);
    setFormData({
      service_id: template.service_id || '',
      template_name: template.template_name,
      default_subject: template.default_subject || '',
      scope_wording: template.scope_wording || '',
      default_terms: template.default_terms || '',
      default_validity_days: template.default_validity_days,
      is_locked: template.is_locked,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (editingTemplate) {
      await updateTemplate.mutateAsync({ id: editingTemplate.id, ...formData });
    } else {
      await createTemplate.mutateAsync(formData);
    }
    setDialogOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this template?')) {
      await deleteTemplate.mutateAsync(id);
    }
  };

  if (!canManageTemplates) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Only administrators can manage quotation templates.
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Service-Based Quotation Templates
          </CardTitle>
          <Button onClick={handleCreate}>
            <Plus className="w-4 h-4 mr-2" />
            Add Template
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : templates.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No templates configured</p>
              <p className="text-sm">Create templates for each service type</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Service</TableHead>
                  <TableHead>Template Name</TableHead>
                  <TableHead>Default Subject</TableHead>
                  <TableHead>Validity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((template) => (
                  <TableRow key={template.id}>
                    <TableCell>
                      <Badge variant="outline">
                        {template.service?.service_name || 'No Service'}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{template.template_name}</TableCell>
                    <TableCell className="text-muted-foreground max-w-[200px] truncate">
                      {template.default_subject || '-'}
                    </TableCell>
                    <TableCell>{template.default_validity_days} days</TableCell>
                    <TableCell>
                      {template.is_locked ? (
                        <Badge variant="secondary" className="gap-1">
                          <Lock className="w-3 h-3" /> Locked
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1">
                          <Unlock className="w-3 h-3" /> Editable
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => handleEdit(template)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => handleDelete(template.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate ? 'Edit Template' : 'Create Service Template'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Service</Label>
                <Select
                  value={formData.service_id}
                  onValueChange={(v) => setFormData({ ...formData, service_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select service" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Template Name</Label>
                <Input
                  value={formData.template_name}
                  onChange={(e) => setFormData({ ...formData, template_name: e.target.value })}
                  placeholder="e.g., Website Development Standard"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Default Subject</Label>
              <Input
                value={formData.default_subject}
                onChange={(e) => setFormData({ ...formData, default_subject: e.target.value })}
                placeholder="e.g., Quotation for Website Development Services"
              />
            </div>

            <div className="space-y-2">
              <Label>Scope Wording</Label>
              <Textarea
                value={formData.scope_wording}
                onChange={(e) => setFormData({ ...formData, scope_wording: e.target.value })}
                placeholder="Default scope description for this service..."
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label>Default Terms & Conditions</Label>
              <Textarea
                value={formData.default_terms}
                onChange={(e) => setFormData({ ...formData, default_terms: e.target.value })}
                placeholder="Default T&C for this service type..."
                rows={4}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Default Validity (days)</Label>
                <Input
                  type="number"
                  value={formData.default_validity_days}
                  onChange={(e) => setFormData({ ...formData, default_validity_days: parseInt(e.target.value) || 30 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Lock Template</Label>
                <div className="flex items-center gap-2 pt-2">
                  <Switch
                    checked={formData.is_locked}
                    onCheckedChange={(c) => setFormData({ ...formData, is_locked: c })}
                  />
                  <span className="text-sm text-muted-foreground">
                    {formData.is_locked ? 'Sales cannot edit' : 'Sales can edit'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!formData.template_name || createTemplate.isPending || updateTemplate.isPending}
            >
              {(createTemplate.isPending || updateTemplate.isPending) && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              {editingTemplate ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ServiceTemplatesConfig;
