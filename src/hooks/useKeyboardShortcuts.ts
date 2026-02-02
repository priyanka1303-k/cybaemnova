import { useEffect, useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useGlobalSearchContext } from '@/contexts/GlobalSearchContext';

export interface ShortcutAction {
  key: string;
  modifiers?: ('ctrl' | 'meta' | 'shift' | 'alt')[];
  description: string;
  category: 'global' | 'navigation' | 'action';
  action: () => void;
  enabled?: boolean;
}

export const useKeyboardShortcuts = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { open: openSearch } = useGlobalSearchContext();
  const [helpModalOpen, setHelpModalOpen] = useState(false);

  // Fetch user preferences
  const { data: preferences } = useQuery({
    queryKey: ['shortcut-preferences', user?.id],
    queryFn: async () => {
      if (!user?.id) return { shortcuts_enabled: true, custom_shortcuts: {} };
      
      const { data, error } = await supabase
        .from('user_shortcut_preferences')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      return data || { shortcuts_enabled: true, custom_shortcuts: {} };
    },
    enabled: !!user?.id,
  });

  // Update preferences
  const updatePreferences = useMutation({
    mutationFn: async (updates: { shortcuts_enabled?: boolean; custom_shortcuts?: Record<string, string> }) => {
      if (!user?.id) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('user_shortcut_preferences')
        .upsert({
          user_id: user.id,
          ...updates,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shortcut-preferences'] });
    },
  });

  // Define all shortcuts
  const shortcuts: ShortcutAction[] = [
    // Global shortcuts
    {
      key: 'k',
      modifiers: ['meta'],
      description: 'Open Global Search',
      category: 'global',
      action: openSearch,
    },
    {
      key: 'k',
      modifiers: ['ctrl'],
      description: 'Open Global Search',
      category: 'global',
      action: openSearch,
    },
    {
      key: '/',
      modifiers: ['meta'],
      description: 'Show Shortcuts Help',
      category: 'global',
      action: () => setHelpModalOpen(true),
    },
    {
      key: '/',
      modifiers: ['ctrl'],
      description: 'Show Shortcuts Help',
      category: 'global',
      action: () => setHelpModalOpen(true),
    },
    {
      key: '?',
      modifiers: ['shift'],
      description: 'Show Shortcuts Help',
      category: 'global',
      action: () => setHelpModalOpen(true),
    },
    // Navigation shortcuts (single keys - only when not typing)
    {
      key: 'l',
      description: 'Go to My Leads',
      category: 'navigation',
      action: () => navigate('/leads'),
    },
    {
      key: 'd',
      description: 'Go to My Deals',
      category: 'navigation',
      action: () => navigate('/closures'),
    },
    {
      key: 't',
      description: 'Go to Tasks',
      category: 'navigation',
      action: () => navigate('/tasks'),
    },
    {
      key: 'p',
      description: 'Go to Prospects',
      category: 'navigation',
      action: () => navigate('/ai-prospects'),
    },
    {
      key: 'h',
      description: 'Go to Dashboard',
      category: 'navigation',
      action: () => navigate('/dashboard'),
    },
    // Action shortcuts
    {
      key: 'n',
      modifiers: ['meta'],
      description: 'Create New Record',
      category: 'action',
      action: () => {
        // Dispatch custom event for current page to handle
        window.dispatchEvent(new CustomEvent('shortcut:new-record'));
      },
    },
    {
      key: 'n',
      modifiers: ['ctrl'],
      description: 'Create New Record',
      category: 'action',
      action: () => {
        window.dispatchEvent(new CustomEvent('shortcut:new-record'));
      },
    },
    {
      key: 'Escape',
      description: 'Close Modal / Cancel',
      category: 'action',
      action: () => {
        window.dispatchEvent(new CustomEvent('shortcut:escape'));
      },
    },
  ];

  // Check if user is typing in an input
  const isTyping = useCallback(() => {
    const activeElement = document.activeElement;
    if (!activeElement) return false;
    
    const tagName = activeElement.tagName.toLowerCase();
    const isEditable = activeElement.getAttribute('contenteditable') === 'true';
    
    return tagName === 'input' || tagName === 'textarea' || tagName === 'select' || isEditable;
  }, []);

  // Handle keydown
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    // Skip if shortcuts are disabled
    if (preferences && !preferences.shortcuts_enabled) return;

    // Check for matching shortcut
    for (const shortcut of shortcuts) {
      const modifiersMatch = !shortcut.modifiers || shortcut.modifiers.every(mod => {
        if (mod === 'meta') return event.metaKey;
        if (mod === 'ctrl') return event.ctrlKey;
        if (mod === 'shift') return event.shiftKey;
        if (mod === 'alt') return event.altKey;
        return false;
      });

      const keyMatch = event.key.toLowerCase() === shortcut.key.toLowerCase();

      // For navigation shortcuts (no modifiers), skip if typing
      if (!shortcut.modifiers && isTyping()) continue;

      // For modifier shortcuts, check no extra modifiers
      if (shortcut.modifiers) {
        const hasExtraModifiers = (event.metaKey && !shortcut.modifiers.includes('meta')) ||
          (event.ctrlKey && !shortcut.modifiers.includes('ctrl')) ||
          (event.shiftKey && !shortcut.modifiers.includes('shift')) ||
          (event.altKey && !shortcut.modifiers.includes('alt'));
        if (hasExtraModifiers) continue;
      }

      if (keyMatch && modifiersMatch) {
        event.preventDefault();
        shortcut.action();
        return;
      }
    }
  }, [shortcuts, preferences, isTyping]);

  // Register event listener
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Get unique shortcuts for display (deduplicate ctrl/meta)
  const displayShortcuts = shortcuts.reduce((acc, shortcut) => {
    const existing = acc.find(s => s.description === shortcut.description);
    if (!existing) {
      acc.push(shortcut);
    }
    return acc;
  }, [] as ShortcutAction[]);

  return {
    shortcuts: displayShortcuts,
    shortcutsEnabled: preferences?.shortcuts_enabled ?? true,
    toggleShortcuts: (enabled: boolean) => updatePreferences.mutate({ shortcuts_enabled: enabled }),
    helpModalOpen,
    setHelpModalOpen,
  };
};
