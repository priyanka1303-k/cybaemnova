import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useForm } from 'react-hook-form';
import { useAIProspects } from '@/hooks/useAIProspects';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface AddAIProspectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface FormData {
  company_name: string;
  website: string;
  industry: string;
  country: string;
  city: string;
  primary_contact_name: string;
  primary_contact_title: string;
  primary_contact_email: string;
  primary_contact_phone: string;
}

const AddAIProspectDialog: React.FC<AddAIProspectDialogProps> = ({ open, onOpenChange }) => {
  const { createProspect } = useAIProspects();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    defaultValues: {
      country: 'India',
    },
  });

  const onSubmit = (data: FormData) => {
    createProspect({
      company_name: data.company_name,
      website: data.website || null,
      industry: data.industry || null,
      country: data.country || 'India',
      city: data.city || null,
      primary_contact_name: data.primary_contact_name || null,
      primary_contact_title: data.primary_contact_title || null,
      primary_contact_email: data.primary_contact_email || null,
      primary_contact_phone: data.primary_contact_phone || null,
      data_source: 'manual_import',
      source_details: 'Manually added',
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New Prospect</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label htmlFor="company_name">Company Name *</Label>
              <Input
                id="company_name"
                {...register('company_name', { required: 'Company name is required' })}
                placeholder="Acme Corp"
              />
              {errors.company_name && (
                <p className="text-sm text-destructive mt-1">{errors.company_name.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                {...register('website')}
                placeholder="https://acme.com"
              />
            </div>

            <div>
              <Label htmlFor="industry">Industry</Label>
              <Input
                id="industry"
                {...register('industry')}
                placeholder="Technology"
              />
            </div>

            <div>
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                {...register('country')}
                placeholder="India"
              />
            </div>

            <div>
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                {...register('city')}
                placeholder="Mumbai"
              />
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-medium mb-3">Primary Contact</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="primary_contact_name">Name</Label>
                <Input
                  id="primary_contact_name"
                  {...register('primary_contact_name')}
                  placeholder="John Doe"
                />
              </div>

              <div>
                <Label htmlFor="primary_contact_title">Title</Label>
                <Input
                  id="primary_contact_title"
                  {...register('primary_contact_title')}
                  placeholder="CEO"
                />
              </div>

              <div>
                <Label htmlFor="primary_contact_email">Email</Label>
                <Input
                  id="primary_contact_email"
                  type="email"
                  {...register('primary_contact_email')}
                  placeholder="john@acme.com"
                />
              </div>

              <div>
                <Label htmlFor="primary_contact_phone">Phone</Label>
                <Input
                  id="primary_contact_phone"
                  {...register('primary_contact_phone')}
                  placeholder="+91 9876543210"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Adding...' : 'Add Prospect'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddAIProspectDialog;
