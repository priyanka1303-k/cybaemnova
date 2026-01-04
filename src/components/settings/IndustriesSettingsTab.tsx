import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useIndustries, Industry } from '@/hooks/useIndustries';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';

export const IndustriesSettingsTab: React.FC = () => {
  const { industries, isLoading, createIndustry, updateIndustry, deleteIndustry } = useIndustries();
  const [editingIndustry, setEditingIndustry] = useState<Industry | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  if (isLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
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
                  <Switch
                    checked={industry.is_active}
                    onCheckedChange={(checked) => updateIndustry.mutate({ id: industry.id, is_active: checked })}
                  />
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
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Category</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete "{industry.name}"? This will disable the category. Existing records will not be affected.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => deleteIndustry.mutate(industry.id)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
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
