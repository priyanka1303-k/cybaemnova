import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface ServiceDetails {
  service_description: string;
  duration: string;
  cost_per_service: string;
  sla_reference: string;
  service_type: string;
  deliverables: string;
}

interface Props {
  value: ServiceDetails;
  onChange: (v: ServiceDetails) => void;
}

const ServicePOFields: React.FC<Props> = ({ value, onChange }) => {
  const set = (k: keyof ServiceDetails, v: string) => onChange({ ...value, [k]: v });

  return (
    <div className="space-y-3 p-3 rounded-md border bg-muted/10">
      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Service Details</h4>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Label className="text-xs">Service Description *</Label>
          <Textarea value={value.service_description} onChange={e => set('service_description', e.target.value)} rows={3} placeholder="Describe the service being procured..." className="text-xs" />
        </div>
        <div>
          <Label className="text-xs">Service Type</Label>
          <Input value={value.service_type} onChange={e => set('service_type', e.target.value)} placeholder="e.g. IT Support, Consulting" className="text-xs" />
        </div>
        <div>
          <Label className="text-xs">Duration</Label>
          <Input value={value.duration} onChange={e => set('duration', e.target.value)} placeholder="e.g. 3 months, 6 months" className="text-xs" />
        </div>
        <div>
          <Label className="text-xs">Cost per Service</Label>
          <Input value={value.cost_per_service} onChange={e => set('cost_per_service', e.target.value)} placeholder="e.g. ₹5,000/month" className="text-xs" />
        </div>
        <div>
          <Label className="text-xs">SLA Reference</Label>
          <Input value={value.sla_reference} onChange={e => set('sla_reference', e.target.value)} placeholder="SLA document reference" className="text-xs" />
        </div>
        <div className="col-span-2">
          <Label className="text-xs">Deliverables</Label>
          <Textarea value={value.deliverables} onChange={e => set('deliverables', e.target.value)} rows={2} placeholder="List expected deliverables..." className="text-xs" />
        </div>
      </div>
    </div>
  );
};

export default ServicePOFields;

export const defaultServiceDetails: ServiceDetails = {
  service_description: '',
  duration: '',
  cost_per_service: '',
  sla_reference: '',
  service_type: '',
  deliverables: '',
};
