import { useEffect, useState } from 'react';
import { Settings as SettingsIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import {
  useDataCaptureSettings,
  useUpsertDataCaptureSettings,
  type DataCaptureSettings,
  type DocTypeKey,
} from '@/hooks/useDataCaptureSettings';

const DOC_TYPES: { key: DocTypeKey; label: string }[] = [
  { key: 'business_card', label: 'Business card' },
  { key: 'invoice', label: 'Invoice' },
  { key: 'resume', label: 'Resume' },
  { key: 'visitor_form', label: 'Visitor form' },
  { key: 'customer_form', label: 'Customer form' },
  { key: 'other', label: 'Other' },
];

interface Props { canEdit: boolean }

export default function DataCaptureSettingsDialog({ canEdit }: Props) {
  const { data: settings } = useDataCaptureSettings();
  const upsert = useUpsertDataCaptureSettings();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DataCaptureSettings | null>(null);

  useEffect(() => { if (settings) setDraft(settings); }, [settings, open]);

  const toggleDoc = (key: DocTypeKey, checked: boolean) => {
    if (!draft) return;
    const set = new Set(draft.enabled_doc_types);
    checked ? set.add(key) : set.delete(key);
    setDraft({ ...draft, enabled_doc_types: Array.from(set) as DocTypeKey[] });
  };

  const save = async () => {
    if (!draft) return;
    await upsert.mutateAsync({
      is_enabled: draft.is_enabled,
      monthly_quota: Number(draft.monthly_quota) || 0,
      auto_approve_threshold: Math.min(100, Math.max(0, Number(draft.auto_approve_threshold) || 0)),
      require_geo: draft.require_geo,
      enabled_doc_types: draft.enabled_doc_types,
    });
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <SettingsIcon className="h-4 w-4 mr-2" /> Tenant settings
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Smart Data Capture — Tenant settings</DialogTitle>
        </DialogHeader>

        {draft && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm">Feature enabled</Label>
                <p className="text-xs text-muted-foreground">Disable to block all OCR for this tenant.</p>
              </div>
              <Switch
                checked={draft.is_enabled}
                onCheckedChange={(v) => setDraft({ ...draft, is_enabled: v })}
                disabled={!canEdit}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-sm">Monthly OCR quota</Label>
                <Input
                  type="number" min={0} disabled={!canEdit}
                  value={draft.monthly_quota}
                  onChange={(e) => setDraft({ ...draft, monthly_quota: Number(e.target.value) })}
                />
                <p className="text-[11px] text-muted-foreground mt-1">0 = unlimited</p>
              </div>
              <div>
                <Label className="text-sm">Auto-approve ≥ (%)</Label>
                <Input
                  type="number" min={0} max={100} disabled={!canEdit}
                  value={draft.auto_approve_threshold}
                  onChange={(e) => setDraft({ ...draft, auto_approve_threshold: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm">Require location capture</Label>
                <p className="text-xs text-muted-foreground">Force GPS tag on every upload.</p>
              </div>
              <Switch
                checked={draft.require_geo}
                onCheckedChange={(v) => setDraft({ ...draft, require_geo: v })}
                disabled={!canEdit}
              />
            </div>

            <div>
              <Label className="text-sm mb-2 block">Enabled document types</Label>
              <div className="grid grid-cols-2 gap-2">
                {DOC_TYPES.map((d) => (
                  <label key={d.key} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={draft.enabled_doc_types.includes(d.key)}
                      onCheckedChange={(v) => toggleDoc(d.key, !!v)}
                      disabled={!canEdit}
                    />
                    {d.label}
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
          {canEdit && (
            <Button onClick={save} disabled={upsert.isPending}>
              {upsert.isPending ? 'Saving…' : 'Save'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
