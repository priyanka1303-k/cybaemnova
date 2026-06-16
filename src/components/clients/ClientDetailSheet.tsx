import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import LinkedAgreementsPanel from '@/components/agreements/LinkedAgreementsPanel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Phone, Mail, MapPin, TrendingUp, Calendar } from 'lucide-react';
import { formatPhone, formatCurrency, formatDate } from '@/lib/formatters';
import ClassificationPanel from '@/components/classification/ClassificationPanel';
import EntityMeetingsPanel from '@/components/meetings/EntityMeetingsPanel';
import EntityChatPanel from '@/components/chat/EntityChatPanel';
import EntityVisitsPanel from '@/components/shared/EntityVisitsPanel';

interface ClientDetailSheetProps {
  client: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ClientDetailSheet: React.FC<ClientDetailSheetProps> = ({ client, open, onOpenChange }) => {
  if (!client) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader className="pb-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              {client.business_name}
            </SheetTitle>
            <Badge variant={client.status === 'active' ? 'default' : 'secondary'}>
              {client.status || 'Active'}
            </Badge>
          </div>
        </SheetHeader>

        <Tabs defaultValue="details">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="classification">Classify</TabsTrigger>
            <TabsTrigger value="meetings">Meetings</TabsTrigger>
            <TabsTrigger value="visits">Visits</TabsTrigger>
            <TabsTrigger value="chat">Chat</TabsTrigger>
          </TabsList>

          <TabsContent value="classification" className="mt-4">
            <ClassificationPanel entityType="client" entityId={client.id} />
          </TabsContent>

          <TabsContent value="meetings" className="mt-4">
            <EntityMeetingsPanel entityType="client" entityId={client.id} entityName={client.business_name} />
          </TabsContent>

          <TabsContent value="visits" className="mt-4">
            <EntityVisitsPanel entityType="client" entityId={client.id} entityName={client.business_name} clientId={client.id} />
          </TabsContent>


          <TabsContent value="details" className="space-y-4 mt-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <Building2 className="w-4 h-4 text-muted-foreground" />
                  <span className="font-medium">{client.business_name}</span>
                </div>
                {client.contact_person && (
                  <div className="flex items-center gap-3">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <span>{client.contact_person}</span>
                  </div>
                )}
                {client.mobile && (
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{formatPhone(client.mobile)}</span>
                  </div>
                )}
                {client.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span>{client.email}</span>
                  </div>
                )}
                {client.city && (
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span>{client.city}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">Business Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Total Revenue</span>
                    <p className="font-medium">{formatCurrency(client.total_revenue || 0)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Total Deals</span>
                    <p className="font-medium">{client.total_deals_count || 0}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Client Since</span>
                    <p className="font-medium">{formatDate(client.created_at)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Linked Agreements (read-only reference) */}
            <LinkedAgreementsPanel link="client_id" entityId={client.id} />
          </TabsContent>

          <TabsContent value="chat" className="mt-4">
            <EntityChatPanel
              entityType="client"
              entityId={client.id}
              entityName={client.business_name}
            />
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
};

export default ClientDetailSheet;
