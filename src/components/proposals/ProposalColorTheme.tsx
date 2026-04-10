import React from 'react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { Palette, Check } from 'lucide-react';

export interface ProposalThemeColors {
  primary: string;
  accent: string;
  coverBg: string;
}

export const PRESET_THEMES: Record<string, { label: string; colors: ProposalThemeColors }> = {
  navy_gold: {
    label: 'Blue & White',
    colors: { primary: '#0A66C2', accent: '#DCEEFF', coverBg: '#FFFFFF' },
  },
  emerald: {
    label: 'Green',
    colors: { primary: '#065f46', accent: '#d1fae5', coverBg: '#064e3b' },
  },
  royal_purple: {
    label: 'Purple',
    colors: { primary: '#4c1d95', accent: '#ede9fe', coverBg: '#3b0764' },
  },
  sunset_orange: {
    label: 'Orange',
    colors: { primary: '#c2410c', accent: '#ffedd5', coverBg: '#9a3412' },
  },
  dark_premium: {
    label: 'Dark Premium',
    colors: { primary: '#1e293b', accent: '#f59e0b', coverBg: '#0f172a' },
  },
  ocean_blue: {
    label: 'Ocean Blue',
    colors: { primary: '#0a3d6b', accent: '#bae6fd', coverBg: '#0a3d6b' },
  },
  crimson: {
    label: 'Crimson Red',
    colors: { primary: '#991b1b', accent: '#fee2e2', coverBg: '#7f1d1d' },
  },
  teal_coral: {
    label: 'Teal & Coral',
    colors: { primary: '#115e59', accent: '#fb923c', coverBg: '#134e4a' },
  },
  custom: {
    label: 'Custom Colors',
    colors: { primary: '#0A66C2', accent: '#DCEEFF', coverBg: '#0A66C2' },
  },
};

interface ProposalColorThemeProps {
  themeKey: string;
  colors: ProposalThemeColors;
  onThemeChange: (key: string) => void;
  onColorChange: (colors: ProposalThemeColors) => void;
}

const ColorSwatch: React.FC<{
  color: string;
  label: string;
  onChange: (color: string) => void;
  id: string;
}> = ({ color, label, onChange, id }) => (
  <div className="space-y-1">
    <Label className="text-[10px] text-muted-foreground">{label}</Label>
    <div className="relative">
      <input
        type="color"
        id={id}
        value={color}
        onChange={e => onChange(e.target.value)}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      <label
        htmlFor={id}
        className="flex items-center gap-2 h-8 px-2 rounded-md border border-border bg-background cursor-pointer hover:bg-muted/50 transition-colors"
      >
        <div
          className="w-5 h-5 rounded-sm border border-border/50 shadow-inner shrink-0"
          style={{ backgroundColor: color }}
        />
        <span className="text-xs font-mono text-muted-foreground uppercase">{color}</span>
      </label>
    </div>
  </div>
);

const ProposalColorTheme: React.FC<ProposalColorThemeProps> = ({
  themeKey, colors, onThemeChange, onColorChange,
}) => {
  const handleThemeSelect = (key: string) => {
    onThemeChange(key);
    if (key !== 'custom') {
      onColorChange({ ...PRESET_THEMES[key].colors });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        <Palette className="h-3 w-3" /> Color Theme
      </div>

      {/* Preset theme swatches */}
      <div className="grid grid-cols-4 gap-1.5 max-h-[180px] overflow-y-auto">
        {Object.entries(PRESET_THEMES).filter(([k]) => k !== 'custom').map(([key, theme]) => (
          <button
            key={key}
            onClick={() => handleThemeSelect(key)}
            className={cn(
              'relative flex flex-col items-center gap-1 p-1.5 rounded-md border transition-all text-center',
              themeKey === key
                ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                : 'border-border hover:border-primary/40 hover:bg-muted/30'
            )}
          >
            <div className="flex gap-0.5">
              <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: theme.colors.primary }} />
              <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: theme.colors.accent }} />
            </div>
            <span className="text-[8px] leading-tight truncate w-full">{theme.label.split(' ')[0]}</span>
            {themeKey === key && (
              <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-primary flex items-center justify-center">
                <Check className="h-2 w-2 text-primary-foreground" />
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Custom toggle */}
      <button
        onClick={() => handleThemeSelect('custom')}
        className={cn(
          'w-full flex items-center gap-2 p-2 rounded-md border text-xs transition-all',
          themeKey === 'custom'
            ? 'border-primary bg-primary/5'
            : 'border-border hover:border-primary/40'
        )}
      >
        <div className="w-4 h-4 rounded-sm bg-gradient-to-br from-violet-500 via-pink-500 to-orange-400" />
        <span className="font-medium">Custom Colors</span>
      </button>

      {/* Custom color pickers — always show when custom, or show compact view for presets */}
      {themeKey === 'custom' && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <ColorSwatch
            id="theme-primary"
            color={colors.primary}
            label="Primary"
            onChange={c => onColorChange({ ...colors, primary: c, coverBg: c })}
          />
          <ColorSwatch
            id="theme-accent"
            color={colors.accent}
            label="Accent"
            onChange={c => onColorChange({ ...colors, accent: c })}
          />
        </div>
      )}

      {/* Preview strip */}
      <div className="rounded-md overflow-hidden h-6 flex shadow-sm">
        <div className="flex-[3]" style={{ background: `linear-gradient(135deg, ${colors.primary}, ${colors.coverBg || colors.primary})` }} />
        <div className="flex-1" style={{ backgroundColor: colors.accent }} />
      </div>
    </div>
  );
};

export default ProposalColorTheme;
