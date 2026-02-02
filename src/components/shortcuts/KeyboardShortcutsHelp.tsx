import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Keyboard, Navigation, Zap } from 'lucide-react';
import { useKeyboardShortcuts, ShortcutAction } from '@/hooks/useKeyboardShortcuts';

interface KeyboardShortcutsHelpProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ShortcutKey: React.FC<{ shortcut: ShortcutAction }> = ({ shortcut }) => {
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  
  const formatModifier = (mod: string) => {
    if (mod === 'meta') return isMac ? '⌘' : 'Win';
    if (mod === 'ctrl') return isMac ? '⌃' : 'Ctrl';
    if (mod === 'shift') return '⇧';
    if (mod === 'alt') return isMac ? '⌥' : 'Alt';
    return mod;
  };

  const formatKey = (key: string) => {
    if (key === 'Escape') return 'Esc';
    if (key === '/') return '/';
    if (key === '?') return '?';
    return key.toUpperCase();
  };

  return (
    <div className="flex items-center gap-1">
      {shortcut.modifiers?.map((mod, i) => (
        <kbd
          key={i}
          className="px-2 py-1 text-xs font-semibold bg-muted border rounded"
        >
          {formatModifier(mod)}
        </kbd>
      ))}
      <kbd className="px-2 py-1 text-xs font-semibold bg-muted border rounded">
        {formatKey(shortcut.key)}
      </kbd>
    </div>
  );
};

export const KeyboardShortcutsHelp: React.FC<KeyboardShortcutsHelpProps> = ({
  open,
  onOpenChange,
}) => {
  const { shortcuts, shortcutsEnabled, toggleShortcuts } = useKeyboardShortcuts();

  const globalShortcuts = shortcuts.filter(s => s.category === 'global');
  const navigationShortcuts = shortcuts.filter(s => s.category === 'navigation');
  const actionShortcuts = shortcuts.filter(s => s.category === 'action');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5" />
            Keyboard Shortcuts
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Enable/Disable Toggle */}
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <Label htmlFor="shortcuts-enabled" className="text-sm font-medium">
              Enable Keyboard Shortcuts
            </Label>
            <Switch
              id="shortcuts-enabled"
              checked={shortcutsEnabled}
              onCheckedChange={toggleShortcuts}
            />
          </div>

          {/* Global Shortcuts */}
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold mb-3">
              <Zap className="h-4 w-4 text-primary" />
              Global
            </h3>
            <div className="space-y-2">
              {globalShortcuts.map((shortcut, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-2 px-3 bg-background rounded border"
                >
                  <span className="text-sm">{shortcut.description}</span>
                  <ShortcutKey shortcut={shortcut} />
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Shortcuts */}
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold mb-3">
              <Navigation className="h-4 w-4 text-primary" />
              Navigation
            </h3>
            <p className="text-xs text-muted-foreground mb-2">
              Single key shortcuts work when not typing in a field
            </p>
            <div className="grid grid-cols-2 gap-2">
              {navigationShortcuts.map((shortcut, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-2 px-3 bg-background rounded border"
                >
                  <span className="text-sm">{shortcut.description}</span>
                  <ShortcutKey shortcut={shortcut} />
                </div>
              ))}
            </div>
          </div>

          {/* Action Shortcuts */}
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold mb-3">
              <Keyboard className="h-4 w-4 text-primary" />
              Actions
            </h3>
            <div className="space-y-2">
              {actionShortcuts.map((shortcut, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-2 px-3 bg-background rounded border"
                >
                  <span className="text-sm">{shortcut.description}</span>
                  <ShortcutKey shortcut={shortcut} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
