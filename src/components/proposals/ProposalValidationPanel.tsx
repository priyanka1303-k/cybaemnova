import React, { useMemo } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ProposalPdfConfig } from '@/lib/proposalPdfGenerator';

export type ValidationSeverity = 'error' | 'warning' | 'info' | 'pass';

export interface ValidationResult {
  id: string;
  category: 'content' | 'layout' | 'theme' | 'structure';
  severity: ValidationSeverity;
  message: string;
  autoFixable?: boolean;
}

export interface ValidationSummary {
  status: 'passed' | 'warnings' | 'errors';
  results: ValidationResult[];
  score: number; // 0-100
}

/** Run all validation checks on a proposal config */
export const validateProposal = (config: ProposalPdfConfig): ValidationSummary => {
  const results: ValidationResult[] = [];

  // ── Content Validation ──
  if (!config.clientName && !config.clientCompany) {
    results.push({ id: 'no_client', category: 'content', severity: 'error', message: 'Client name is missing — required for professional output' });
  }
  if (!config.proposalTitle || config.proposalTitle === 'Untitled Proposal') {
    results.push({ id: 'no_title', category: 'content', severity: 'warning', message: 'Proposal title is generic or missing' });
  }
  if (config.amount <= 0 && (!config.lineItems || config.lineItems.length === 0)) {
    results.push({ id: 'no_amount', category: 'content', severity: 'warning', message: 'No pricing or amount specified' });
  }

  const sectionEntries = Object.entries(config.sections || {});
  const emptySections = sectionEntries.filter(([, v]) => !v || v.trim().length < 10);
  if (emptySections.length > 0) {
    results.push({
      id: 'empty_sections',
      category: 'content',
      severity: 'warning',
      message: `${emptySections.length} section(s) have minimal content: ${emptySections.map(([k]) => k).join(', ')}`,
      autoFixable: true,
    });
  }
  if (sectionEntries.length === 0) {
    results.push({ id: 'no_sections', category: 'content', severity: 'error', message: 'No content sections found — PDF will be nearly empty' });
  }

  // ── Structure Validation ──
  if (config.lineItems && config.lineItems.length > 0) {
    const missingNames = config.lineItems.filter(li => !li.item_name || li.item_name.trim() === '');
    if (missingNames.length > 0) {
      results.push({ id: 'unnamed_items', category: 'structure', severity: 'warning', message: `${missingNames.length} line item(s) have no name` });
    }
    const zeroPrice = config.lineItems.filter(li => (li.total_price ?? li.total ?? 0) <= 0);
    if (zeroPrice.length > 0) {
      results.push({ id: 'zero_price', category: 'structure', severity: 'info', message: `${zeroPrice.length} line item(s) have zero or no price` });
    }
  }

  if (config.lineItems && config.lineItems.length > 20) {
    results.push({
      id: 'many_items',
      category: 'layout',
      severity: 'warning',
      message: `${config.lineItems.length} line items may cause table to span many pages`,
    });
  }

  // ── Theme Validation ──
  if (config.primaryColor) {
    const lum = getRelativeLuminance(config.primaryColor);
    if (lum > 0.7) {
      results.push({ id: 'light_primary', category: 'theme', severity: 'warning', message: 'Primary color is very light — text may be hard to read on white backgrounds' });
    }
  }
  if (config.primaryColor && config.accentColor) {
    const contrast = getContrastRatio(config.primaryColor, config.accentColor);
    if (contrast < 2) {
      results.push({ id: 'low_contrast', category: 'theme', severity: 'warning', message: 'Primary and accent colors have very low contrast' });
    }
  }

  // ── Layout Validation ──
  const totalContentLength = sectionEntries.reduce((sum, [, v]) => sum + (v?.length || 0), 0);
  if (totalContentLength > 50000) {
    results.push({
      id: 'large_content',
      category: 'layout',
      severity: 'info',
      message: 'Very large proposal — PDF generation may take a few seconds',
    });
  }

  // ── Company Validation ──
  if (!config.companyName || config.companyName === 'Company') {
    results.push({ id: 'no_company', category: 'content', severity: 'info', message: 'Company name not configured — using default' });
  }

  // ── Pass checks ──
  if (config.clientName && config.clientName.trim()) {
    results.push({ id: 'client_ok', category: 'content', severity: 'pass', message: 'Client information present' });
  }
  if (sectionEntries.filter(([, v]) => v && v.trim().length > 10).length >= 2) {
    results.push({ id: 'sections_ok', category: 'content', severity: 'pass', message: 'Multiple content sections present' });
  }
  if (config.primaryColor && config.accentColor) {
    results.push({ id: 'theme_ok', category: 'theme', severity: 'pass', message: 'Custom theme colors applied' });
  }

  // ── Score ──
  const errors = results.filter(r => r.severity === 'error').length;
  const warnings = results.filter(r => r.severity === 'warning').length;
  const score = Math.max(0, Math.min(100, 100 - errors * 25 - warnings * 10));

  const status: ValidationSummary['status'] =
    errors > 0 ? 'errors' : warnings > 0 ? 'warnings' : 'passed';

  return { status, results, score };
};

