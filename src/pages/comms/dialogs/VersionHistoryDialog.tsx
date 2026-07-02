import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { diffLines } from 'diff';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { History, RotateCcw, Save } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CampaignSnapshot {
  name: string;
  subject: string;
  preheader: string;
  from_name: string;
  blocks: any[];
  html: string;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  campaignId?: string | null;
  current: CampaignSnapshot;
  onRestore: (snapshot: CampaignSnapshot) => void;
}

interface VersionRow {
  id: string;
  version_number: number;
  name: string;
  subject: string | null;
  preheader: string | null;
  from_name: string | null;
  blocks: any;
  html: string | null;
  note: string | null;
  created_at: string;
  created_by: string | null;
}

export default function VersionHistoryDialog({ open, onOpenChange, campaignId, current, onRestore }: Props) {
  const { tenant } = useTenant();
  const { user } = useAuth();

  const [versions, setVersions] = useState<VersionRow[]>([]);
  const [note, setNote] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!tenant?.id) return;
    setLoading(true);
    try {
      let q = supabase
        .from('email_campaign_versions')
        .select('*')
        .eq('tenant_id', tenant.id)
        .order('created_at', { ascending: false })
        .limit(50);
      if (campaignId) q = q.eq('campaign_id', campaignId);
      else q = q.is('campaign_id', null);
      const { data, error } = await q;
      if (error) throw error;
      setVersions((data || []) as any);
      if (data && data[0]) setSelectedId(data[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tenant?.id, campaignId]);

  const saveVersion = async () => {
    if (!tenant?.id) return toast.error('No active tenant');
    setSaving(true);
    try {
      const nextNumber = (versions[0]?.version_number || 0) + 1;
      const { data, error } = await supabase.from('email_campaign_versions').insert({
        tenant_id: tenant.id,
        campaign_id: campaignId || null,
        version_number: nextNumber,
        name: current.name,
        subject: current.subject,
        preheader: current.preheader,
        from_name: current.from_name,
        blocks: current.blocks as any,
        html: current.html,
        note: note || null,
        created_by: user?.id,
      }).select('*').single();
      if (error) throw error;
      toast.success(`Version v${nextNumber} saved`);
      setNote('');
      setVersions((v) => [data as any, ...v]);
      setSelectedId((data as any).id);
    } catch (e: any) {
      toast.error(e.message || 'Failed to save version');
    } finally {
      setSaving(false);
    }
  };

  const selected = versions.find((v) => v.id === selectedId) || null;

  const diff = useMemo(() => {
    if (!selected) return null;
    const oldHtml = selected.html || '';
    const newHtml = current.html || '';
    return diffLines(oldHtml, newHtml);
  }, [selected, current.html]);

  const restore = () => {
    if (!selected) return;
    const snap: CampaignSnapshot = {
      name: selected.name,
      subject: selected.subject || '',
      preheader: selected.preheader || '',
      from_name: selected.from_name || '',
      blocks: Array.isArray(selected.blocks) ? selected.blocks : [],
      html: selected.html || '',
    };
    onRestore(snap);
    toast.success(`Restored v${selected.version_number}`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><History className="h-4 w-4" />Version history</DialogTitle>
          <DialogDescription>
            Save a snapshot at any time and roll back if a change breaks the campaign.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <Textarea placeholder="Optional note describing this version…" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>
          <Button onClick={saveVersion} disabled={saving}>
            <Save className="h-3.5 w-3.5 mr-1.5" />{saving ? 'Saving…' : 'Save version'}
          </Button>
        </div>

        <div className="grid grid-cols-12 gap-3 min-h-[360px]">
          {/* Versions list */}
          <div className="col-span-4 border border-border rounded-md max-h-[420px] overflow-y-auto">
            {loading && <div className="p-3 text-xs text-muted-foreground">Loading…</div>}
            {!loading && versions.length === 0 && (
              <div className="p-3 text-xs text-muted-foreground">No versions yet. Save one above.</div>
            )}
            {versions.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelectedId(v.id)}
                className={cn(
                  'w-full text-left p-2.5 border-b border-border/40 last:border-0 hover:bg-muted/40 transition-colors',
                  selectedId === v.id && 'bg-primary/5 border-l-2 border-l-primary',
                )}
              >
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px]">v{v.version_number}</Badge>
                  <span className="text-xs font-medium truncate flex-1">{v.name}</span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5 truncate">{v.note || v.subject || '—'}</div>
                <div className="text-[10px] text-muted-foreground/80 mt-0.5">{new Date(v.created_at).toLocaleString()}</div>
              </button>
            ))}
          </div>

          {/* Diff */}
          <div className="col-span-8 border border-border rounded-md overflow-hidden flex flex-col">
            <div className="px-3 py-2 border-b border-border bg-muted/30 flex items-center justify-between">
              <span className="text-xs font-medium">
                {selected ? `v${selected.version_number} → current` : 'Select a version to compare'}
              </span>
              {selected && (
                <Button size="sm" variant="outline" onClick={restore}>
                  <RotateCcw className="h-3 w-3 mr-1.5" />Restore this version
                </Button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3 font-mono text-[11px] leading-relaxed max-h-[380px]">
              {diff ? (
                diff.map((part, i) => (
                  <div
                    key={i}
                    className={cn(
                      'whitespace-pre-wrap px-1',
                      part.added && 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
                      part.removed && 'bg-rose-500/15 text-rose-700 dark:text-rose-400',
                      !part.added && !part.removed && 'text-muted-foreground',
                    )}
                  >
                    {part.added ? '+ ' : part.removed ? '- ' : '  '}
                    {part.value}
                  </div>
                ))
              ) : (
                <div className="text-xs text-muted-foreground">No selection.</div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
