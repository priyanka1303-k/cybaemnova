import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Mail, Star, Users, User } from 'lucide-react';
import { EmailAccount, useAllEmailAccounts } from '@/hooks/useAllEmailAccounts';

interface FromEmailSelectorProps {
  value: string;
  onChange: (accountId: string, account: EmailAccount) => void;
}

const providerIcon = (provider: string) => {
  if (provider === 'google') return '🔴';
  if (provider === 'microsoft') return '🔵';
  if (provider === 'domain') return '🌐';
  return '📧';
};

const FromEmailSelector: React.FC<FromEmailSelectorProps> = ({ value, onChange }) => {
  const { allAccounts, isLoading } = useAllEmailAccounts();

  if (isLoading) {
    return (
      <div className="h-8 flex items-center text-xs text-muted-foreground animate-pulse">
        Loading accounts…
      </div>
    );
  }

  if (allAccounts.length === 0) {
    return (
      <div className="h-8 flex items-center gap-2 text-xs text-muted-foreground">
        <Mail className="h-3.5 w-3.5" />
        No email accounts configured
      </div>
    );
  }

  if (allAccounts.length === 1) {
    const acct = allAccounts[0];
    return (
      <div className="h-8 flex items-center gap-2 text-sm text-foreground">
        <span className="font-medium truncate">{acct.displayName}</span>
        <span className="text-muted-foreground text-xs truncate">&lt;{acct.email}&gt;</span>
        {acct.isDefault && (
          <Badge variant="secondary" className="text-[9px] h-4 gap-0.5 px-1.5 font-normal shrink-0">
            <Star className="h-2.5 w-2.5" /> Default
          </Badge>
        )}
      </div>
    );
  }

  return (
    <Select value={value} onValueChange={(val) => {
      const acct = allAccounts.find(a => a.id === val);
      if (acct) onChange(val, acct);
    }}>
      <SelectTrigger className="h-8 text-sm border-0 shadow-none focus:ring-0 px-0 bg-transparent hover:bg-transparent">
        <SelectValue placeholder="Select sender…" />
      </SelectTrigger>
      <SelectContent className="min-w-[320px]">
        {allAccounts.map((acct) => (
          <SelectItem key={acct.id} value={acct.id} className="text-sm py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-sm">{providerIcon(acct.provider)}</span>
              <span className="font-medium">{acct.displayName}</span>
              <span className="text-muted-foreground text-xs">&lt;{acct.email}&gt;</span>
              {acct.isDefault && (
                <Badge variant="secondary" className="text-[9px] h-4 gap-0.5 px-1.5 font-normal ml-auto shrink-0">
                  <Star className="h-2.5 w-2.5" /> Default
                </Badge>
              )}
              {acct.isShared && (
                <Badge variant="outline" className="text-[9px] h-4 px-1.5 font-normal gap-0.5 shrink-0">
                  <Users className="h-2.5 w-2.5" /> Shared
                </Badge>
              )}
              {acct.type === 'domain' && !acct.isShared && (
                <Badge variant="outline" className="text-[9px] h-4 px-1.5 font-normal gap-0.5 shrink-0">
                  <User className="h-2.5 w-2.5" /> Personal
                </Badge>
              )}
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default FromEmailSelector;
