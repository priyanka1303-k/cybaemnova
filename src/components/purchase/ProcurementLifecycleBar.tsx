import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { FileText, Package, CreditCard, ShoppingCart, ArrowRight, ChevronRight } from 'lucide-react';

interface Step {
  label: string;
  icon: React.ReactNode;
  status: 'completed' | 'active' | 'pending';
  count?: number;
}

interface Props {
  purchaseRequestLinked: boolean;
  poStatus: string;
  grnCount: number;
  paymentCount: number;
}

const ProcurementLifecycleBar: React.FC<Props> = ({ purchaseRequestLinked, poStatus, grnCount, paymentCount }) => {
  const getStepStatus = (step: string): 'completed' | 'active' | 'pending' => {
    const statusOrder = ['draft', 'pending_approval', 'approved', 'sent', 'acknowledged', 'in_transit', 'delivered', 'closed'];
    const idx = statusOrder.indexOf(poStatus);

    switch (step) {
      case 'request': return purchaseRequestLinked ? 'completed' : 'pending';
      case 'po': return idx >= 2 ? 'completed' : idx >= 0 ? 'active' : 'pending';
      case 'grn': return grnCount > 0 ? 'completed' : idx >= 4 ? 'active' : 'pending';
      case 'payment': return paymentCount > 0 ? 'completed' : grnCount > 0 ? 'active' : 'pending';
      default: return 'pending';
    }
  };

  const steps: Step[] = [
    { label: 'Request', icon: <ShoppingCart className="w-3.5 h-3.5" />, status: getStepStatus('request') },
    { label: 'Purchase Order', icon: <FileText className="w-3.5 h-3.5" />, status: getStepStatus('po') },
    { label: 'GRN', icon: <Package className="w-3.5 h-3.5" />, status: getStepStatus('grn'), count: grnCount },
    { label: 'Payment', icon: <CreditCard className="w-3.5 h-3.5" />, status: getStepStatus('payment'), count: paymentCount },
  ];

  const statusColors = {
    completed: 'bg-success/10 text-success border-success/30',
    active: 'bg-primary/10 text-primary border-primary/30',
    pending: 'bg-muted text-muted-foreground border-border',
  };

  const connectorColors = {
    completed: 'bg-success/40',
    active: 'bg-primary/30',
    pending: 'bg-border',
  };

  return (
    <div className="flex items-center justify-between w-full gap-1">
      {steps.map((step, i) => (
        <React.Fragment key={step.label}>
          <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border ${statusColors[step.status]} transition-colors`}>
            {step.icon}
            <span className="text-[10px] font-semibold whitespace-nowrap">{step.label}</span>
            {step.count !== undefined && step.count > 0 && (
              <span className="text-[9px] font-bold bg-background/60 rounded-full px-1.5">{step.count}</span>
            )}
          </div>
          {i < steps.length - 1 && (
            <div className={`flex-1 h-0.5 rounded ${connectorColors[steps[i + 1].status === 'pending' ? 'pending' : step.status]}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

export default ProcurementLifecycleBar;
