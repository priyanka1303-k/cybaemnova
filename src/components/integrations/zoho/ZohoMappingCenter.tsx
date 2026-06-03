import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useZohoMappings } from '@/hooks/useZohoMappings';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Link2, UserPlus, X, Sparkles, Search } from 'lucide-react';

const ZohoMappingCenter: React.FC = () => {
  const [tab, setTab] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [query, setQuery] = useState('');
  const { mappings, counts, linkMapping, createFromMapping, rejectMapping } = useZohoMappings(tab);
  const [overrideTarget, setOverrideTarget] = useState<Record<string, string>>({});

  const novaEmpQ = useQuery({
    queryKey: ['hr_employees_unlinked'],
    queryFn: async () => {
      const { data, error } = await supabase.from('hr_employees')
        .select('id, full_name, email, phone, employee_code, zoho_employee_id')
        .order('full_name', { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  const filtered = useMemo(() => {
    if (!query) return mappings;
    const q = query.toLowerCase();
    return mappings.filter(m =>
      (m.zoho_full_name || '').toLowerCase().includes(q) ||
      (m.zoho_email || '').toLowerCase().includes(q) ||
      (m.zoho_employee_code || '').toLowerCase().includes(q) ||
      (m.zoho_employee_id || '').toLowerCase().includes(q)
    );
  }, [mappings, query]);

  const unlinked = (novaEmpQ.data || []).filter((e: any) => !e.zoho_employee_id);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <CardTitle className="text-sm">Employee Mapping Center</CardTitle>
            <div className="flex items-center gap-2">
              <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
                <TabsList className="h-8">
                  <TabsTrigger value="pending" className="text-xs">Pending ({counts.pending})</TabsTrigger>
                  <TabsTrigger value="approved" className="text-xs">Approved ({counts.approved})</TabsTrigger>
                  <TabsTrigger value="rejected" className="text-xs">Rejected ({counts.rejected})</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="relative">
                <Search className="h-3.5 w-3.5 absolute left-2 top-2.5 text-muted-foreground" />
                <Input placeholder="Search Zoho employee…" value={query} onChange={(e) => setQuery(e.target.value)} className="h-8 pl-7 w-56" />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {filtered.length === 0 ? (
            <div className="text-sm text-muted-foreground py-12 text-center">
              {tab === 'pending' ? 'No pending mappings — all Zoho employees are linked.' : `No ${tab} mappings.`}
            </div>
          ) : filtered.map(m => {
            const suggested = (novaEmpQ.data || []).find((e: any) => e.id === m.suggested_employee_id) as any;
            const target = overrideTarget[m.id] || m.suggested_employee_id || '';
            return (
              <div key={m.id} className="border rounded-md p-3 grid grid-cols-1 lg:grid-cols-2 gap-3 bg-card">
                {/* Zoho side */}
                <div className="space-y-1">
                  <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Zoho People</div>
                  <div className="font-medium">{m.zoho_full_name || '(no name)'}</div>
                  <div className="text-xs text-muted-foreground">
                    {m.zoho_employee_code && <span className="mr-3">Code: {m.zoho_employee_code}</span>}
                    {m.zoho_email && <span className="mr-3">{m.zoho_email}</span>}
                    {m.zoho_phone && <span>{m.zoho_phone}</span>}
                  </div>
                  <div className="text-[10px] text-muted-foreground">Zoho ID: {m.zoho_employee_id}</div>
                </div>

                {/* Nova side / actions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Nova Employee</div>
                    {m.match_method && (
                      <Badge variant="secondary" className="text-[10px] gap-1">
                        <Sparkles className="h-3 w-3" />
                        {m.match_method} · {Math.round((m.confidence || 0) * 100)}%
                      </Badge>
                    )}
                  </div>

                  {tab === 'pending' ? (
                    <>
                      <Select value={target} onValueChange={(v) => setOverrideTarget(s => ({ ...s, [m.id]: v }))}>
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder={suggested ? `Suggested: ${suggested.full_name}` : 'Pick a Nova employee…'} />
                        </SelectTrigger>
                        <SelectContent className="max-h-72">
                          {unlinked.map((e: any) => (
                            <SelectItem key={e.id} value={e.id} className="text-xs">
                              {e.full_name} {e.email ? `· ${e.email}` : ''} {e.employee_code ? `· ${e.employee_code}` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button size="sm" className="h-7" disabled={!target || linkMapping.isPending}
                          onClick={() => linkMapping.mutate({ mappingId: m.id, novaEmployeeId: target })}>
                          <Link2 className="h-3 w-3 mr-1" /> Link existing
                        </Button>
                        <Button size="sm" variant="outline" className="h-7" disabled={createFromMapping.isPending}
                          onClick={() => createFromMapping.mutate(m.id)}>
                          <UserPlus className="h-3 w-3 mr-1" /> Create new in Nova
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7" disabled={rejectMapping.isPending}
                          onClick={() => rejectMapping.mutate(m.id)}>
                          <X className="h-3 w-3 mr-1" /> Ignore
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-muted-foreground">
                      {suggested ? `Linked to ${suggested.full_name}` : (m.status === 'rejected' ? 'Rejected' : 'Created in Nova')}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
};

export default ZohoMappingCenter;
