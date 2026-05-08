import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, LucideIcon, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import FinanceCard from './FinanceCard';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';

type AccentKey = 'revenue' | 'collected' | 'overdue' | 'pending' | 'ai';

const accentMap: Record<AccentKey, { gradient: string; ring: string; text: string }> = {
  revenue: { gradient: 'var(--gradient-finance-revenue)', ring: 'hsl(var(--finance-revenue))', text: 'text-[hsl(var(--finance-revenue))]' },
  collected: { gradient: 'var(--gradient-finance-collected)', ring: 'hsl(var(--finance-collected))', text: 'text-[hsl(var(--finance-collected))]' },
  overdue: { gradient: 'var(--gradient-finance-overdue)', ring: 'hsl(var(--finance-overdue))', text: 'text-[hsl(var(--finance-overdue))]' },
  pending: { gradient: 'var(--gradient-finance-pending)', ring: 'hsl(var(--finance-pending))', text: 'text-[hsl(var(--finance-pending))]' },
  ai: { gradient: 'var(--gradient-finance-ai)', ring: 'hsl(var(--finance-ai))', text: 'text-[hsl(var(--finance-ai))]' },
};

interface Props {
  label: string;
  value: number;
  format?: (n: number) => string;
  delta?: number; // percent
  subtitle?: string;
  icon?: LucideIcon;
  accent?: AccentKey;
  sparkline?: number[];
  onClick?: () => void;
  className?: string;
}

function useAnimatedNumber(target: number, duration = 800) {
  const [val, setVal] = useState(0);
  const reduce = useReducedMotion();
  const startRef = useRef<number | null>(null);
  const fromRef = useRef(0);

  useEffect(() => {
    if (reduce) {
      setVal(target);
      return;
    }
    fromRef.current = val;
    startRef.current = null;
    let raf = 0;
    const tick = (t: number) => {
      if (startRef.current === null) startRef.current = t;
      const elapsed = t - startRef.current;
      const k = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      setVal(fromRef.current + (target - fromRef.current) * eased);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, duration, reduce]);

  return val;
}

export default function KPIWidget({
  label,
  value,
  format = (n) => n.toLocaleString('en-IN'),
  delta,
  subtitle,
  icon: Icon,
  accent = 'revenue',
  sparkline,
  onClick,
  className,
}: Props) {
  const animated = useAnimatedNumber(value);
  const accentCfg = accentMap[accent];
  const isUp = (delta ?? 0) >= 0;
  const sparkData = (sparkline || []).map((v, i) => ({ i, v }));

  return (
    <FinanceCard
      hover={!!onClick}
      onClick={onClick}
      className={cn('p-5 overflow-hidden group', className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
            {label}
          </p>
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="text-2xl md:text-3xl font-bold mt-1.5 tabular-nums tracking-tight"
          >
            {format(Math.round(animated))}
          </motion.p>
          {(subtitle || delta !== undefined) && (
            <div className="flex items-center gap-2 mt-2">
              {delta !== undefined && (
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 text-[11px] font-semibold px-1.5 py-0.5 rounded-md',
                    isUp ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'
                  )}
                >
                  {isUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                  {Math.abs(delta).toFixed(1)}%
                </span>
              )}
              {subtitle && (
                <span className="text-xs text-muted-foreground">{subtitle}</span>
              )}
            </div>
          )}
        </div>
        {Icon && (
          <div
            className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0 shadow-sm"
            style={{ background: accentCfg.gradient }}
          >
            <Icon className="h-5 w-5 text-white" />
          </div>
        )}
      </div>

      {sparkData.length > 1 && (
        <div className="h-12 -mx-5 -mb-5 mt-3 opacity-90 group-hover:opacity-100 transition-opacity">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkData}>
              <defs>
                <linearGradient id={`spark-${accent}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accentCfg.ring} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={accentCfg.ring} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={accentCfg.ring}
                strokeWidth={2}
                fill={`url(#spark-${accent})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </FinanceCard>
  );
}
