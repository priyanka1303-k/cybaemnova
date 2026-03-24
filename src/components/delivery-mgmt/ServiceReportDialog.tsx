import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useFieldService, FieldServiceVisit } from '@/hooks/useFieldService';
import { useDeliveryRBAC } from '@/hooks/useDeliveryRBAC';
import { FileText, CheckCircle, Phone, Mail, MapPin, Building2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

interface Props {
  visit: FieldServiceVisit;
}

const ServiceReportDialog: React.FC<{ visit: FieldServiceVisit; open: boolean; onOpenChange: (o: boolean) => void }> = ({ visit, open, onOpenChange }) => {
  const { updateVisit } = useFieldService();
  const [notes, setNotes] = useState(visit.report_notes || '');
  const [customerSigned, setCustomerSigned] = useState(visit.customer_signature || false);

  const handleSubmit = () => {
    updateVisit.mutate({
      id: visit.id,
      report_notes: notes,
      customer_signature: customerSigned,
      status: 'completed',
      check_out_time: new Date().toISOString(),
    } as any, {
      onSuccess: () => onOpenChange(false),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Service Report</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium mb-1">Visit: {visit.client_name || 'Client'}</p>
            <p className="text-xs text-muted-foreground">{visit.location} · {format(new Date(visit.visit_date), 'MMM dd, yyyy')}</p>
          </div>

          <div>
            <Label>Service Notes / Report</Label>
            <Textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Describe the work performed, issues found, and resolution..."
              rows={5}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40">
            <div>
              <p className="text-sm font-medium">Client Acknowledgment</p>
              <p className="text-[10px] text-muted-foreground">Confirm client has acknowledged the work</p>
            </div>
            <Switch checked={customerSigned} onCheckedChange={setCustomerSigned} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!notes.trim()}>
            <CheckCircle className="h-4 w-4 mr-1" /> Complete & Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const ClientContactCard: React.FC<{ clientId: string }> = ({ clientId }) => {
  const { data: client } = useQuery({
    queryKey: ['client-contact', clientId],
    queryFn: async () => {
      const { data } = await supabase
        .from('clients')
        .select('business_name, contact_person, email, mobile, address, city, country')
        .eq('id', clientId)
        .single();
      return data;
    },
    enabled: !!clientId,
  });

  if (!client) return null;

  return (
    <Card className="border-primary/20">
      <CardHeader className="py-2 px-3">
        <CardTitle className="text-xs flex items-center gap-1"><Building2 className="h-3 w-3" /> Client Contact</CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3 space-y-1">
        <p className="text-sm font-medium">{client.business_name}</p>
        {client.contact_person && <p className="text-xs text-muted-foreground">{client.contact_person}</p>}
        {client.mobile && (
          <p className="text-xs flex items-center gap-1">
            <Phone className="h-3 w-3 text-muted-foreground" />
            <a href={`tel:${client.mobile}`} className="text-primary hover:underline">{client.mobile}</a>
          </p>
        )}
        {client.email && (
          <p className="text-xs flex items-center gap-1">
            <Mail className="h-3 w-3 text-muted-foreground" />
            <a href={`mailto:${client.email}`} className="text-primary hover:underline">{client.email}</a>
          </p>
        )}
        {(client.address || client.city) && (
          <p className="text-xs flex items-center gap-1">
            <MapPin className="h-3 w-3 text-muted-foreground" />
            {[client.address, client.city, client.country].filter(Boolean).join(', ')}
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export { ServiceReportDialog, ClientContactCard };
