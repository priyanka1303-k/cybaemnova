import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Home, Ticket, MapPin, ScanLine, User, WifiOff, RefreshCw, Bell, Bot, Sun, Moon } from 'lucide-react';
import { useOnlineStatus } from '@/m/hooks/useOnlineStatus';
import { Button } from '@/components/ui/button';
import { useEffect } from 'react';
import { startSyncEngine } from '@/m/offline/syncQueue';
import { useIdleTimeout } from '@/m/hooks/useIdleTimeout';
import { IdleLockOverlay } from '@/m/components/IdleLockOverlay';
import { useThemeToggle } from '@/m/hooks/useThemeToggle';
import { registerDevice } from '@/m/lib/device';
import { logMobileAudit } from '@/m/lib/audit';
import { useResolvedBrand } from '@/contexts/BrandContext';

const tabs = [
  { to: '/m/dashboard', icon: Home, label: 'Home' },
  { to: '/m/tickets', icon: Ticket, label: 'Tickets' },
  { to: '/m/scan', icon: ScanLine, label: 'Scan' },
  { to: '/m/visits', icon: MapPin, label: 'Visits' },
  { to: '/m/me', icon: User, label: 'Me' },
];

export default function MobileShell() {
  const { online, pending } = useOnlineStatus();
  const nav = useNavigate();
  const { locked, unlock } = useIdleTimeout(10 * 60 * 1000);
  const { theme, toggle } = useThemeToggle();
  const { brand } = useResolvedBrand();

  useEffect(() => {
    startSyncEngine();
    registerDevice();
    logMobileAudit({ action: 'auth.mobile_session_start' });
  }, []);

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col max-w-[640px] mx-auto brand-scope">
      <header
        className="sticky top-0 z-40 text-white px-4 py-3 flex items-center gap-3 shadow-lg"
        style={{
          background: brand
            ? `linear-gradient(135deg, ${brand.primary_color}, ${brand.secondary_color})`
            : undefined,
        }}
      >
        {brand?.logo_url ? (
          <img src={brand.logo_url} alt="" className="size-8 rounded-lg bg-white/20 p-1 object-contain" />
        ) : (
          <div className="size-8 rounded-lg bg-white/20 grid place-items-center font-bold">{brand?.name?.[0] || 'T'}</div>
        )}
        <div className="flex-1">
          <div className="text-sm font-semibold leading-tight">{brand?.name || 'Technician'}</div>
          <div className="text-[11px] opacity-80 leading-tight">
            {online ? 'Online' : 'Offline'} {pending > 0 && `· ${pending} pending`}
          </div>
        </div>
        <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 h-9 w-9" onClick={toggle} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun className="size-5"/> : <Moon className="size-5"/>}
        </Button>
        <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 h-9 w-9" onClick={() => nav('/m/approvals')}>
          <Bell className="size-5"/>
        </Button>
        <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 h-9 w-9" onClick={() => nav('/m/chat')}>
          <Bot className="size-5"/>
        </Button>
      </header>

      {!online && (
        <div className="bg-amber-100 text-amber-900 text-xs px-4 py-1.5 flex items-center gap-2">
          <WifiOff className="size-3.5"/> Offline — changes will sync automatically
        </div>
      )}
      {online && pending > 0 && (
        <div className="bg-indigo-50 text-indigo-900 text-xs px-4 py-1.5 flex items-center gap-2">
          <RefreshCw className="size-3.5 animate-spin"/> Syncing {pending} change{pending > 1 ? 's' : ''}…
        </div>
      )}

      <main className="flex-1 pb-20"><Outlet/></main>

      <nav className="fixed bottom-0 left-0 right-0 bg-background border-t border-border max-w-[640px] mx-auto z-40">
        <div className="grid grid-cols-5">
          {tabs.map((t) => (
            <NavLink key={t.to} to={t.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2.5 text-[10.5px] font-medium transition-colors
                ${isActive ? 'text-primary' : 'text-muted-foreground'}`}
            >
              <t.icon className="size-5"/> {t.label}
            </NavLink>
          ))}
        </div>
      </nav>

      {locked && <IdleLockOverlay onUnlock={unlock}/>}
    </div>
  );
}
