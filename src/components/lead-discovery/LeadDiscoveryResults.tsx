import React, { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDiscoveryResults, useImportDiscovery, useRejectDiscovery, useTagDiscovery, type LdrSource, type LdrStatus, type LeadDiscoveryResult } from "@/hooks/useLeadDiscovery";
import { CheckCircle2, XCircle, Tag as TagIcon, Loader2, AlertTriangle } from "lucide-react";

export const LeadDiscoveryResults: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<LdrStatus | "all">("pending");
  const [sourceFilter, setSourceFilter] = useState<LdrSource | "all">("all");
  const [scoreFilter, setScoreFilter] = useState<"all" | "high" | "medium" | "low">("all");
  const [industryFilter, setIndustryFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [tagInput, setTagInput] = useState("");

  const { data: rows = [], isLoading } = useDiscoveryResults({
    status: statusFilter === "all" ? undefined : statusFilter,
    source: sourceFilter === "all" ? undefined : sourceFilter,
  });

  const importMut = useImportDiscovery();
  const rejectMut = useRejectDiscovery();
  const tagMut = useTagDiscovery();

  const industries = useMemo(() => {
    const s = new Set<string>();
    rows.forEach(r => { if (r.industry) s.add(r.industry); });
    return Array.from(s).sort();
  }, [rows]);

  const filtered = useMemo(() => {
    return rows.filter(r => {
      if (industryFilter !== "all" && r.industry !== industryFilter) return false;
      if (scoreFilter === "high" && r.lead_score < 75) return false;
      if (scoreFilter === "medium" && (r.lead_score < 50 || r.lead_score >= 75)) return false;
      if (scoreFilter === "low" && r.lead_score >= 50) return false;
      if (search.trim()) {
        const s = search.toLowerCase();
        if (!(
          r.company_name.toLowerCase().includes(s) ||
          r.email?.toLowerCase().includes(s) ||
          r.industry?.toLowerCase().includes(s) ||
          r.city?.toLowerCase().includes(s)
        )) return false;
      }
      return true;
    });
  }, [rows, search, industryFilter, scoreFilter]);

  const allSelected = filtered.length > 0 && filtered.every(r => selected.has(r.id));
  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(filtered.map(r => r.id)));
  };
  const toggleOne = (id: string) => {
    const n = new Set(selected);
    if (n.has(id)) n.delete(id); else n.add(id);
    setSelected(n);
  };

  const selectedIds = Array.from(selected);

  const doImport = () => {
    if (selectedIds.length === 0) return;
    importMut.mutate({ ids: selectedIds }, { onSuccess: () => setSelected(new Set()) });
  };
  const doReject = () => {
    if (selectedIds.length === 0) return;
    rejectMut.mutate({ ids: selectedIds }, { onSuccess: () => setSelected(new Set()) });
  };
  const doTag = () => {
    const tags = tagInput.split(",").map(t => t.trim()).filter(Boolean);
    if (selectedIds.length === 0 || tags.length === 0) return;
    tagMut.mutate({ ids: selectedIds, tags }, { onSuccess: () => setTagInput("") });
  };

  return (
    <Card className="min-w-0 p-3 space-y-3 overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <Input placeholder="Search company / email / city..." value={search} onChange={e => setSearch(e.target.value)} className="h-8 w-full sm:w-64" />
        <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
          <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="imported">Imported</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sourceFilter} onValueChange={(v: any) => setSourceFilter(v)}>
          <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sources</SelectItem>
            <SelectItem value="ai">AI</SelectItem>
            <SelectItem value="google_maps">Google Maps</SelectItem>
            <SelectItem value="firecrawl">Firecrawl</SelectItem>
            <SelectItem value="csv">CSV</SelectItem>
          </SelectContent>
        </Select>
        <Select value={scoreFilter} onValueChange={(v: any) => setScoreFilter(v)}>
          <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All scores</SelectItem>
            <SelectItem value="high">High (75+)</SelectItem>
            <SelectItem value="medium">Medium (50-74)</SelectItem>
            <SelectItem value="low">Low (&lt;50)</SelectItem>
          </SelectContent>
        </Select>
        <Select value={industryFilter} onValueChange={setIndustryFilter}>
          <SelectTrigger className="h-8 w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All industries</SelectItem>
            {industries.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex-1" />
        {selected.size > 0 && (
          <>
            <span className="text-xs text-muted-foreground">{selected.size} selected</span>
            <Input placeholder="Add tags (comma-separated)" value={tagInput} onChange={e => setTagInput(e.target.value)} className="h-8 w-48" />
            <Button size="sm" variant="outline" onClick={doTag} disabled={tagMut.isPending}>
              <TagIcon className="h-3.5 w-3.5 mr-1" />Tag
            </Button>
            <Button size="sm" variant="outline" onClick={doReject} disabled={rejectMut.isPending}>
              <XCircle className="h-3.5 w-3.5 mr-1" />Reject
            </Button>
            <Button size="sm" onClick={doImport} disabled={importMut.isPending}>
              {importMut.isPending ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5 mr-1" />}
              Import to Prospects
            </Button>
          </>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8"><Checkbox checked={allSelected} onCheckedChange={toggleAll} /></TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Industry</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            )}
            {!isLoading && filtered.length === 0 && (
              <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No discovery results yet. Run a search to get started.</TableCell></TableRow>
            )}
            {filtered.map(r => <Row key={r.id} r={r} selected={selected.has(r.id)} onToggle={() => toggleOne(r.id)} />)}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};

const Row: React.FC<{ r: LeadDiscoveryResult; selected: boolean; onToggle: () => void }> = ({ r, selected, onToggle }) => {
  const isDup = r.duplicate_status === "duplicate";
  return (
    <TableRow className={isDup ? "opacity-60" : ""}>
      <TableCell><Checkbox checked={selected} onCheckedChange={onToggle} /></TableCell>
      <TableCell>
        <div className="font-medium">{r.company_name}</div>
        {r.website && <a href={r.website} target="_blank" rel="noreferrer" className="text-[11px] text-primary hover:underline">{r.website.replace(/^https?:\/\//, "").slice(0, 30)}</a>}
      </TableCell>
      <TableCell>
        <div className="text-xs">{r.contact_name || "—"}</div>
        <div className="text-[11px] text-muted-foreground">{r.email || r.phone || ""}</div>
      </TableCell>
      <TableCell className="text-xs">{[r.city, r.country].filter(Boolean).join(", ") || "—"}</TableCell>
      <TableCell className="text-xs">{r.industry || "—"}</TableCell>
      <TableCell><Badge variant="outline" className="text-[10px] capitalize">{r.source.replace("_", " ")}</Badge></TableCell>
      <TableCell><ScoreBadge score={r.lead_score} /></TableCell>
      <TableCell>
        <div className="flex flex-wrap gap-1 max-w-[160px]">
          {(r.tags || []).slice(0, 3).map(t => <Badge key={t} variant="secondary" className="text-[10px] px-1.5 py-0">{t}</Badge>)}
        </div>
      </TableCell>
      <TableCell>
        {isDup ? (
          <Badge variant="outline" className="text-[10px] gap-1 text-amber-600 border-amber-300">
            <AlertTriangle className="h-3 w-3" />Duplicate
          </Badge>
        ) : r.status === "imported" ? (
          <Badge className="text-[10px] bg-emerald-500/15 text-emerald-700 border-emerald-300">Imported</Badge>
        ) : r.status === "rejected" ? (
          <Badge variant="outline" className="text-[10px] text-muted-foreground">Rejected</Badge>
        ) : (
          <Badge variant="outline" className="text-[10px]">Pending</Badge>
        )}
      </TableCell>
    </TableRow>
  );
};

const ScoreBadge: React.FC<{ score: number }> = ({ score }) => {
  const color = score >= 75 ? "bg-emerald-500/15 text-emerald-700 border-emerald-300 dark:text-emerald-400"
    : score >= 50 ? "bg-amber-500/15 text-amber-700 border-amber-300 dark:text-amber-400"
    : "bg-muted text-muted-foreground";
  return <Badge variant="outline" className={`text-[11px] font-semibold ${color}`}>{score}</Badge>;
};
