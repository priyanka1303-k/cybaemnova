import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Sparkles, Wand2, Loader2, Download, ImageIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { PLATFORM_PRESETS, ASSET_TYPES, STYLE_OPTIONS, LANGUAGES } from './platformPresets';
import { useBrandKits } from './useStudioData';
import { useQueryClient } from '@tanstack/react-query';

const StudioGenerator: React.FC = () => {
  const qc = useQueryClient();
  const { data: brandKits = [] } = useBrandKits();
  const [prompt, setPrompt] = useState('');
  const [enrichedPrompt, setEnrichedPrompt] = useState('');
  const [assetType, setAssetType] = useState('Social Media Post');
  const [presetId, setPresetId] = useState('instagram_square');
  const [businessType, setBusinessType] = useState('');
  const [industry, setIndustry] = useState('');
  const [audience, setAudience] = useState('');
  const [style, setStyle] = useState('Modern & Minimal');
  const [language, setLanguage] = useState('en');
  const [brandKitId, setBrandKitId] = useState<string>('');
  const [variants, setVariants] = useState(2);
  const [model, setModel] = useState('google/gemini-3.1-flash-image-preview');
  const [enriching, setEnriching] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [results, setResults] = useState<string[]>([]);

  const preset = PLATFORM_PRESETS.find((p) => p.id === presetId)!;

  const enhance = async () => {
    if (!prompt.trim()) {
      toast.error('Enter a topic first');
      return;
    }
    setEnriching(true);
    try {
      const { data, error } = await supabase.functions.invoke('marketing-studio-suggest-prompt', {
        body: { topic: prompt, businessType, platform: preset.category, industry, style, language },
      });
      if (error) throw error;
      if ((data as any)?.prompt) {
        setEnrichedPrompt((data as any).prompt);
        toast.success('Prompt enhanced');
      }
    } catch (e: any) {
      toast.error(e.message || 'Failed to enhance');
    } finally {
      setEnriching(false);
    }
  };

  const generate = async () => {
    if (!prompt.trim()) {
      toast.error('Enter a prompt');
      return;
    }
    setGenerating(true);
    setResults([]);
    try {
      const { data, error } = await supabase.functions.invoke('marketing-studio-generate-image', {
        body: {
          prompt,
          enrichedPrompt: enrichedPrompt || undefined,
          assetType,
          platform: preset.category,
          width: preset.width,
          height: preset.height,
          brandKitId: brandKitId || undefined,
          businessType,
          industry,
          targetAudience: audience,
          style,
          language,
          variants,
          model,
          title: prompt.slice(0, 60),
        },
      });
      if (error) throw error;
      const urls = (data as any)?.urls ?? [];
      setResults(urls);
      qc.invalidateQueries({ queryKey: ['marketing-assets'] });
      toast.success(`Generated ${urls.length} creative${urls.length > 1 ? 's' : ''}`);
    } catch (e: any) {
      toast.error(e.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
      <Card className="p-5 space-y-4 h-fit">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <h2 className="text-base font-semibold">AI Image Studio</h2>
        </div>

        <div className="space-y-2">
          <Label>Prompt *</Label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Promote our CRM software for SMBs"
            rows={3}
          />
          <Button variant="outline" size="sm" onClick={enhance} disabled={enriching} className="w-full">
            {enriching ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <Wand2 className="h-3.5 w-3.5 mr-1.5" />}
            Smart Enhance Prompt
          </Button>
          {enrichedPrompt && (
            <div className="rounded-md bg-muted/50 p-2.5 text-xs text-muted-foreground border">
              <div className="font-medium text-foreground mb-1">Enhanced prompt</div>
              {enrichedPrompt}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Asset Type</Label>
            <Select value={assetType} onValueChange={setAssetType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{ASSET_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Style</Label>
            <Select value={style} onValueChange={setStyle}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{STYLE_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Platform / Size</Label>
          <Select value={presetId} onValueChange={setPresetId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent className="max-h-72">
              {PLATFORM_PRESETS.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.label} ({p.width}×{p.height})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Business Type</Label>
            <Input value={businessType} onChange={(e) => setBusinessType(e.target.value)} placeholder="e.g. SaaS" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Industry</Label>
            <Input value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="e.g. Fintech" />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Target Audience</Label>
          <Input value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="e.g. Sales managers, 30-45" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Language</Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{LANGUAGES.map((l) => <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Brand Kit</Label>
            <Select value={brandKitId || 'none'} onValueChange={(v) => setBrandKitId(v === 'none' ? '' : v)}>
              <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {brandKits.map((k) => <SelectItem key={k.id} value={k.id}>{k.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Model</Label>
            <Select value={model} onValueChange={setModel}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="google/gemini-3.1-flash-image-preview">Gemini 3.1 Flash (fast)</SelectItem>
                <SelectItem value="google/gemini-2.5-flash-image">Gemini 2.5 Flash (Nano Banana)</SelectItem>
                <SelectItem value="google/gemini-3-pro-image-preview">Gemini 3 Pro (high quality)</SelectItem>
                <SelectItem value="openai/gpt-image-2">OpenAI GPT-Image 2</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Variants</Label>
            <Select value={String(variants)} onValueChange={(v) => setVariants(Number(v))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1</SelectItem>
                <SelectItem value="2">2</SelectItem>
                <SelectItem value="3">3</SelectItem>
                <SelectItem value="4">4</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button onClick={generate} disabled={generating} className="w-full" size="lg">
          {generating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
          Generate Creative{variants > 1 ? 's' : ''}
        </Button>
      </Card>

      <div className="space-y-4">
        <Card className="p-5 min-h-[480px]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold">Generated Creatives</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {preset.label} · {preset.width}×{preset.height}
              </p>
            </div>
            {results.length > 0 && <Badge variant="secondary">{results.length} variant{results.length > 1 ? 's' : ''}</Badge>}
          </div>

          {generating && (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <Loader2 className="h-10 w-10 animate-spin mb-3 text-primary" />
              <p className="text-sm">Generating {variants} creative{variants > 1 ? 's' : ''}…</p>
              <p className="text-xs mt-1">This usually takes 10-25 seconds</p>
            </div>
          )}

          {!generating && results.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground border-2 border-dashed rounded-lg">
              <ImageIcon className="h-10 w-10 mb-3" />
              <p className="text-sm">Your generated creatives will appear here</p>
            </div>
          )}

          {results.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {results.map((url, i) => (
                <div key={i} className="group relative rounded-lg overflow-hidden border bg-muted/30">
                  <img src={url} alt={`Variant ${i + 1}`} className="w-full h-auto block" />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-end p-3 opacity-0 group-hover:opacity-100">
                    <Button size="sm" variant="secondary" asChild>
                      <a href={url} download target="_blank" rel="noreferrer">
                        <Download className="h-3.5 w-3.5 mr-1.5" /> Download
                      </a>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default StudioGenerator;
