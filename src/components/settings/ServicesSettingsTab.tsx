import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useServices, Service } from '@/hooks/useServices';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';

export const ServicesSettingsTab: React.FC = () => {
  const { services, isLoading, createService, updateService, deleteService } = useServices();
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  if (isLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Services</CardTitle>
          <CardDescription>Manage your service offerings and their default SLAs</CardDescription>
        </div>
        <ServiceFormDialog
          open={isAddOpen}
          onOpenChange={setIsAddOpen}
          onSubmit={(data) => {
            createService.mutate(data);
            setIsAddOpen(false);
          }}
          trigger={
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Service
            </Button>
          }
        />
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Service Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Default SLA</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {services.map((service) => (
              <TableRow key={service.id}>
                <TableCell className="font-medium">{service.name}</TableCell>
                <TableCell className="text-muted-foreground max-w-xs truncate">
                  {service.description || '-'}
                </TableCell>
                <TableCell>{service.default_sla_hours}h</TableCell>
                <TableCell>
                  <Switch
                    checked={service.is_active}
                    onCheckedChange={(checked) => updateService.mutate({ id: service.id, is_active: checked })}
                  />
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <ServiceFormDialog
                    service={service}
                    open={editingService?.id === service.id}
                    onOpenChange={(open) => setEditingService(open ? service : null)}
                    onSubmit={(data) => {
                      updateService.mutate({ id: service.id, ...data });
                      setEditingService(null);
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
                        <AlertDialogTitle>Delete Service</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete "{service.name}"? This will disable the service. Existing records will not be affected.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => deleteService.mutate(service.id)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </TableCell>
              </TableRow>
            ))}
            {services.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  No services configured. Add your first service to get started.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

interface ServiceFormDialogProps {
  service?: Service;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { name: string; description?: string; default_sla_hours?: number }) => void;
  trigger: React.ReactNode;
}

const ServiceFormDialog: React.FC<ServiceFormDialogProps> = ({ service, open, onOpenChange, onSubmit, trigger }) => {
  const [name, setName] = useState(service?.name || '');
  const [description, setDescription] = useState(service?.description || '');
  const [slaHours, setSlaHours] = useState(service?.default_sla_hours || 24);

  React.useEffect(() => {
    if (service) {
      setName(service.name);
      setDescription(service.description || '');
      setSlaHours(service.default_sla_hours);
    } else {
      setName('');
      setDescription('');
      setSlaHours(24);
    }
  }, [service, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, description, default_sla_hours: slaHours });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{service ? 'Edit Service' : 'Add Service'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Service Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="sla">Default SLA (Hours)</Label>
            <Input
              id="sla"
              type="number"
              min={1}
              value={slaHours}
              onChange={(e) => setSlaHours(parseInt(e.target.value) || 24)}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{service ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
