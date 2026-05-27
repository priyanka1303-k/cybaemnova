import React from 'react';
import { Button } from '@/components/ui/button';
import { Briefcase, Headphones, Wrench, FolderKanban, Users, Building2, Shield, LayoutGrid } from 'lucide-react';

export type ModuleType = 'all' | 'crm' | 'itsm' | 'amc' | 'project' | 'hr' | 'vendor' | 'audit' | 'general';

const MODULES: { value: ModuleType; label: string; Icon: any }[] = [
  { value: 'all', label: 'All', Icon: LayoutGrid },
  { value: 'crm', label: 'CRM', Icon: Briefcase },
  { value: 'itsm', label: 'ITSM', Icon: Headphones },
  { value: 'amc', label: 'AMC', Icon: Wrench },
  { value: 'project', label: 'Projects', Icon: FolderKanban },
  { value: 'hr', label: 'HR', Icon: Users },
  { value: 'vendor', label: 'Vendor', Icon: Building2 },
  { value: 'audit', label: 'Audit', Icon: Shield },
];

interface Props {
  value: ModuleType;
  onChange: (v: ModuleType) => void;
}

export const ModuleFilterBar: React.FC<Props> = ({ value, onChange }) => {
  return (
    <div className="flex flex-wrap gap-1.5 p-1 bg-muted/40 rounded-lg border">
      {MODULES.map(({ value: v, label, Icon }) => (
        <Button
          key={v}
          variant={value === v ? 'default' : 'ghost'}
          size="sm"
          className="h-7 text-xs gap-1.5"
          onClick={() => onChange(v)}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </Button>
      ))}
    </div>
  );
};

export default ModuleFilterBar;