// ── Color utility helpers ──
function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// ── UI Component ──
interface ProposalValidationPanelProps {
  config: ProposalPdfConfig;
  className?: string;
  compact?: boolean;
}

const SEVERITY_CONFIG = {
  error: { icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10', label: 'Error' },
  warning: { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-500/10', label: 'Warning' },
  info: { icon: Info, color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Info' },
  pass: { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-500/10', label: 'Passed' },
};

const ProposalValidationPanel: React.FC<ProposalValidationPanelProps> = ({ config, className, compact = false }) => {
  const validation = useMemo(() => validateProposal(config), [config]);

  const statusConfig = {
    passed: { color: 'text-green-600', bg: 'bg-green-500/10 border-green-500/20', label: 'All Checks Passed', icon: CheckCircle2 },
    warnings: { color: 'text-amber-600', bg: 'bg-amber-500/10 border-amber-500/20', label: 'Warnings Found', icon: AlertTriangle },
    errors: { color: 'text-destructive', bg: 'bg-destructive/10 border-destructive/20', label: 'Issues Found', icon: XCircle },
  }[validation.status];

  const StatusIcon = statusConfig.icon;
  const nonPassing = validation.results.filter(r => r.severity !== 'pass');
  const passing = validation.results.filter(r => r.severity === 'pass');

  if (compact) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        <StatusIcon className={cn('h-4 w-4', statusConfig.color)} />
        <span className={cn('text-xs font-medium', statusConfig.color)}>
          {validation.score}% — {statusConfig.label}
        </span>
      </div>
    );
  }

  return (
    <div className={cn('space-y-3', className)}>
      {/* Summary */}
      <div className={cn('flex items-center gap-3 p-3 rounded-lg border', statusConfig.bg)}>
        <StatusIcon className={cn('h-5 w-5 shrink-0', statusConfig.color)} />
        <div className="flex-1 min-w-0">
          <p className={cn('text-sm font-semibold', statusConfig.color)}>{statusConfig.label}</p>
          <p className="text-[11px] text-muted-foreground">Quality score: {validation.score}/100</p>
        </div>
        <div className="relative w-10 h-10">
          <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
            <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none" stroke="currentColor" strokeWidth="3" className="text-muted/30" />
            <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none" strokeWidth="3" strokeDasharray={`${validation.score}, 100`}
              className={statusConfig.color} stroke="currentColor" strokeLinecap="round" />
          </svg>
          <span className={cn('absolute inset-0 flex items-center justify-center text-[10px] font-bold', statusConfig.color)}>
            {validation.score}
          </span>
        </div>
      </div>

      {/* Issues */}
      {nonPassing.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Issues & Suggestions</p>
          {nonPassing.map(r => {
            const cfg = SEVERITY_CONFIG[r.severity];
            const Icon = cfg.icon;
            return (
              <div key={r.id} className={cn('flex items-start gap-2 p-2 rounded-md text-xs', cfg.bg)}>
                <Icon className={cn('h-3.5 w-3.5 shrink-0 mt-0.5', cfg.color)} />
                <div className="flex-1 min-w-0">
                  <span className="text-foreground">{r.message}</span>
                  {r.autoFixable && (
                    <Badge variant="outline" className="ml-2 text-[8px] px-1 py-0">
                      <Sparkles className="h-2 w-2 mr-0.5" /> Auto-fixable
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Passed checks */}
      {passing.length > 0 && (
        <div className="space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Passed Checks</p>
          {passing.map(r => (
            <div key={r.id} className="flex items-center gap-2 text-xs text-green-600 py-0.5">
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              <span>{r.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProposalValidationPanel;
