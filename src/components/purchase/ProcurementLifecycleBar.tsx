import React from 'react';
import { FileText, Package, CreditCard, ShoppingCart, Check } from 'lucide-react';

interface Props {
  purchaseRequestLinked: boolean;
  poStatus: string;
  grnCount: number;
  paymentCount: number;
}

const ProcurementLifecycleBar: React.FC<Props> = ({ purchaseRequestLinked, poStatus, grnCount, paymentCount }) => {
  const statusOrder = ['draft', 'pending_approval', 'approved', 'sent', 'acknowledged', 'in_transit', 'delivered', 'closed'];
  const idx = statusOrder.indexOf(poStatus);

  const getStatus = (step: string): 'completed' | 'active' | 'pending' => {
    switch (step) {
      case 'request': return purchaseRequestLinked ? 'completed' : 'pending';
      case 'po': return idx >= 2 ? 'completed' : idx >= 0 ? 'active' : 'pending';
      case 'grn': return grnCount > 0 ? 'completed' : idx >= 4 ? 'active' : 'pending';
      case 'payment': return paymentCount > 0 ? 'completed' : grnCount > 0 ? 'active' : 'pending';
      default: return 'pending';
    }
  };

  const steps = [
    { key: 'request', label: 'Request', icon: ShoppingCart, status: getStatus('request') },
    { key: 'po', label: 'Purchase Order', icon: FileText, status: getStatus('po') },
    { key: 'grn', label: 'GRN', icon: Package, status: getStatus('grn'), count: grnCount },
    { key: 'payment', label: 'Payment', icon: CreditCard, status: getStatus('payment'), count: paymentCount },
  ];

  const stepStyles = {
    completed: {
      container: 'bg-green-500/10 border-green-500/30 text-green-700 dark:text-green-400',
      dot: 'bg-green-500 text-white shadow-green-500/30',
      connector: 'bg-green-500/50',
    },
    active: {
      container: 'bg-primary/10 border-primary/30 text-primary',
      dot: 'bg-primary text-primary-foreground shadow-primary/30',
      connector: 'bg-primary/30',
    },
    pending: {
      container: 'bg-muted/50 border-border text-muted-foreground',
      dot: 'bg-muted text-muted-foreground',
      connector: 'bg-border',
    },
  };

  return (
    <div className="relative flex items-center justify-between w-full">
      {steps.map((step, i) => {
        const style = stepStyles[step.status];
        return (
          <React.Fragment key={step.key}>
            <div className="flex flex-col items-center z-10 relative">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm ${style.dot}`}>
                {step.status === 'completed' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <step.icon className="w-3.5 h-3.5" />
                )}
              </div>
              <div className={`mt-2 px-2.5 py-1 rounded-lg border text-center ${style.container}`}>
                <span className="text-[10px] font-semibold whitespace-nowrap">{step.label}</span>
                {step.count !== undefined && step.count > 0 && (
                  <span className="ml-1 text-[9px] font-bold bg-background/60 rounded-full px-1.5">{step.count}</span>
                )}
              </div>
            </div>
            {i < steps.length - 1 && (
              <div className={`flex-1 h-0.5 rounded-full mx-1 mt-[-1rem] ${
                steps[i + 1].status !== 'pending' ? style.connector : stepStyles.pending.connector
              }`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default ProcurementLifecycleBar;
