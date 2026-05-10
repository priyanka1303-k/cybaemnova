import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LogIn, LogOut, ArrowUpRight, Wifi, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/m/hooks/useOnlineStatus';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTenantFilter } from '@/hooks/useTenantFilter';

const getPos = () => new Promise<GeolocationPosition>((res, rej) =>
  navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true, timeout: 10000 }));

export default function MMe() {
  const { user, signOut } = useAuth();
  const { online, pending } = useOnlineStatus();
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();
  const nav = useNavigate();
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: att } = useQuery({
    queryKey: ['m', 'attendance', user?.id, today],
    queryFn: async () => {
      const { data } = await supabase.from('technician_attendance').select('*').eq('user_id', user!.id).eq('attendance_date', today).maybeSingle();
      return data;
    },
    enabled: !!user,
  });

  const punch = async (kind: 'in' | 'out') => {
    if (!user || !tenantId) return;
    try {
      const p = await getPos();
      if (kind === 'in') {
        await supabase.from('technician_attendance').upsert({
          user_id: user.id, tenant_id: tenantId, attendance_date: today,
          check_in_at: new Date().toISOString(), check_in_lat: p.coords.latitude, check_in_lng: p.coords.longitude,
        } as any, { onConflict: 'user_id,attendance_date' });
      } else {
        const checkOut = new Date();
        const minutes = att?.check_in_at ? Math.round((checkOut.getTime() - new Date(att.check_in_at).getTime()) / 60000) : null;
        await supabase.from('technician_attendance').update({
          check_out_at: checkOut.toISOString(), check_out_lat: p.coords.latitude, check_out_lng: p.coords.longitude,
          work_minutes: minutes,
        }).eq('user_id', user.id).eq('attendance_date', today);
      }
      qc.invalidateQueries({ queryKey: ['m', 'attendance'] });
      toast({ title: kind === 'in' ? 'Checked in' : 'Checked out' });
    } catch (e: any) { toast({ title: 'Error', description: e.message, variant: 'destructive' }); }
  };

  return (
    <div className="p-4 space-y-4">
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <div className="size-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 grid place-items-center text-white font-bold">
            {user?.email?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold truncate">{user?.email}</div>
            <div className="text-xs text-muted-foreground">Technician</div>
          </div>
        </div>
      </Card>

      <Card className="p-4 space-y-3">
        <div className="text-xs font-medium text-muted-foreground">Today's attendance</div>
        <div className="flex items-center justify-between text-sm">
          <span>Check-in</span><span className="font-medium">{att?.check_in_at ? new Date(att.check_in_at).toLocaleTimeString() : '—'}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span>Check-out</span><span className="font-medium">{att?.check_out_at ? new Date(att.check_out_at).toLocaleTimeString() : '—'}</span>
        </div>
        {!att?.check_in_at && <Button size="lg" onClick={() => punch('in')} className="w-full"><LogIn className="size-4 mr-2"/>Check in</Button>}
        {att?.check_in_at && !att?.check_out_at && <Button size="lg" variant="outline" onClick={() => punch('out')} className="w-full"><LogOut className="size-4 mr-2"/>Check out</Button>}
      </Card>

      <Card className="p-4 space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2">{online ? <Wifi className="size-4 text-emerald-500"/> : <WifiOff className="size-4 text-amber-500"/>} Connection</span>
          <span>{online ? 'Online' : 'Offline'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Pending sync</span><span>{pending}</span>
        </div>
      </Card>

      <Button variant="outline" className="w-full" onClick={() => nav('/m/kb')}>Knowledge base <ArrowUpRight className="size-4 ml-1"/></Button>
      <Button variant="outline" className="w-full" onClick={() => nav('/m/alerts')}>Monitoring alerts <ArrowUpRight className="size-4 ml-1"/></Button>
      <Button variant="outline" className="w-full" onClick={() => nav('/m/biometric')}>Biometric quick unlock <ArrowUpRight className="size-4 ml-1"/></Button>
      <Button variant="outline" className="w-full" onClick={() => nav('/m/push')}>Push notifications <ArrowUpRight className="size-4 ml-1"/></Button>
      <Button variant="outline" className="w-full" onClick={() => nav('/dashboard')}>Switch to desktop view</Button>
      <Button variant="ghost" className="w-full text-destructive" onClick={() => signOut()}>Sign out</Button>
    </div>
  );
}
