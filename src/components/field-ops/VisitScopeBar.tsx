import React from 'react';
import { Button } from '@/components/ui/button';
import { User, Users, Building2, Globe2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { isManagerRole } from '@/types/crm';

export type VisitScope = 'mine' | 'team' | 'department' | 'org';

interface Props {
  value: VisitScope;
  onChange: (v: VisitScope) => void;
}

/**
 * Visibility scope toggle.
 * - mine: visits owned/assigned/created by current user
 * - team: visits of direct reports (manager+ only) — placeholder until Phase 3 RLS
 * - department: visits in user's department — placeholder
 * - org: tenant-wide (admin/manager only)
 */
export const VisitScopeBar: React.FC<Props> = ({ value, onChange }) => {
  const { role } = useAuth();
  const canBroadScope = isManagerRole(role);

  const options: { v: VisitScope; label: string; Icon: any; disabled?: boolean }[] = [
    { v: 'mine', label: 'My Visits', Icon: User },
    { v: 'team', label: 'Team', Icon: Users, disabled: !canBroadScope },
    { v: 'department', label: 'Department', Icon: Building2, disabled: !canBroadScope },
    { v: 'org', label: 'Organization', Icon: Globe2, disabled: !canBroadScope },
  ];

  return (
    <div className="inline-flex items-center gap-0.5 p-0.5 bg-muted/40 rounded-lg border">
      {options.map(({ v, label, Icon, disabled }) => (
        <Button
          key={v}
          variant={value === v ? 'default' : 'ghost'}
          size="sm"
          disabled={disabled}
          onClick={() => onChange(v)}
          className="h-7 text-xs gap-1.5 px-2.5"
          title={disabled ? 'Requires manager role' : label}
        >
          <Icon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{label}</span>
        </Button>
      ))}
    </div>
  );
};

export default VisitScopeBar;
