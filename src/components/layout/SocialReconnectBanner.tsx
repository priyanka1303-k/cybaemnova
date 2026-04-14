import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useSocialAccounts } from '@/hooks/useDigitalMarketing';

const SocialReconnectBanner: React.FC = () => {
  const { reconnectRequired } = useSocialAccounts();
  const navigate = useNavigate();

  if (!reconnectRequired || reconnectRequired.length === 0) return null;

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2 bg-yellow-500/10 border-b border-yellow-400/30 text-sm">
      <div className="flex items-center gap-2 text-yellow-700 dark:text-yellow-300">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span className="font-medium">
          ⚠️ {reconnectRequired.length} social account{reconnectRequired.length > 1 ? 's' : ''} need{reconnectRequired.length === 1 ? 's' : ''} reconnection
        </span>
        <span className="text-yellow-600/70 dark:text-yellow-400/70 hidden sm:inline">
          — {reconnectRequired.map((a: any) => a.account_name).join(', ')}
        </span>
      </div>
      <Button
        size="sm"
        variant="outline"
        className="gap-1.5 text-xs border-yellow-400/50 text-yellow-700 dark:text-yellow-300 hover:bg-yellow-500/20 shrink-0"
        onClick={() => navigate('/marketing/digital')}
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Reconnect Now
      </Button>
    </div>
  );
};

export default SocialReconnectBanner;
