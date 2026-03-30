import React from 'react';
import { useTranslation } from 'react-i18next';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Languages } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { supabase } from '@/integrations/supabase/client';

const LanguageSelector: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { i18n } = useTranslation();

  const handleChange = async (lang: string) => {
    i18n.changeLanguage(lang);
    const langConfig = SUPPORTED_LANGUAGES.find(l => l.code === lang);
    if (langConfig) {
      document.documentElement.dir = langConfig.dir;
      document.documentElement.lang = lang;
    }

    // Persist to user profile if authenticated
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.id) {
        await supabase
          .from('profiles')
          .update({ preferred_language: lang })
          .eq('id', user.id);
      }
    } catch {
      // Silently fail - localStorage fallback is sufficient
    }
  };

  const currentLang = SUPPORTED_LANGUAGES.find(l => l.code === i18n.language) || SUPPORTED_LANGUAGES[0];

  return (
    <div className="flex items-center gap-2">
      {!compact && <Languages className="h-4 w-4 text-muted-foreground" />}
      <Select value={i18n.language} onValueChange={handleChange}>
        <SelectTrigger className={compact ? 'w-[100px]' : 'w-[160px]'}>
          <SelectValue>
            {compact ? currentLang.code.toUpperCase() : currentLang.nativeName}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {SUPPORTED_LANGUAGES.map(lang => (
            <SelectItem key={lang.code} value={lang.code}>
              <span className="flex items-center gap-2">
                <span>{lang.nativeName}</span>
                {!compact && (
                  <span className="text-muted-foreground text-xs">({lang.name})</span>
                )}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default LanguageSelector;