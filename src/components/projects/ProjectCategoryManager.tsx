import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useProjectCategories, ProjectCategory } from '@/hooks/useProjectCategories';
import { Plus, Pencil, Trash2, GripVertical } from 'lucide-react';

const ProjectCategoryManager: React.FC = () => {
  const { categories, isLoading, createCategory, updateCategory, deleteCategory } = useProjectCategories();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ProjectCategory | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });

  const handleCreate = () => {
    const maxOrder = categories.reduce((m, c) => Math.max(m, c.display_order), 0);
    createCategory.mutate({ name: form.name, description: form.description, display_order: maxOrder + 1 }, {
      onSuccess: () => { setIsCreateOpen(false); setForm({ name: '', description: '' }); },
    });
  };

  const handleUpdate = () => {
    if (!editingCategory) return;
    updateCategory.mutate({ id: editingCategory.id, name: form.name, description: form.description }, {
      onSuccess: () => { setEditingCategory(null); setForm({ name: '', description: '' }); },
    });
  };

  const openEdit = (cat: ProjectCategory) => {
    setEditingCategory(cat);
    setForm({ name: cat.name, description: cat.description || '' });
  };

  const toggleActive = (cat: ProjectCategory) => {
    updateCategory.mutate({ id: cat.id, is_active: !cat.is_active });
  };

  if (isLoading) return <div className="text-center py-8 text-muted-foreground">Loading categories...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Project Categories</h2>
          <p className="text-sm text-muted-foreground">Manage categories used to classify projects</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Category</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Category</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Name *</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Category name" /></div>
              <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional description" /></div>
              <Button onClick={handleCreate} disabled={!form.name || createCategory.isPending} className="w-full">Create</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y">
            {categories.map(cat => (
              <div key={cat.id} className="flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-3">
                  <GripVertical className="h-4 w-4 text-muted-foreground/50" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{cat.name}</span>
                      <Badge variant={cat.is_active ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0">
                        {cat.is_active ? 'Active' : 'Disabled'}
                      </Badge>
                    </div>
                    {cat.description && <p className="text-xs text-muted-foreground">{cat.description}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={cat.is_active} onCheckedChange={() => toggleActive(cat)} />
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(cat)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete "{cat.name}"?</AlertDialogTitle>
                        <AlertDialogDescription>This will remove the category. Projects using it will become uncategorized.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => deleteCategory.mutate(cat.id)}>Delete</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            ))}
            {categories.length === 0 && (
              <div className="text-center py-8 text-muted-foreground text-sm">No categories yet.</div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={!!editingCategory} onOpenChange={open => { if (!open) setEditingCategory(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Category</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Name *</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
            <Button onClick={handleUpdate} disabled={!form.name || updateCategory.isPending} className="w-full">Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProjectCategoryManager;
