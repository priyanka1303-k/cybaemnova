import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, Trash2, FileText, Star } from 'lucide-react';
import { useQuotationTemplates, TCTemplate } from '@/hooks/useQuotationTemplates';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const TCTemplatesConfig: React.FC = () => {
  const { templates, isLoading, createTemplate, updateTemplate, setAsDefault, deleteTemplate, canManageTemplates } = useQuotationTemplates();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editTemplate, setEditTemplate] = useState<TCTemplate | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  
  const [formName, setFormName] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formDefault, setFormDefault] = useState(false);

  const resetForm = () => {
    setFormName('');
    setFormContent('');
    setFormDefault(false);
  };

  const handleCreate = async () => {
    await createTemplate.mutateAsync({
      template_name: formName,
      template_content: formContent,
      is_default: formDefault,
    });
    setIsCreateOpen(false);
    resetForm();
  };

  const handleUpdate = async () => {
    if (!editTemplate) return;
    await updateTemplate.mutateAsync({
      id: editTemplate.id,
      template_name: formName,
      template_content: formContent,
      is_default: formDefault,
    });
    setEditTemplate(null);
    resetForm();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteTemplate.mutateAsync(deleteId);
    setDeleteId(null);
  };

  const openEdit = (template: TCTemplate) => {
    setEditTemplate(template);
    setFormName(template.template_name);
    setFormContent(template.template_content);
    setFormDefault(template.is_default);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Terms & Conditions Templates
          </CardTitle>
          {canManageTemplates && (
            <Button onClick={() => setIsCreateOpen(true)} size="sm">
              <Plus className="w-4 h-4 mr-1" />
              Add Template
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {templates.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No templates configured. Add your first T&C template.
            </p>
          ) : (
            <div className="space-y-3">
              {templates.map((template) => (
                <div
                  key={template.id}
                  className="flex items-start justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{template.template_name}</span>
                      {template.is_default && (
                        <Badge variant="secondary" className="text-xs">
                          <Star className="w-3 h-3 mr-1 fill-current" />
                          Default
                        </Badge>
                      )}
                      <Badge variant="outline" className="text-xs">
                        v{template.version}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {template.template_content.substring(0, 150)}...
                    </p>
                  </div>
                  {canManageTemplates && (
                    <div className="flex items-center gap-2 ml-4">
                      {!template.is_default && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAsDefault.mutateAsync(template.id)}
                          disabled={setAsDefault.isPending}
                        >
                          Set Default
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(template)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteId(template.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isCreateOpen || !!editTemplate} onOpenChange={(open) => {
        if (!open) {
          setIsCreateOpen(false);
          setEditTemplate(null);
          resetForm();
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editTemplate ? 'Edit Template' : 'Create Template'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Template Name</Label>
              <Input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g., Standard Terms, Enterprise Terms"
              />
            </div>
            <div className="space-y-2">
              <Label>Template Content</Label>
              <Textarea
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                placeholder="Enter your terms and conditions..."
                rows={12}
              />
            </div>
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <div>
                <Label>Set as Default</Label>
                <p className="text-sm text-muted-foreground">
                  This template will be pre-filled on new quotations
                </p>
              </div>
              <Switch
                checked={formDefault}
                onCheckedChange={setFormDefault}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsCreateOpen(false);
              setEditTemplate(null);
              resetForm();
            }}>
              Cancel
            </Button>
            <Button
              onClick={editTemplate ? handleUpdate : handleCreate}
              disabled={!formName || !formContent || createTemplate.isPending || updateTemplate.isPending}
            >
              {(createTemplate.isPending || updateTemplate.isPending) && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              {editTemplate ? 'Update Template' : 'Create Template'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Template?</AlertDialogTitle>
            <AlertDialogDescription>
              This template will be removed. Existing quotations using this template will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default TCTemplatesConfig;
