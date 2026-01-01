import { useState } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { useMessageTemplates } from '@/hooks/useMessageTemplates';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { MessageSquare, Save } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const Templates = () => {
  const { templates, isLoading, updateTemplate } = useMessageTemplates();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');

  const getTemplateLabel = (type: string) => {
    switch (type) {
      case 'deal_closed':
        return 'Deal Closed';
      case 'payment_received':
        return 'Payment Received';
      case 'website_live':
        return 'Website Live';
      default:
        return type;
    }
  };

  const handleEdit = (id: string, content: string) => {
    setEditingId(id);
    setEditContent(content);
  };

  const handleSave = (id: string) => {
    updateTemplate.mutate({ id, message_content: editContent });
    setEditingId(null);
  };

  const handleToggleActive = (id: string, currentValue: boolean) => {
    updateTemplate.mutate({ id, is_active: !currentValue });
  };

  if (isLoading) {
    return (
    <MainLayout allowedRoles={['admin']}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout allowedRoles={['admin']}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">WhatsApp Templates</h1>
          <p className="text-muted-foreground">
            Manage automated WhatsApp message templates. Use {'{business_name}'} and {'{website_url}'} as placeholders.
          </p>
        </div>

        <div className="grid gap-4">
          {templates.map((template) => (
            <Card key={template.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <MessageSquare className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">
                      {getTemplateLabel(template.template_type)}
                    </CardTitle>
                    <Badge variant={template.is_active ? 'default' : 'secondary'}>
                      {template.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`active-${template.id}`} className="text-sm">
                      Active
                    </Label>
                    <Switch
                      id={`active-${template.id}`}
                      checked={template.is_active ?? true}
                      onCheckedChange={() => handleToggleActive(template.id, template.is_active ?? true)}
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {editingId === template.id ? (
                  <div className="space-y-3">
                    <Textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={4}
                      className="font-mono text-sm"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleSave(template.id)}>
                        <Save className="h-4 w-4 mr-1" />
                        Save
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <pre className="whitespace-pre-wrap text-sm bg-muted p-3 rounded-md font-mono">
                      {template.message_content}
                    </pre>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(template.id, template.message_content)}
                    >
                      Edit Template
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </MainLayout>
  );
};

export default Templates;
