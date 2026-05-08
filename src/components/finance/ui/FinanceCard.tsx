import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'glass' | 'gradient';
  hover?: boolean;
  onClick?: () => void;
}

export default function FinanceCard({
  children,
  className,
  variant = 'default',
  hover = false,
  onClick,
}: Props) {
  const base =
    'relative rounded-xl border transition-all duration-300';
  const variantCls = {
    default:
      'bg-[hsl(var(--finance-surface))] border-border shadow-[var(--shadow-finance-card)]',
    glass:
      'bg-[hsl(var(--finance-glass))] backdrop-blur-xl border-[hsl(var(--finance-glass-border))] shadow-[var(--shadow-finance-card)]',
    gradient:
      'bg-[hsl(var(--finance-surface))] border-transparent shadow-[var(--shadow-finance-card)] before:absolute before:inset-0 before:rounded-xl before:p-px before:bg-[var(--gradient-finance-revenue)] before:opacity-0 hover:before:opacity-100 before:transition-opacity before:-z-10',
  }[variant];
  const hoverCls = hover
    ? 'hover:shadow-[var(--shadow-finance-hover)] hover:-translate-y-0.5 cursor-pointer'
    : '';
  return (
    <div onClick={onClick} className={cn(base, variantCls, hoverCls, className)}>
      {children}
    </div>
  );
}
