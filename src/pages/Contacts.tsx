import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Loader2, Search, UserCircle2, Mail, Phone, MoveRight, Users, Handshake, Store, Briefcase, ClipboardList, Crosshair, CheckSquare, CalendarDays, FolderKanban, Megaphone } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';


interface ContactRow {
  id: string;
  contact_name: string;
  role_title: string | null;
  email: string | null;
  mobile: string | null;
  is_primary: boolean | null;
  is_decision_maker: boolean | null;
  client_id: string;
  clients?: { business_name: string | null } | null;
}

type MoveTarget = 'lead' | 'deal' | 'customer' | 'vendor' | 'candidate' | 'visitor' | 'prospect' | 'task' | 'meeting' | 'project' | 'campaign';

const Contacts: React.FC = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [movingId, setMovingId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!tenant) return;
      setLoading(true);
      const { data } = await supabase
        .from('client_contacts')
        .select('id, contact_name, role_title, email, mobile, is_primary, is_decision_maker, client_id, clients(business_name)')
        .eq('tenant_id', tenant.id)
        .eq('is_active', true)
        .order('is_primary', { ascending: false })
        .limit(500);
      setRows((data as any) || []);
      setLoading(false);
    };
    load();
  }, [tenant]);

  const filtered = rows.filter(r => {
    if (!q) return true;
    const s = q.toLowerCase();
    return (
      r.contact_name?.toLowerCase().includes(s) ||
      r.email?.toLowerCase().includes(s) ||
      r.mobile?.toLowerCase().includes(s) ||
      r.clients?.business_name?.toLowerCase().includes(s)
    );
  });

  const handleMove = async (row: ContactRow, target: MoveTarget) => {
    if (!tenant || !user) return;
    setMovingId(row.id);
    try {
      const businessName = row.clients?.business_name || row.contact_name || 'Untitled';
      const tenantId = tenant.id;
      const userId = user.id;
      let goto: string | null = null;

      if (target === 'lead') {
        const { data, error } = await (supabase as any).from('leads').insert({
          tenant_id: tenantId,
          assigned_to: userId,
          created_by: userId,
          lead_source: 'custom_api',
          call_status: 'new',
          business_name: businessName,
          contact_person: row.contact_name,
          mobile: row.mobile || 'N/A',
          email: row.email,
          city: 'Unknown',
          remarks: `Created from contact ${row.contact_name}`,
        }).select('id').single();
        if (error) throw error;
        goto = `/leads`;
      } else if (target === 'deal') {
        const { data, error } = await (supabase as any).from('closures').insert({
          tenant_id: tenantId,
          assigned_to: userId,
          business_name: businessName,
          mobile: row.mobile || 'N/A',
          client_email: row.email,
          amount: 0,
          currency: 'INR',
          payment_status: 'pending',
          description: `Created from contact ${row.contact_name}`,
        }).select('id').single();
        if (error) throw error;
        goto = `/closures`;
      } else if (target === 'customer') {
        // Already linked to a client — just navigate
        goto = `/clients/${row.client_id}`;
      } else if (target === 'vendor') {
        const { error } = await (supabase as any).from('vendors').insert({
          tenant_id: tenantId,
          created_by: userId,
          vendor_name: businessName,
          email: row.email,
          phone: row.mobile,
        });
        if (error) throw error;
        goto = `/purchase`;
      } else if (target === 'candidate') {
        // ensure talent pool opening
        const { data: existing } = await (supabase as any)
          .from('job_openings').select('id')
          .eq('tenant_id', tenantId).eq('title', 'OCR Talent Pool').maybeSingle();
        let jobOpeningId = existing?.id;
        if (!jobOpeningId) {
          const { data: job, error: jErr } = await (supabase as any).from('job_openings').insert({
            tenant_id: tenantId, title: 'OCR Talent Pool', department: 'General',
            status: 'open', positions_count: 1, created_by: userId,
            description: 'Auto-created bucket for candidates moved from contacts.',
          }).select('id').single();
          if (jErr) throw jErr;
          jobOpeningId = job.id;
        }
        const { error } = await (supabase as any).from('hr_candidates').insert({
          tenant_id: tenantId,
          job_opening_id: jobOpeningId,
          full_name: row.contact_name,
          email: row.email,
          phone: row.mobile,
          source: 'contact_move',
          recruitment_status: 'application_received',
          created_by: userId,
        });
        if (error) throw error;
        goto = `/hr/candidates`;
      } else if (target === 'visitor') {
        const { error } = await (supabase as any).from('visitor_logs').insert({
          tenant_id: tenantId,
          visitor_name: row.contact_name,
          company_name: row.clients?.business_name || null,
          mobile: row.mobile,
          email: row.email,
          source: 'contact_move',
          created_by: userId,
        });
        if (error) throw error;
        goto = `/visitors`;
      } else if (target === 'prospect') {
        const { error } = await (supabase as any).from('prospects').insert({
          tenant_id: tenantId,
          created_by: userId,
          assigned_to: userId,
          company_name: row.clients?.business_name || row.contact_name,
          contact_person: row.contact_name,
          mobile: row.mobile,
          email: row.email,
          status: 'new',
          source: 'contact_move',
        });
        if (error) throw error;
        goto = `/prospect-intelligence`;
      } else if (target === 'task') {
        const { error } = await (supabase as any).from('tasks').insert({
          tenant_id: tenantId,
          created_by: userId,
          assigned_to: userId,
          title: `Follow up with ${row.contact_name}`,
          description: `Contact: ${row.contact_name} • ${row.email || ''} ${row.mobile || ''}`.trim(),
          status: 'pending',
          priority: 'medium',
          related_to_type: 'contact',
          related_to_id: row.id,
        });
        if (error) throw error;
        goto = `/tasks`;
      } else if (target === 'meeting') {
        const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
        const end = new Date(start.getTime() + 30 * 60 * 1000);
        const { error } = await (supabase as any).from('meetings').insert({
          tenant_id: tenantId,
          created_by: userId,
          organizer_id: userId,
          title: `Meeting with ${row.contact_name}`,
          start_time: start.toISOString(),
          end_time: end.toISOString(),
          status: 'scheduled',
          meeting_type: 'discovery',
        });
        if (error) throw error;
        goto = `/meetings`;
      } else if (target === 'project') {
        const { error } = await (supabase as any).from('projects').insert({
          tenant_id: tenantId,
          created_by: userId,
          project_name: `${row.clients?.business_name || row.contact_name} – Project`,
          client_id: row.client_id || null,
          status: 'planning',
        });
        if (error) throw error;
        goto = `/projects`;
      } else if (target === 'campaign') {
        const { error } = await (supabase as any).from('marketing_campaigns').insert({
          tenant_id: tenantId,
          created_by: userId,
          name: `Outreach – ${row.contact_name}`,
          channel: 'email',
          status: 'draft',
        });
        if (error) throw error;
        goto = `/marketing`;
      }


      toast.success(`Moved to ${target}`);
      if (goto) navigate(goto);
    } catch (e: any) {
      console.error('Move failed', e);
      toast.error(e?.message || 'Move failed');
    } finally {
      setMovingId(null);
    }
  };

  return (
    <MainLayout>
    <div className="p-6 space-y-4">

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2">
            <UserCircle2 className="h-6 w-6 text-primary" /> Contacts
          </h1>
          <p className="text-sm text-muted-foreground">All people linked to your client companies</p>
        </div>
        <div className="relative w-72">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input placeholder="Search contacts…" className="pl-9" value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{filtered.length} contact{filtered.length === 1 ? '' : 's'}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-sm">
              No contacts yet. Contacts captured from business cards or added under a client will appear here.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead>Tags</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.contact_name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{r.role_title || '—'}</TableCell>
                    <TableCell className="text-sm">
                      {r.client_id ? (
                        <Link to={`/clients/${r.client_id}`} className="text-primary hover:underline">
                          {r.clients?.business_name || 'View client'}
                        </Link>
                      ) : '—'}
                    </TableCell>
                    <TableCell className="text-sm">
                      {r.email ? (
                        <a href={`mailto:${r.email}`} className="flex items-center gap-1 hover:text-primary">
                          <Mail className="h-3 w-3" /> {r.email}
                        </a>
                      ) : '—'}
                    </TableCell>
                    <TableCell className="text-sm">
                      {r.mobile ? (
                        <a href={`tel:${r.mobile}`} className="flex items-center gap-1 hover:text-primary">
                          <Phone className="h-3 w-3" /> {r.mobile}
                        </a>
                      ) : '—'}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {r.is_primary && <Badge variant="secondary" className="text-xs">Primary</Badge>}
                        {r.is_decision_maker && <Badge className="text-xs">Decision Maker</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" disabled={movingId === r.id}>
                            {movingId === r.id ? (
                              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            ) : (
                              <MoveRight className="h-3 w-3 mr-1" />
                            )}
                            Move to
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuLabel>Convert into…</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleMove(r, 'lead')}>
                            <Users className="h-4 w-4 mr-2" /> Lead
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMove(r, 'deal')}>
                            <Handshake className="h-4 w-4 mr-2" /> Deal
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMove(r, 'customer')}>
                            <UserCircle2 className="h-4 w-4 mr-2" /> Customer (Sales)
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMove(r, 'vendor')}>
                            <Store className="h-4 w-4 mr-2" /> Vendor (Purchase)
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMove(r, 'candidate')}>
                            <Briefcase className="h-4 w-4 mr-2" /> Candidate (HR)
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMove(r, 'visitor')}>
                            <ClipboardList className="h-4 w-4 mr-2" /> Visitor
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleMove(r, 'prospect')}>
                            <Crosshair className="h-4 w-4 mr-2" /> Prospect
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMove(r, 'task')}>
                            <CheckSquare className="h-4 w-4 mr-2" /> Task
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMove(r, 'meeting')}>
                            <CalendarDays className="h-4 w-4 mr-2" /> Meeting
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMove(r, 'project')}>
                            <FolderKanban className="h-4 w-4 mr-2" /> Project
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMove(r, 'campaign')}>
                            <Megaphone className="h-4 w-4 mr-2" /> Campaign
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
    </MainLayout>
  );
};


export default Contacts;
