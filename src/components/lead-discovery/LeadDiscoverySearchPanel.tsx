import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRunDiscovery } from "@/hooks/useLeadDiscovery";
import { Sparkles, Globe, MapPin, Upload, Search, Loader2 } from "lucide-react";

export const LeadDiscoverySearchPanel: React.FC = () => {
  const run = useRunDiscovery();
  const [tab, setTab] = useState<"ai" | "google_maps" | "firecrawl" | "csv">("ai");
  const [industry, setIndustry] = useState("IT Services");
  const [country, setCountry] = useState("India");
  const [city, setCity] = useState("Mumbai");
  const [companySize, setCompanySize] = useState("50-200");
  const [keywords, setKeywords] = useState("");
  const [count, setCount] = useState(10);
  const [firecrawlUrl, setFirecrawlUrl] = useState("");
  const [csvFile, setCsvFile] = useState<File | null>(null);

  const submit = async () => {
    if (tab === "csv") {
      if (!csvFile) return;
      const text = await csvFile.text();
      const rows = parseCsv(text);
      run.mutate({ source: "csv", rows });
      return;
    }
    run.mutate({
      source: tab,
      industry, country, city, companySize, keywords, count,
      url: tab === "firecrawl" ? firecrawlUrl || undefined : undefined,
    });
  };

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Search className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-semibold">Lead Discovery Search</h2>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="ai" className="text-xs gap-1"><Sparkles className="h-3 w-3" />AI</TabsTrigger>
          <TabsTrigger value="google_maps" className="text-xs gap-1"><MapPin className="h-3 w-3" />Maps</TabsTrigger>
          <TabsTrigger value="firecrawl" className="text-xs gap-1"><Globe className="h-3 w-3" />Web</TabsTrigger>
          <TabsTrigger value="csv" className="text-xs gap-1"><Upload className="h-3 w-3" />CSV</TabsTrigger>
        </TabsList>

        <TabsContent value="ai" className="space-y-3 pt-3">
          <CommonFilters {...{ industry, setIndustry, country, setCountry, city, setCity, companySize, setCompanySize, keywords, setKeywords, count, setCount }} />
        </TabsContent>

        <TabsContent value="google_maps" className="space-y-3 pt-3">
          <p className="text-xs text-muted-foreground">Searches real local businesses via Google Places. Requires GOOGLE_PLACES_API_KEY.</p>
          <CommonFilters {...{ industry, setIndustry, country, setCountry, city, setCity, companySize, setCompanySize, keywords, setKeywords, count, setCount }} hideSize hideKeywords />
        </TabsContent>

        <TabsContent value="firecrawl" className="space-y-3 pt-3">
          <p className="text-xs text-muted-foreground">Scrape a single website OR search the web. Requires Firecrawl connector.</p>
          <div>
            <Label className="text-xs">Website URL (optional — leave blank to search)</Label>
            <Input className="h-8" placeholder="https://example.com" value={firecrawlUrl} onChange={(e) => setFirecrawlUrl(e.target.value)} />
          </div>
          <CommonFilters {...{ industry, setIndustry, country, setCountry, city, setCity, companySize, setCompanySize, keywords, setKeywords, count, setCount }} hideSize />
        </TabsContent>

        <TabsContent value="csv" className="space-y-3 pt-3">
          <p className="text-xs text-muted-foreground">Headers we recognize: company, name, email, phone, website, industry, city, country, size.</p>
          <Input type="file" accept=".csv" onChange={(e) => setCsvFile(e.target.files?.[0] || null)} className="h-8" />
          {csvFile && <p className="text-xs text-muted-foreground">{csvFile.name}</p>}
        </TabsContent>
      </Tabs>

      <Button onClick={submit} disabled={run.isPending} className="w-full">
        {run.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Search className="h-4 w-4 mr-2" />}
        {run.isPending ? "Searching..." : "Discover Leads"}
      </Button>
    </Card>
  );
};

const CommonFilters: React.FC<any> = ({ industry, setIndustry, country, setCountry, city, setCity, companySize, setCompanySize, keywords, setKeywords, count, setCount, hideSize, hideKeywords }) => (
  <>
    <div className="grid grid-cols-2 gap-2">
      <div>
        <Label className="text-xs">Industry</Label>
        <Input className="h-8" value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="IT, Healthcare..." />
      </div>
      <div>
        <Label className="text-xs">Country</Label>
        <Input className="h-8" value={country} onChange={(e) => setCountry(e.target.value)} />
      </div>
      <div>
        <Label className="text-xs">City</Label>
        <Input className="h-8" value={city} onChange={(e) => setCity(e.target.value)} />
      </div>
      {!hideSize && (
        <div>
          <Label className="text-xs">Company size</Label>
          <Select value={companySize} onValueChange={setCompanySize}>
            <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="1-10">1-10</SelectItem>
              <SelectItem value="11-50">11-50</SelectItem>
              <SelectItem value="50-200">50-200</SelectItem>
              <SelectItem value="200-500">200-500</SelectItem>
              <SelectItem value="500+">500+</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
    {!hideKeywords && (
      <div>
        <Label className="text-xs">Keywords / intent</Label>
        <Input className="h-8" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder='e.g. "looking for marketing agency"' />
      </div>
    )}
    <div>
      <Label className="text-xs">Result count</Label>
      <Input type="number" min={1} max={20} className="h-8" value={count} onChange={(e) => setCount(Number(e.target.value))} />
    </div>
  </>
);

function parseCsv(text: string): Array<Record<string, string>> {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
  return lines.slice(1).map(line => {
    const cells: string[] = [];
    let cur = ""; let inQ = false;
    for (const ch of line) {
      if (ch === '"') inQ = !inQ;
      else if (ch === "," && !inQ) { cells.push(cur); cur = ""; }
      else cur += ch;
    }
    cells.push(cur);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = (cells[i] || "").trim().replace(/^"|"$/g, ""); });
    return row;
  });
}
