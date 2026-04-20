import React, { useState } from 'react';
import { ChevronDown, ChevronRight, IndianRupee, ListChecks, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FinancialDetailsPanel } from './FinancialDetailsPanel';
import { PaymentSchedulePanel } from './PaymentSchedulePanel';
import { EscalationMatrixPanel } from './EscalationMatrixPanel';

interface Props {
  agreementId: string;
  defaultTotalAmount?: number | null;
  defaultStartDate?: string | null;
  defaultEndDate?: string | null;
}

type SectionKey = 'financial' | 'schedule' | 'escalation';

export const FinancialsSidePanel: React.FC<Props> = ({
  agreementId,
  defaultTotalAmount,
  defaultStartDate,
  defaultEndDate,
}) => {
  const [open, setOpen] = useState<Record<SectionKey, boolean>>({
    financial: true,
    schedule: true,
    escalation: false,
  });

  const toggle = (k: SectionKey) => setOpen(p => ({ ...p, [k]: !p[k] }));

  return (
    <div className="space-y-3">
      <SectionHeader
        icon={IndianRupee}
        label="Financial Details"
        opened={open.financial}
        onClick={() => toggle('financial')}
      />
      {open.financial && (
        <FinancialDetailsPanel
          agreementId={agreementId}
          defaultTotalAmount={defaultTotalAmount}
          defaultStartDate={defaultStartDate}
          defaultEndDate={defaultEndDate}
        />
      )}

      <SectionHeader
        icon={ListChecks}
        label="Payment Schedule"
        opened={open.schedule}
        onClick={() => toggle('schedule')}
      />
      {open.schedule && <PaymentSchedulePanel agreementId={agreementId} />}

      <SectionHeader
        icon={ShieldAlert}
        label="Escalation Matrix"
        opened={open.escalation}
        onClick={() => toggle('escalation')}
      />
      {open.escalation && <EscalationMatrixPanel agreementId={agreementId} />}
    </div>
  );
};

const SectionHeader: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  opened: boolean;
  onClick: () => void;
}> = ({ icon: Icon, label, opened, onClick }) => (
  <button
    onClick={onClick}
    className={cn(
      'w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-semibold uppercase tracking-wide transition-colors',
      opened ? 'bg-primary/5 text-primary' : 'bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground'
    )}
  >
    <span className="flex items-center gap-2">
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
    {opened ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
  </button>
);
