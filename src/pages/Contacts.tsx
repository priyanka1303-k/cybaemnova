import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Search, UserCircle2, Mail, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';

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

const Contacts: React.FC = () => {
  const { tenant } = useTenant();
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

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

  return (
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
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Contacts;
