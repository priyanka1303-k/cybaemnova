import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { usePortal } from '@/contexts/SupportPortalContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const SupportPortalNewTicket: React.FC = () => {
  const { invoke, slug } = usePortal();
  const navigate = useNavigate();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [categoryId, setCategoryId] = useState<string>('');
  const [subcategoryId, setSubcategoryId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const { data: catData } = useQuery({
    queryKey: ['portal-categories', slug],
    queryFn: () => invoke('categories'),
  });

  const categories: any[] = catData?.categories || [];
  const parents = useMemo(() => categories.filter((c) => !c.parent_id), [categories]);
  const subs = useMemo(
    () => (categoryId ? categories.filter((c) => c.parent_id === categoryId) : []),
    [categories, categoryId],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    setSubmitting(true);
    try {
      const res = await invoke('ticket_create', {
        subject: subject.trim(),
        description: description.trim() || undefined,
        priority,
        category_id: categoryId || undefined,
        subcategory_id: subcategoryId || undefined,
      });
      toast.success(`Ticket ${res.ticket.ticket_number} created`);
      navigate(`/support/${slug}/tickets/${res.ticket.id}`);
    } catch (e: any) {
      toast.error(e.message);
    } finally { setSubmitting(false); }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold tracking-tight mb-1">Raise a New Ticket</h1>
      <p className="text-sm text-muted-foreground mb-6">Tell us what's wrong and we'll get back to you quickly.</p>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Subject *</Label>
            <Input required value={subject} onChange={e => setSubject(e.target.value)} placeholder="Brief summary of the issue" maxLength={200} />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea rows={5} value={description} onChange={e => setDescription(e.target.value)} placeholder="Provide details, steps to reproduce, error messages…" maxLength={4000} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={(v) => { setCategoryId(v); setSubcategoryId(''); }}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {parents.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Subcategory</Label>
              <Select value={subcategoryId} onValueChange={setSubcategoryId} disabled={!categoryId || subs.length === 0}>
                <SelectTrigger>
                  <SelectValue placeholder={!categoryId ? 'Pick a category first' : (subs.length ? 'Select subcategory' : 'No subcategories')} />
                </SelectTrigger>
                <SelectContent>
                  {subs.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => navigate(`/support/${slug}/tickets`)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Submit Ticket
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default SupportPortalNewTicket;
