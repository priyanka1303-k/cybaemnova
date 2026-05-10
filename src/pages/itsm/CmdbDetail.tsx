import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Server } from 'lucide-react';
import ItsmPageShell from '@/components/itsm/ItsmPageShell';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCmdbItem, useCmdbRelationships, useCmdbItems } from '@/hooks/useCmdb';

const CmdbDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data: ci, isLoading } = useCmdbItem(id);
  const { data: rels = [] } = useCmdbRelationships(id);
  const { data: allItems = [] } = useCmdbItems();

  const itemMap = Object.fromEntries(allItems.map(i => [i.id, i.name]));
  const upstream = rels.filter(r => r.child_ci_id === id);
  const downstream = rels.filter(r => r.parent_ci_id === id);

  return (
    <ItsmPageShell
      title={ci?.name ?? 'Configuration Item'}
      description={ci?.description ?? undefined}
      icon={<Server className="h-6 w-6 text-primary" />}
      actions={<Button asChild variant="outline" size="sm"><Link to="/itsm/cmdb"><ArrowLeft className="h-4 w-4 mr-1.5" /> Back</Link></Button>}
    >
      {isLoading ? (
        <Card className="p-6 text-muted-foreground">Loading…</Card>
      ) : !ci ? (
        <Card className="p-6 text-muted-foreground">CI not found.</Card>
      ) : (
        <div className="grid md:grid-cols-3 gap-4">
          <Card className="p-4 md:col-span-1 space-y-2">
            <h3 className="font-semibold">Overview</h3>
            <div className="text-sm"><span className="text-muted-foreground">Type:</span> {ci.ci_type.replace('_', ' ')}</div>
            <div className="text-sm"><span className="text-muted-foreground">Environment:</span> <Badge variant="outline">{ci.environment}</Badge></div>
            <div className="text-sm"><span className="text-muted-foreground">Criticality:</span> {ci.criticality}</div>
            <div className="text-sm"><span className="text-muted-foreground">Lifecycle:</span> {ci.lifecycle_status}</div>
            <div className="text-sm"><span className="text-muted-foreground">Hostname:</span> {ci.hostname ?? '—'}</div>
            <div className="text-sm"><span className="text-muted-foreground">IP:</span> {ci.ip_address ?? '—'}</div>
            <div className="text-sm"><span className="text-muted-foreground">Vendor:</span> {ci.vendor ?? '—'}</div>
            <div className="text-sm"><span className="text-muted-foreground">Location:</span> {ci.location ?? '—'}</div>
          </Card>

          <Card className="p-4 md:col-span-2 space-y-3">
            <h3 className="font-semibold">Dependencies</h3>
            <div>
              <div className="text-xs uppercase text-muted-foreground mb-1">Depends on (upstream)</div>
              {upstream.length === 0 ? <div className="text-sm text-muted-foreground">None</div> : upstream.map(r => (
                <div key={r.id} className="text-sm flex items-center gap-2 py-1">
                  <Link to={`/itsm/cmdb/${r.parent_ci_id}`} className="hover:underline">{itemMap[r.parent_ci_id] ?? r.parent_ci_id}</Link>
                  <Badge variant="secondary" className="text-xs">{r.relationship_type}</Badge>
                </div>
              ))}
            </div>
            <div>
              <div className="text-xs uppercase text-muted-foreground mb-1">Used by (downstream)</div>
              {downstream.length === 0 ? <div className="text-sm text-muted-foreground">None</div> : downstream.map(r => (
                <div key={r.id} className="text-sm flex items-center gap-2 py-1">
                  <Link to={`/itsm/cmdb/${r.child_ci_id}`} className="hover:underline">{itemMap[r.child_ci_id] ?? r.child_ci_id}</Link>
                  <Badge variant="secondary" className="text-xs">{r.relationship_type}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </ItsmPageShell>
  );
};

export default CmdbDetail;
