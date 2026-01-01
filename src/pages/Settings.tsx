import React, { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useServices, Service } from '@/hooks/useServices';
import { useIndustries, Industry } from '@/hooks/useIndustries';
import { Plus, Pencil, Trash2, Settings2, Building2, Loader2 } from 'lucide-react';

const Settings = () => {
  return (
    <MainLayout allowedRoles={['admin']}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage services, client categories, and system configuration</p>
        </div>

        <Tabs defaultValue="services" className="space-y-4">
          <TabsList>
            <TabsTrigger value="services" className="flex items-center gap-2">
              <Settings2 className="h-4 w-4" />
              Services
            </TabsTrigger>
            <TabsTrigger value="industries" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Client Categories
            </TabsTrigger>
          </TabsList>

          <TabsContent value="services">
            <ServicesTab />
          </TabsContent>

          <TabsContent value="industries">
            <IndustriesTab />
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

const ServicesTab = () => {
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
              <TableHead>Default SLA (Hours)</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {services.map((service) => (
              <TableRow key={service.id}>
                <TableCell className="font-medium">{service.name}</TableCell>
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
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteService.mutate(service.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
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

const ServiceFormDialog = ({ service, open, onOpenChange, onSubmit, trigger }: ServiceFormDialogProps) => {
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

const IndustriesTab = () => {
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
          <CardTitle>Client Categories</CardTitle>
          <CardDescription>Manage client categories for leads and deals</CardDescription>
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
              Add Industry
            </Button>
          }
        />
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Industry Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {industries.map((industry) => (
              <TableRow key={industry.id}>
                <TableCell className="font-medium">{industry.name}</TableCell>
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
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteIndustry.mutate(industry.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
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

const IndustryFormDialog = ({ industry, open, onOpenChange, onSubmit, trigger }: IndustryFormDialogProps) => {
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
          <DialogTitle>{industry ? 'Edit Industry' : 'Add Industry'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Industry Name</Label>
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

export default Settings;
