import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, Package, CreditCard, ShoppingCart, ArrowRight, Building2 } from 'lucide-react';
import { format } from 'date-fns';

interface LinkedRecord {
  id: string;
  type: 'purchase_request' | 'purchase_order' | 'grn' | 'payment';
  label: string;
  number: string;
  status: string;
  statusVariant?: 'default' | 'secondary' | 'outline' | 'destructive';
  amount?: number;
  date: string;
  vendor?: string;
  onClick?: () => void;
}

interface Props {
  records: LinkedRecord[];
  title?: string;
  emptyMessage?: string;
}

const TYPE_ICONS = {
  purchase_request: ShoppingCart,
  purchase_order: FileText,
  grn: Package,
  payment: CreditCard,
};

const TYPE_LABELS = {
  purchase_request: 'Purchase Request',
  purchase_order: 'Purchase Order',
  grn: 'GRN',
  payment: 'Payment',
};

const TYPE_COLORS = {
  purchase_request: 'bg-blue-500/10 text-blue-600',
  purchase_order: 'bg-primary/10 text-primary',
  grn: 'bg-emerald-500/10 text-emerald-600',
  payment: 'bg-amber-500/10 text-amber-600',
};

const LinkedRecordsSection: React.FC<Props> = ({ records, title = 'Linked Records', emptyMessage = 'No linked records found' }) => {
  if (records.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="p-3 rounded-full bg-muted inline-flex mb-2">
          <ArrowRight className="w-5 h-5 text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  // Group by type
  const grouped = records.reduce((acc, r) => {
    if (!acc[r.type]) acc[r.type] = [];
    acc[r.type].push(r);
    return acc;
  }, {} as Record<string, LinkedRecord[]>);

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([type, items]) => {
        const Icon = TYPE_ICONS[type as keyof typeof TYPE_ICONS] || FileText;
        const label = TYPE_LABELS[type as keyof typeof TYPE_LABELS] || type;
        const colorClass = TYPE_COLORS[type as keyof typeof TYPE_COLORS] || 'bg-muted text-muted-foreground';

        return (
          <div key={type} className="space-y-2">
            <div className="flex items-center gap-2">
              <div className={`p-1 rounded-md ${colorClass}`}>
                <Icon className="w-3 h-3" />
              </div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {label}s ({items.length})
              </h4>
            </div>
            <div className="space-y-1.5">
              {items.map(record => (
                <Card
                  key={record.id}
                  className={`border shadow-none hover:shadow-sm transition-shadow ${record.onClick ? 'cursor-pointer' : ''}`}
                  onClick={record.onClick}
                >
                  <CardContent className="p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-primary">{record.number}</span>
                      <Badge variant={record.statusVariant || 'outline'} className="text-[10px]">
                        {record.status}
                      </Badge>
                      {record.vendor && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Building2 className="w-2.5 h-2.5" />{record.vendor}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      {record.amount !== undefined && (
                        <span className="font-semibold tabular-nums">₹{record.amount.toLocaleString('en-IN')}</span>
                      )}
                      <span className="text-muted-foreground">{format(new Date(record.date), 'dd MMM yyyy')}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default LinkedRecordsSection;
