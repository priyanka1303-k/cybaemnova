import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Building2, User, Phone, Mail, Crown, Star, Briefcase } from 'lucide-react';
import { format } from 'date-fns';
import { type ClientContact } from '@/hooks/useClients';

interface ClientRelationshipTreeProps {
  businessName: string;
  contacts: ClientContact[];
  deals?: Array<{
    id: string;
    deal_number: number;
    amount: number;
    payment_status: string;
    created_at: string;
  }>;
  onContactClick?: (contact: ClientContact) => void;
}

export const ClientRelationshipTree: React.FC<ClientRelationshipTreeProps> = ({
  businessName,
  contacts,
  deals = [],
  onContactClick,
}) => {
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Building2 className="w-5 h-5" />
          Relationship Map
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative">
          {/* Central Company Node */}
          <div className="flex justify-center mb-8">
            <div className="flex flex-col items-center">
              <div className="w-20 h-20 rounded-full bg-primary/10 border-2 border-primary flex items-center justify-center">
                <Building2 className="w-10 h-10 text-primary" />
              </div>
              <p className="mt-2 font-semibold text-center max-w-[150px] truncate">{businessName}</p>
              <Badge variant="outline" className="mt-1">{contacts.length} contacts</Badge>
            </div>
          </div>

          {/* Connecting lines */}
          {contacts.length > 0 && (
            <div className="absolute top-20 left-1/2 w-0.5 h-8 bg-border -translate-x-1/2" />
          )}

          {/* Contacts Row */}
          {contacts.length > 0 && (
            <div className="flex flex-wrap justify-center gap-4 mb-6">
              {contacts.map((contact, index) => (
                <TooltipProvider key={contact.id}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => onContactClick?.(contact)}
                        className="flex flex-col items-center p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                      >
                        <div className="relative">
                          <Avatar className="w-14 h-14 border-2 border-muted">
                            <AvatarFallback className="bg-secondary text-secondary-foreground">
                              {getInitials(contact.contact_name)}
                            </AvatarFallback>
                          </Avatar>
                          {contact.is_primary && (
                            <Crown className="absolute -top-1 -right-1 w-4 h-4 text-yellow-500" />
                          )}
                          {contact.is_decision_maker && (
                            <Star className="absolute -bottom-1 -right-1 w-4 h-4 text-primary" />
                          )}
                        </div>
                        <p className="mt-2 text-sm font-medium text-center max-w-[100px] truncate">
                          {contact.contact_name}
                        </p>
                        {contact.role_title && (
                          <p className="text-xs text-muted-foreground truncate max-w-[100px]">
                            {contact.role_title}
                          </p>
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-xs">
                      <div className="space-y-2">
                        <p className="font-semibold">{contact.contact_name}</p>
                        {contact.role_title && (
                          <p className="text-sm flex items-center gap-1">
                            <Briefcase className="w-3 h-3" /> {contact.role_title}
                          </p>
                        )}
                        {contact.mobile && (
                          <p className="text-sm flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {contact.mobile}
                          </p>
                        )}
                        {contact.email && (
                          <p className="text-sm flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {contact.email}
                          </p>
                        )}
                        {contact.last_call_date && (
                          <p className="text-xs text-muted-foreground">
                            Last call: {format(new Date(contact.last_call_date), 'MMM dd, yyyy')}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {contact.total_interactions} interactions
                        </p>
                        <div className="flex gap-1">
                          {contact.is_primary && <Badge variant="outline" className="text-xs">Primary</Badge>}
                          {contact.is_decision_maker && <Badge variant="outline" className="text-xs">Decision Maker</Badge>}
                        </div>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ))}
            </div>
          )}

          {contacts.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <User className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No contacts added yet</p>
            </div>
          )}

          {/* Deals Section */}
          {deals.length > 0 && (
            <>
              <div className="border-t pt-4 mt-4">
                <p className="text-sm font-medium text-muted-foreground mb-3">Related Deals</p>
                <div className="flex flex-wrap gap-2">
                  {deals.slice(0, 5).map((deal) => (
                    <Badge
                      key={deal.id}
                      variant={deal.payment_status === 'received' ? 'default' : 'secondary'}
                      className="cursor-pointer"
                    >
                      Deal #{deal.deal_number} - ₹{deal.amount.toLocaleString()}
                    </Badge>
                  ))}
                  {deals.length > 5 && (
                    <Badge variant="outline">+{deals.length - 5} more</Badge>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
