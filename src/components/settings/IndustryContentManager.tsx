import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Plus, Download, Trash2, Sparkles, Building2, Save, Loader2, Wand2 } from 'lucide-react';
import { useIndustryContentTemplates, type IndustryContentTemplate } from '@/hooks/useIndustryContentTemplates';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const IndustryContentManager: React.FC = () => {
  const { templates, isLoading, upsert, remove, seedDefaults, isSeedingDefaults } = useIndustryContentTemplates();
  const { toast } = useToast();
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ industry_key: '', industry_label: '', intro_text: '', services_text: '', cta_text: '' });
  const [aiGenerating, setAiGenerating] = useState<string | null>(null);

  const handleEdit = (t: IndustryContentTemplate) => {
    setForm({ industry_key: t.industry_key, industry_label: t.industry_label, intro_text: t.intro_text, services_text: t.services_text, cta_text: t.cta_text });
    setEditingId(t.id);
  };

  const handleSave = () => {
    if (editingId) {
      upsert({ id: editingId, ...form });
    } else {
      upsert(form as any);
      setAddDialogOpen(false);
    }
    setEditingId(null);
    setForm({ industry_key: '', industry_label: '', intro_text: '', services_text: '', cta_text: '' });
  };

  const handleAIGenerate = async (industryLabel: string, templateId?: string) => {
    const targetId = templateId || 'new';
    setAiGenerating(targetId);
    try {
      const { data, error } = await supabase.functions.invoke('ai-hub', {
        body: {
          action: 'generate_industry_content',
          payload: {
            industry: industryLabel,
            prompt: `Generate professional email content for a prospect in the "${industryLabel}" industry. Return a JSON object with three fields: "intro_text" (2-3 sentence introduction highlighting industry-specific pain points), "services_text" (2-3 sentences describing relevant IT services), "cta_text" (1 compelling call-to-action sentence). Keep it professional, personalized, and concise.`,
          },
        },
      });

      if (error) throw error;

      const content = data?.result || data;
      if (content?.intro_text) {
        if (templateId) {
          upsert({ id: templateId, intro_text: content.intro_text, services_text: content.services_text, cta_text: content.cta_text });
        } else {
          setForm(prev => ({ ...prev, intro_text: content.intro_text, services_text: content.services_text, cta_text: content.cta_text }));
        }
        toast({ title: 'AI content generated successfully' });
      }
    } catch (err) {
      console.error('AI generation failed:', err);
      toast({ title: 'AI generation failed', description: 'Using default content instead', variant: 'destructive' });
    } finally {
      setAiGenerating(null);
    }
  };

  if (isLoading) {
    return <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary" />
            Industry Content Templates
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Customize email content per industry using {'{{industry_intro}}'}, {'{{industry_services}}'}, {'{{industry_cta}}'}
          </p>
        </div>
        <div className="flex gap-2">
          {templates.length === 0 && (
            <Button variant="outline" size="sm" onClick={() => seedDefaults()} disabled={isSeedingDefaults}>
              {isSeedingDefaults ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Download className="h-3.5 w-3.5 mr-1" />}
              Load Defaults
            </Button>
          )}
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1.5"><Plus className="h-3.5 w-3.5" />Add Industry</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Add Industry Content</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Industry Key</Label>
                    <Input placeholder="e.g. healthcare" value={form.industry_key} onChange={e => setForm(p => ({ ...p, industry_key: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Display Label</Label>
                    <Input placeholder="e.g. Healthcare" value={form.industry_label} onChange={e => setForm(p => ({ ...p, industry_label: e.target.value }))} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Introduction</Label>
                    <Button type="button" variant="ghost" size="xs" onClick={() => handleAIGenerate(form.industry_label)} disabled={aiGenerating === 'new' || !form.industry_label}>
                      {aiGenerating === 'new' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Wand2 className="h-3 w-3 mr-1" />}
                      AI Generate
                    </Button>
                  </div>
                  <Textarea rows={3} placeholder="Industry-specific introduction..." value={form.intro_text} onChange={e => setForm(p => ({ ...p, intro_text: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Services Focus</Label>
                  <Textarea rows={3} placeholder="Services relevant to this industry..." value={form.services_text} onChange={e => setForm(p => ({ ...p, services_text: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Call to Action</Label>
                  <Textarea rows={2} placeholder="CTA text..." value={form.cta_text} onChange={e => setForm(p => ({ ...p, cta_text: e.target.value }))} />
                </div>
                <Button onClick={handleSave} className="w-full gap-1.5" disabled={!form.industry_key || !form.industry_label}>
                  <Save className="h-3.5 w-3.5" />Save
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {templates.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center">
            <Sparkles className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No industry templates yet.</p>
            <p className="text-xs text-muted-foreground">Click "Load Defaults" to start with pre-built templates, or add your own.</p>
          </CardContent>
        </Card>
      ) : (
        <Accordion type="single" collapsible className="space-y-2">
          {templates.map(t => (
            <AccordionItem key={t.id} value={t.id} className="border rounded-lg px-4">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">{t.industry_label}</span>
                  <Badge variant={t.is_active ? 'default' : 'secondary'} className="text-[10px]">
                    {t.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                {editingId === t.id ? (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Introduction</Label>
                      <Textarea rows={3} value={form.intro_text} onChange={e => setForm(p => ({ ...p, intro_text: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Services Focus</Label>
                      <Textarea rows={3} value={form.services_text} onChange={e => setForm(p => ({ ...p, services_text: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Call to Action</Label>
                      <Textarea rows={2} value={form.cta_text} onChange={e => setForm(p => ({ ...p, cta_text: e.target.value }))} />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleSave}><Save className="h-3.5 w-3.5 mr-1" />Save</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Introduction</p>
                      <p className="text-sm">{t.intro_text || <span className="text-muted-foreground italic">Not set</span>}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Services</p>
                      <p className="text-sm">{t.services_text || <span className="text-muted-foreground italic">Not set</span>}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">CTA</p>
                      <p className="text-sm">{t.cta_text || <span className="text-muted-foreground italic">Not set</span>}</p>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button size="sm" variant="outline" onClick={() => handleEdit(t)}>Edit</Button>
                      <Button size="sm" variant="outline" onClick={() => handleAIGenerate(t.industry_label, t.id)} disabled={aiGenerating === t.id}>
                        {aiGenerating === t.id ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Wand2 className="h-3.5 w-3.5 mr-1" />}
                        AI Enhance
                      </Button>
                      <Switch checked={t.is_active} onCheckedChange={checked => upsert({ id: t.id, is_active: checked })} />
                      <Button size="sm" variant="ghost" className="text-destructive ml-auto" onClick={() => remove(t.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </div>
  );
};

export default IndustryContentManager;
