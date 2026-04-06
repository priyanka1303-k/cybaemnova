import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface AMCDetails {
  contract_duration: string;
  start_date: string;
  end_date: string;
  covered_services: string;
  visit_schedule: string;
  support_terms: string;
  escalation_matrix: string;
  penalty_clause: string;
}

interface Props {
  value: AMCDetails;
  onChange: (v: AMCDetails) => void;
}

const AMCPOFields: React.FC<Props> = ({ value, onChange }) => {
  const set = (k: keyof AMCDetails, v: string) => onChange({ ...value, [k]: v });

  return (
    <div className="space-y-3 p-3 rounded-md border bg-muted/10">
      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">AMC Details</h4>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Contract Duration *</Label>
          <Input value={value.contract_duration} onChange={e => set('contract_duration', e.target.value)} placeholder="e.g. 12 months" className="text-xs" />
        </div>
        <div>
          <Label className="text-xs">Start Date</Label>
          <Input type="date" value={value.start_date} onChange={e => set('start_date', e.target.value)} className="text-xs" />
        </div>
        <div>
          <Label className="text-xs">End Date</Label>
          <Input type="date" value={value.end_date} onChange={e => set('end_date', e.target.value)} className="text-xs" />
        </div>
        <div>
          <Label className="text-xs">Visit Schedule</Label>
          <Input value={value.visit_schedule} onChange={e => set('visit_schedule', e.target.value)} placeholder="e.g. Monthly, Quarterly" className="text-xs" />
        </div>
        <div className="col-span-2">
          <Label className="text-xs">Covered Services *</Label>
          <Textarea value={value.covered_services} onChange={e => set('covered_services', e.target.value)} rows={3} placeholder="List all services covered under this AMC..." className="text-xs" />
        </div>
        <div className="col-span-2">
          <Label className="text-xs">Support Terms</Label>
          <Textarea value={value.support_terms} onChange={e => set('support_terms', e.target.value)} rows={2} placeholder="Response times, support hours, etc." className="text-xs" />
        </div>
        <div>
          <Label className="text-xs">Escalation Matrix</Label>
          <Input value={value.escalation_matrix} onChange={e => set('escalation_matrix', e.target.value)} placeholder="Escalation contact details" className="text-xs" />
        </div>
        <div>
          <Label className="text-xs">Penalty Clause</Label>
          <Input value={value.penalty_clause} onChange={e => set('penalty_clause', e.target.value)} placeholder="Penalty terms if any" className="text-xs" />
        </div>
      </div>
    </div>
  );
};

export default AMCPOFields;

export const defaultAMCDetails: AMCDetails = {
  contract_duration: '',
  start_date: '',
  end_date: '',
  covered_services: '',
  visit_schedule: '',
  support_terms: '',
  escalation_matrix: '',
  penalty_clause: '',
};
