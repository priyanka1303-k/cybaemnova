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
      <div className="px-3 py-1.5 rounded-md bg-muted/40 border border-border/40 text-xs text-muted-foreground">
        Loading email accounts...
      </div>
    );
  }

  if (allAccounts.length === 0) {
    return (
      <div className="px-3 py-1.5 rounded-md bg-muted/40 border border-border/40 text-xs text-muted-foreground flex items-center gap-2">
        <Mail className="h-3.5 w-3.5" />
        No email accounts configured. Go to Settings → Integrations to add one.
      </div>
    );
  }

  if (allAccounts.length === 1) {
    const acct = allAccounts[0];
    return (
      <div className="px-3 py-1.5 rounded-md bg-muted/40 border border-border/40 text-xs text-muted-foreground flex items-center gap-2">
        <span>{providerIcon(acct.provider)}</span>
        <span>{acct.displayName} &lt;{acct.email}&gt;</span>
      </div>
    );
  }

  return (
    <Select value={value} onValueChange={(val) => {
      const acct = allAccounts.find(a => a.id === val);
      if (acct) onChange(val, acct);
    }}>
      <SelectTrigger className="h-8 text-xs">
        <SelectValue placeholder="Select sender..." />
      </SelectTrigger>
      <SelectContent>
        {allAccounts.map((acct) => (
          <SelectItem key={acct.id} value={acct.id} className="text-xs">
            <div className="flex items-center gap-2">
              <span>{providerIcon(acct.provider)}</span>
              <span className="font-medium">{acct.displayName}</span>
              <span className="text-muted-foreground">&lt;{acct.email}&gt;</span>
              {acct.isDefault && (
                <Badge variant="secondary" className="text-[9px] h-4 gap-0.5 px-1 font-normal">
                  <Star className="h-2.5 w-2.5" /> Default
                </Badge>
              )}
              {acct.isShared && (
                <Badge variant="outline" className="text-[9px] h-4 px-1 font-normal gap-0.5">
                  <Users className="h-2.5 w-2.5" /> Shared
                </Badge>
              )}
              {acct.type === 'domain' && !acct.isShared && (
                <Badge variant="outline" className="text-[9px] h-4 px-1 font-normal gap-0.5">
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
