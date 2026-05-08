export const fmtINR = (n: number | null | undefined, opts: { compact?: boolean; decimals?: number } = {}) => {
  const v = Number(n || 0);
  if (opts.compact) {
    if (Math.abs(v) >= 10000000) return `₹${(v / 10000000).toFixed(2)}Cr`;
    if (Math.abs(v) >= 100000) return `₹${(v / 100000).toFixed(2)}L`;
    if (Math.abs(v) >= 1000) return `₹${(v / 1000).toFixed(1)}k`;
  }
  return `₹${v.toLocaleString('en-IN', { maximumFractionDigits: opts.decimals ?? 0 })}`;
};

export const fmtPct = (n: number | null | undefined, decimals = 1) =>
  `${(Number(n || 0)).toFixed(decimals)}%`;

export const fmtNum = (n: number | null | undefined) =>
  Number(n || 0).toLocaleString('en-IN');
