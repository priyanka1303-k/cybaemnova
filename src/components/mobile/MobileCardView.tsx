import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

export interface MobileCardField {
  label: string;
  value: React.ReactNode;
  className?: string;
}

interface MobileCardViewProps<T> {
  data: T[];
  renderCard: (item: T, index: number) => React.ReactNode;
  renderTable: () => React.ReactNode;
  className?: string;
}

/**
 * Responsive wrapper: shows cards on mobile, table on desktop.
 * Usage:
 * <MobileCardView
 *   data={items}
 *   renderCard={(item) => <MyCard item={item} />}
 *   renderTable={() => <MyTable />}
 * />
 */
export function MobileCardView<T>({ data, renderCard, renderTable, className }: MobileCardViewProps<T>) {
  const isMobile = useIsMobile();

  if (!isMobile) {
    return <>{renderTable()}</>;
  }

  return (
    <div className={cn('space-y-2', className)}>
      {data.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No data available
          </CardContent>
        </Card>
      ) : (
        data.map((item, index) => (
          <React.Fragment key={index}>
            {renderCard(item, index)}
          </React.Fragment>
        ))
      )}
    </div>
  );
}

/** Reusable mobile card shell */
export const MobileDataCard: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  fields?: MobileCardField[];
  actions?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}> = ({ title, subtitle, badge, fields, actions, onClick, className }) => (
  <Card 
    className={cn(
      'border-border/50 transition-all active:scale-[0.99]',
      onClick && 'cursor-pointer',
      className
    )}
    onClick={onClick}
  >
    <CardContent className="p-3">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold truncate">{title}</p>
          {subtitle && <p className="text-xs text-muted-foreground truncate mt-0.5">{subtitle}</p>}
        </div>
        {badge}
      </div>
      {fields && fields.length > 0 && (
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-2">
          {fields.map((field, i) => (
            <div key={i} className={cn('min-w-0', field.className)}>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{field.label}</p>
              <p className="text-xs font-medium truncate">{field.value}</p>
            </div>
          ))}
        </div>
      )}
      {actions && (
        <div className="flex items-center gap-1.5 mt-2.5 pt-2 border-t border-border/40">
          {actions}
        </div>
      )}
    </CardContent>
  </Card>
);
