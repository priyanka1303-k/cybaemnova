import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Globe } from 'lucide-react';
import { CountryPricing } from '@/hooks/useCountryPricing';

interface CountrySelectorProps {
  countries: CountryPricing[];
  selected: string;
  onSelect: (code: string) => void;
}

const FLAG_MAP: Record<string, string> = {
  IN: '🇮🇳', US: '🇺🇸', GB: '🇬🇧', AE: '🇦🇪', EU: '🇪🇺',
  AU: '🇦🇺', SG: '🇸🇬', CA: '🇨🇦', DE: '🇩🇪', FR: '🇫🇷',
  JP: '🇯🇵', BR: '🇧🇷', ZA: '🇿🇦', NZ: '🇳🇿', MY: '🇲🇾',
};

const CountrySelector: React.FC<CountrySelectorProps> = ({ countries, selected, onSelect }) => {
  return (
    <div className="flex items-center gap-2">
      <Globe className="h-4 w-4 text-muted-foreground" />
      <Select value={selected} onValueChange={onSelect}>
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Select country" />
        </SelectTrigger>
        <SelectContent>
          {countries.map(c => (
            <SelectItem key={c.country_code} value={c.country_code}>
              <span className="flex items-center gap-2">
                <span>{FLAG_MAP[c.country_code] || '🌍'}</span>
                <span>{c.country_name}</span>
                <span className="text-muted-foreground text-xs">({c.currency})</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default CountrySelector;
