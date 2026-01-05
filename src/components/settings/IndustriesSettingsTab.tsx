import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useIndustries, Industry } from '@/hooks/useIndustries';
import { useSettingsDependencies, DependencyCheckResult } from '@/hooks/useSettingsDependencies';
import { DependencyWarningDialog } from './DependencyWarningDialog';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export const IndustriesSettingsTab: React.FC = () => {
  const { industries, isLoading, createIndustry, updateIndustry, deleteIndustry } = useIndustries();
  const { checkIndustryDependencies } = useSettingsDependencies();
  const { toast } = useToast();
  
  const [editingIndustry, setEditingIndustry] = useState<Industry | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [checkingDependencies, setCheckingDependencies] = useState<string | null>(null);
  
  // Dependency warning dialog state
  const [warningDialog, setWarningDialog] = useState<{
    open: boolean;
    industry: Industry | null;
    action: 'disable' | 'delete';
    checkResult: DependencyCheckResult | null;
  }>({ open: false, industry: null, action: 'disable', checkResult: null });

  const handleToggleActive = async (industry: Industry, checked: boolean) => {
    // If enabling, just do it
    if (checked) {
      updateIndustry.mutate({ id: industry.id, is_active: checked });
      return;
    }
    
    // If disabling, check dependencies first
    setCheckingDependencies(industry.id);
    const result = await checkIndustryDependencies(industry.id);
    setCheckingDependencies(null);
    
    if (result.hasDependencies) {
      setWarningDialog({
        open: true,
        industry,
        action: 'disable',
        checkResult: result,
      });
    } else {
      updateIndustry.mutate({ id: industry.id, is_active: checked });
    }
  };

  const handleDeleteClick = async (industry: Industry) => {
    setCheckingDependencies(industry.id);
    const result = await checkIndustryDependencies(industry.id);
    setCheckingDependencies(null);
    
    if (result.hasDependencies) {
      setWarningDialog({
        open: true,
        industry,
        action: 'delete',
        checkResult: result,
      });
    } else {
      // Show simple confirmation for deletion without dependencies
      setWarningDialog({
        open: true,
        industry,
        action: 'delete',
        checkResult: { hasDependencies: false, dependencies: [], totalCount: 0, message: '' },
      });
    }
  };

  const handleConfirmAction = () => {
    if (!warningDialog.industry) return;
    
    if (warningDialog.action === 'disable') {
      updateIndustry.mutate({ id: warningDialog.industry.id, is_active: false });
      toast({
        title: 'Category disabled',
        description: `${warningDialog.industry.name} has been disabled despite having dependencies.`,
        variant: 'default',
      });
    } else {
      deleteIndustry.mutate(warningDialog.industry.id);
    }
    
    setWarningDialog({ open: false, industry: null, action: 'disable', checkResult: null });
  };

  if (isLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Client Categories / Industries</CardTitle>
            <CardDescription>Manage client categories used in leads and deals</CardDescription>
          </div>
          <IndustryFormDialog
            open={isAddOpen}
            onOpenChange={setIsAddOpen}
            onSubmit={(data) => {
              createIndustry.mutate(data);
              setIsAddOpen(false);
            }}
            trigger={
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Category
              </Button>
            }
          />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {industries.map((industry) => (
                <TableRow key={industry.id}>
                  <TableCell className="font-medium">{industry.name}</TableCell>
                  <TableCell className="text-muted-foreground max-w-xs truncate">
                    {industry.description || '-'}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {checkingDependencies === industry.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Switch
                          checked={industry.is_active}
                          onCheckedChange={(checked) => handleToggleActive(industry, checked)}
                        />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <IndustryFormDialog
                      industry={industry}
                      open={editingIndustry?.id === industry.id}
                      onOpenChange={(open) => setEditingIndustry(open ? industry : null)}
                      onSubmit={(data) => {
                        updateIndustry.mutate({ id: industry.id, ...data });
                        setEditingIndustry(null);
                      }}
                      trigger={
                        <Button variant="ghost" size="icon">
                          <Pencil className="h-4 w-4" />
                        </Button>
                      }
                    />
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => handleDeleteClick(industry)}
                      disabled={checkingDependencies === industry.id}
                    >
                      {checkingDependencies === industry.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4 text-destructive" />
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {industries.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    No categories configured. Add your first category to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <DependencyWarningDialog
        open={warningDialog.open}
        onOpenChange={(open) => setWarningDialog(prev => ({ ...prev, open }))}
        title={warningDialog.action === 'disable' ? 'Disable Category?' : 'Delete Category?'}
        checkResult={warningDialog.checkResult}
        onConfirm={handleConfirmAction}
        actionType={warningDialog.action}
        entityName={warningDialog.industry?.name || ''}
        allowOverride={warningDialog.action === 'disable'} // Allow override for disable, block for delete
      />
    </>
  );
};

interface IndustryFormDialogProps {
  industry?: Industry;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { name: string; description?: string }) => void;
  trigger: React.ReactNode;
}

const IndustryFormDialog: React.FC<IndustryFormDialogProps> = ({ industry, open, onOpenChange, onSubmit, trigger }) => {
  const [name, setName] = useState(industry?.name || '');
  const [description, setDescription] = useState(industry?.description || '');

  React.useEffect(() => {
    if (industry) {
      setName(industry.name);
      setDescription(industry.description || '');
    } else {
      setName('');
      setDescription('');
    }
  }, [industry, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, description });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{industry ? 'Edit Category' : 'Add Category'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Category Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{industry ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
