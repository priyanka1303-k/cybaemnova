/**
 * Standard chart theme — Cybaem Nova
 *
 * Centralized palette + recharts style props so every chart across CRM,
 * ITSM, HRMS, Finance, etc. shares the same visual language and reacts
 * to light/dark mode automatically via semantic tokens.
 *
 * Usage:
 *   import { chartPalette, chartAxis, chartGrid, chartTooltip } from "@/lib/chartTheme";
 *
 *   <CartesianGrid {...chartGrid} />
 *   <XAxis dataKey="name" {...chartAxis} />
 *   <YAxis {...chartAxis} />
 *   <Tooltip {...chartTooltip} />
 *   <Bar dataKey="value" fill={chartPalette[0]} radius={[6, 6, 0, 0]} />
 */

/** Semantic categorical palette — pulls from --chart-* tokens. */
export const chartPalette = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
] as const;

/** Status-oriented palette for KPIs and trend coloring. */
export const chartStatusPalette = {
  primary: "hsl(var(--primary))",
  success: "hsl(var(--success, var(--chart-2)))",
  warning: "hsl(var(--warning, var(--chart-3)))",
  destructive: "hsl(var(--destructive))",
  info: "hsl(var(--chart-1))",
  accent: "hsl(var(--chart-4))",
} as const;

/** Map a workspace accent CSS color (already resolved) into chart series. */
export function paletteForAccent(accent: string): string[] {
  return [
    accent,
    "hsl(var(--chart-2))",
    "hsl(var(--chart-3))",
    "hsl(var(--chart-4))",
    "hsl(var(--chart-5))",
  ];
}

/** Standard axis style — quiet, low-contrast, display-font aware. */
export const chartAxis = {
  stroke: "hsl(var(--muted-foreground) / 0.5)",
  tick: {
    fill: "hsl(var(--muted-foreground))",
    fontSize: 11,
    fontFamily: "var(--font-sans)",
  },
  tickLine: false,
  axisLine: false,
} as const;

/** Standard cartesian grid — dashed, low-contrast horizontal lines only. */
export const chartGrid = {
  stroke: "hsl(var(--border) / 0.6)",
  strokeDasharray: "3 3",
  vertical: false,
} as const;

/** Standard tooltip props — themed surface with subtle border + shadow. */
export const chartTooltip = {
  cursor: { fill: "hsl(var(--muted) / 0.4)" },
  contentStyle: {
    background: "hsl(var(--popover))",
    border: "1px solid hsl(var(--border))",
    borderRadius: "var(--radius)",
    boxShadow: "var(--shadow-lg)",
    color: "hsl(var(--popover-foreground))",
    fontSize: 12,
    fontFamily: "var(--font-sans)",
    padding: "8px 12px",
  } as const,
  labelStyle: {
    color: "hsl(var(--foreground))",
    fontWeight: 600,
    marginBottom: 4,
  } as const,
  itemStyle: {
    color: "hsl(var(--muted-foreground))",
  } as const,
} as const;

/** Standard legend props. */
export const chartLegend = {
  wrapperStyle: {
    fontSize: 12,
    fontFamily: "var(--font-sans)",
    color: "hsl(var(--muted-foreground))",
    paddingTop: 12,
  } as const,
  iconType: "circle" as const,
  iconSize: 8,
};

/**
 * Recharts <defs> gradient ids — drop into a chart once and reference via
 * fill="url(#chart-gradient-primary)".
 */
export const chartGradientIds = {
  primary: "chart-gradient-primary",
  success: "chart-gradient-success",
  warning: "chart-gradient-warning",
  destructive: "chart-gradient-destructive",
} as const;
