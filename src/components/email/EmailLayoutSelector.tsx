import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Monitor, Smartphone } from 'lucide-react';

/* ── Layout Presets ── */
export type EmailLayoutStyle = 'compact' | 'standard' | 'wide' | 'full';
export type PreviewMode = 'desktop' | 'mobile';

export interface EmailLayoutConfig {
  key: EmailLayoutStyle;
  label: string;
  description: string;
  maxWidth: string;
  padding: string;
  fontSize: string;
  lineHeight: string;
}

export const EMAIL_LAYOUTS: Record<EmailLayoutStyle, EmailLayoutConfig> = {
  compact: {
    key: 'compact',
    label: 'Compact',
    description: '600px · Classic email width',
    maxWidth: '600px',
    padding: '16px 20px',
    fontSize: '14px',
    lineHeight: '1.6',
  },
  standard: {
    key: 'standard',
    label: 'Standard',
    description: '800px · Better spacing',
    maxWidth: '800px',
    padding: '24px 32px',
    fontSize: '15px',
    lineHeight: '1.7',
  },
  wide: {
    key: 'wide',
    label: 'Wide',
    description: '1000px · More content space',
    maxWidth: '1000px',
    padding: '28px 36px',
    fontSize: '15px',
    lineHeight: '1.7',
  },
  full: {
    key: 'full',
    label: 'Full Width',
    description: '100% · Edge-to-edge',
    maxWidth: '100%',
    padding: '24px 32px',
    fontSize: '15px',
    lineHeight: '1.7',
  },
};

export const DEFAULT_LAYOUT: EmailLayoutStyle = 'compact';

/* ── Wrap HTML with layout ── */
export const wrapWithLayout = (
  bodyHtml: string,
  layout: EmailLayoutStyle = 'compact',
  fontFamily = 'Inter',
): string => {
  const cfg = EMAIL_LAYOUTS[layout];
  const isFullWidth = layout === 'full';

  return `<div style="width:100%;background-color:#f9fafb;padding:${isFullWidth ? '0' : '20px 0'}">
  <div style="max-width:${cfg.maxWidth};margin:0 auto;background-color:#ffffff;${isFullWidth ? '' : 'border-radius:8px;'}font-family:${fontFamily},Arial,sans-serif;font-size:${cfg.fontSize};line-height:${cfg.lineHeight};color:#1a1a1a;">
    <div style="padding:${cfg.padding};">
      ${bodyHtml}
    </div>
  </div>
</div>`;
};

/* ── Layout Dropdown ── */
interface LayoutSelectorProps {
  value: EmailLayoutStyle;
  onChange: (layout: EmailLayoutStyle) => void;
  className?: string;
}

export const EmailLayoutDropdown: React.FC<LayoutSelectorProps> = ({ value, onChange, className }) => (
  <Select value={value} onValueChange={(v) => onChange(v as EmailLayoutStyle)}>
    <SelectTrigger className={`h-8 text-xs ${className || ''}`}>
      <SelectValue placeholder="Layout" />
    </SelectTrigger>
    <SelectContent>
      {Object.values(EMAIL_LAYOUTS).map((l) => (
        <SelectItem key={l.key} value={l.key} className="text-xs">
          <div className="flex flex-col">
            <span className="font-medium">{l.label}</span>
            <span className="text-[10px] text-muted-foreground">{l.description}</span>
          </div>
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

/* ── Preview Mode Toggle ── */
interface PreviewToggleProps {
  value: PreviewMode;
  onChange: (mode: PreviewMode) => void;
}

export const PreviewModeToggle: React.FC<PreviewToggleProps> = ({ value, onChange }) => (
  <ToggleGroup type="single" value={value} onValueChange={(v) => v && onChange(v as PreviewMode)} size="sm" className="border rounded-md p-0.5 bg-muted/30">
    <ToggleGroupItem value="desktop" className="h-6 w-6 p-0 data-[state=on]:bg-background data-[state=on]:shadow-sm" aria-label="Desktop view">
      <Monitor className="h-3 w-3" />
    </ToggleGroupItem>
    <ToggleGroupItem value="mobile" className="h-6 w-6 p-0 data-[state=on]:bg-background data-[state=on]:shadow-sm" aria-label="Mobile view">
      <Smartphone className="h-3 w-3" />
    </ToggleGroupItem>
  </ToggleGroup>
);

export default EmailLayoutDropdown;
