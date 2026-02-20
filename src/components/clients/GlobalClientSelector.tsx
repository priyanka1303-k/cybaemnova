import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Building2, Plus, Check, AlertTriangle, Phone, Mail, MapPin, Loader2, ChevronsUpDown, History, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useIndustries } from '@/hooks/useIndustries';

interface ClientOption {
  id: string;
  business_name: string;
  contact_person: string | null;
  mobile: string;
  email: string | null;
  city: string | null;
  industry_id: string | null;
  total_deals_count: number;
  clv_actual: number;
}

interface GlobalClientSelectorProps {
  value?: string | null;
  onSelect: (clientId: string | null, clientData?: ClientOption) => void;
  onClientDataChange?: (data: {
    business_name: string;
    contact_person: string;
    mobile: string;
    email: string;
    city: string;
    industry_id: string;
  }) => void;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
}

interface QuickAddFormData {
  business_name: string;
  contact_person: string;
  mobile: string;
  email: string;
  city: string;
  industry_id: string;
  notes: string;
}

export const GlobalClientSelector: React.FC<GlobalClientSelectorProps> = ({
  value,
  onSelect,
  onClientDataChange,
  disabled = false,
  className,
  placeholder = "Select Client (Business)..."
}) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { industries } = useIndustries();
  
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<ClientOption | null>(null);
  const [quickAddForm, setQuickAddForm] = useState<QuickAddFormData>({
    business_name: '',
    contact_person: '',
    mobile: '',
    email: '',
    city: '',
    industry_id: '',
    notes: '',
  });

  const activeIndustries = industries.filter(i => i.is_active);

  // Fetch clients for selector
  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['clients-selector'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select('id, business_name, contact_person, mobile, email, city, industry_id, total_deals_count, clv_actual')
        .eq('status', 'active')
        .order('business_name');

      if (error) throw error;
      return data as ClientOption[];
    },
    enabled: !!user,
  });

  // Filter clients based on search
  const filteredClients = useMemo(() => {
    if (!searchQuery) return clients;
    const query = searchQuery.toLowerCase();
    return clients.filter(client =>
      client.business_name.toLowerCase().includes(query) ||
      client.mobile.includes(query) ||
      (client.email && client.email.toLowerCase().includes(query)) ||
      (client.contact_person && client.contact_person.toLowerCase().includes(query))
    );
  }, [clients, searchQuery]);

  // Selected client
  const selectedClient = useMemo(() => {
    if (!value) return null;
    return clients.find(c => c.id === value) || null;
  }, [value, clients]);

  // Create client mutation
  const createClient = useMutation({
    mutationFn: async (data: QuickAddFormData) => {
      // Resolve tenant_id
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) throw new Error('Not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', authData.user.id)
        .single();

      if (!profile?.tenant_id) throw new Error('No tenant assigned to your profile');

      const { data: result, error } = await supabase
        .from('clients')
        .insert([{
          business_name: data.business_name,
          contact_person: data.contact_person || null,
          mobile: data.mobile,
          email: data.email || null,
          city: data.city || null,
          industry_id: data.industry_id || null,
          tenant_id: profile.tenant_id,
          primary_sales_executive_id: authData.user.id,
          status: 'active',
          total_revenue_collected: 0,
          total_deals_count: 0,
          average_deal_size: 0,
          client_age_months: 0,
          clv_actual: 0,
          clv_trend: 'stable',
          purchase_frequency_per_year: 0,
          payment_reliability_score: 100,
          avg_payment_delay_days: 0,
        }])
        .select('id, business_name, contact_person, mobile, email, city, industry_id, total_deals_count, clv_actual')
        .single();

      if (error) throw error;
      return result as ClientOption;
    },
    onSuccess: (newClient) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['clients-selector'] });
      toast({ title: 'Client created successfully' });
      
      // Auto-select the newly created client
      onSelect(newClient.id, newClient);
      
      // Pass client data to form if callback provided
      if (onClientDataChange) {
        onClientDataChange({
          business_name: newClient.business_name,
          contact_person: newClient.contact_person || '',
          mobile: newClient.mobile,
          email: newClient.email || '',
          city: newClient.city || '',
          industry_id: newClient.industry_id || '',
        });
      }
      
      setQuickAddOpen(false);
      setQuickAddForm({
        business_name: '',
        contact_person: '',
        mobile: '',
        email: '',
        city: '',
        industry_id: '',
        notes: '',
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Error creating client', description: error.message, variant: 'destructive' });
    },
  });

  // Check for duplicates when mobile changes
  const checkDuplicate = (mobile: string) => {
    if (mobile.length >= 10) {
      const existing = clients.find(c => c.mobile === mobile);
      setDuplicateWarning(existing || null);
    } else {
      setDuplicateWarning(null);
    }
  };

  const handleSelect = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    onSelect(clientId, client || undefined);
    
    if (client && onClientDataChange) {
      onClientDataChange({
        business_name: client.business_name,
        contact_person: client.contact_person || '',
        mobile: client.mobile,
        email: client.email || '',
        city: client.city || '',
        industry_id: client.industry_id || '',
      });
    }
    
    setOpen(false);
    setSearchQuery('');
  };

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!quickAddForm.business_name || !quickAddForm.mobile) {
      toast({ 
        title: 'Required fields missing', 
        description: 'Business name and mobile are required',
        variant: 'destructive' 
      });
      return;
    }

    // If there's a duplicate warning and user hasn't dismissed it
    if (duplicateWarning) {
      toast({ 
        title: 'Duplicate client exists', 
        description: 'Please select the existing client or use a different mobile number',
        variant: 'destructive' 
      });
      return;
    }

    createClient.mutate(quickAddForm);
  };

  const handleOpenQuickAdd = () => {
    // Pre-fill with search query if it looks like a business name
    if (searchQuery && !searchQuery.match(/^[0-9+\-\s]+$/)) {
      setQuickAddForm(prev => ({ ...prev, business_name: searchQuery }));
    }
    setQuickAddOpen(true);
    setOpen(false);
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn("w-full justify-between font-normal", className)}
          >
            {selectedClient ? (
              <div className="flex items-center gap-2 truncate">
                <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{selectedClient.business_name}</span>
                {selectedClient.total_deals_count > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {selectedClient.total_deals_count} deals
                  </Badge>
                )}
              </div>
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput 
              placeholder="Search by name, mobile, or email..." 
              value={searchQuery}
              onValueChange={setSearchQuery}
            />
            <CommandList>
              <CommandEmpty className="py-4 text-center">
                <p className="text-sm text-muted-foreground mb-3">No client found</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleOpenQuickAdd}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add New Client
                </Button>
              </CommandEmpty>
              
              {isLoading ? (
                <div className="py-6 text-center">
                  <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
                </div>
              ) : (
                <>
                  <CommandGroup heading="Clients">
                    {filteredClients.map((client) => (
                      <CommandItem
                        key={client.id}
                        value={client.id}
                        onSelect={handleSelect}
                        className="flex items-start gap-3 py-3"
                      >
                        <Check
                          className={cn(
                            "h-4 w-4 mt-0.5",
                            value === client.id ? "opacity-100" : "opacity-0"
                          )}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium truncate">{client.business_name}</span>
                            {client.total_deals_count > 0 && (
                              <Badge variant="outline" className="shrink-0 text-xs">
                                <History className="h-3 w-3 mr-1" />
                                {client.total_deals_count}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                            {client.contact_person && (
                              <span className="flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {client.contact_person}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {client.mobile}
                            </span>
                            {client.city && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {client.city}
                              </span>
                            )}
                          </div>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                  
                  <div className="border-t p-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleOpenQuickAdd}
                      className="w-full gap-2 justify-start"
                    >
                      <Plus className="h-4 w-4" />
                      Add New Client
                    </Button>
                  </div>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Quick Add Client Dialog */}
      <Dialog open={quickAddOpen} onOpenChange={setQuickAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Add New Client
            </DialogTitle>
            <DialogDescription>
              Create a new client record. This client will be available system-wide.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleQuickAddSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="business_name">Client / Business Name *</Label>
              <Input
                id="business_name"
                placeholder="Enter business name"
                value={quickAddForm.business_name}
                onChange={(e) => setQuickAddForm(prev => ({ ...prev, business_name: e.target.value }))}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contact_person">Contact Person</Label>
                <Input
                  id="contact_person"
                  placeholder="Primary contact"
                  value={quickAddForm.contact_person}
                  onChange={(e) => setQuickAddForm(prev => ({ ...prev, contact_person: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile *</Label>
                <Input
                  id="mobile"
                  placeholder="Mobile number"
                  value={quickAddForm.mobile}
                  onChange={(e) => {
                    setQuickAddForm(prev => ({ ...prev, mobile: e.target.value }));
                    checkDuplicate(e.target.value);
                  }}
                  required
                />
              </div>
            </div>

            {duplicateWarning && (
              <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-md">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                    Client already exists
                  </p>
                  <p className="text-xs text-amber-600 dark:text-amber-300 mt-1">
                    "{duplicateWarning.business_name}" has this mobile number.
                  </p>
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="h-auto p-0 mt-1 text-amber-700 dark:text-amber-300"
                    onClick={() => {
                      handleSelect(duplicateWarning.id);
                      setQuickAddOpen(false);
                    }}
                  >
                    Select existing client →
                  </Button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Email address"
                  value={quickAddForm.email}
                  onChange={(e) => setQuickAddForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  placeholder="City"
                  value={quickAddForm.city}
                  onChange={(e) => setQuickAddForm(prev => ({ ...prev, city: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="industry_id">Industry</Label>
              <Select
                value={quickAddForm.industry_id}
                onValueChange={(val) => setQuickAddForm(prev => ({ ...prev, industry_id: val }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select industry" />
                </SelectTrigger>
                <SelectContent>
                  {activeIndustries.map((industry) => (
                    <SelectItem key={industry.id} value={industry.id}>
                      {industry.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                placeholder="Additional notes..."
                value={quickAddForm.notes}
                onChange={(e) => setQuickAddForm(prev => ({ ...prev, notes: e.target.value }))}
                rows={2}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setQuickAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createClient.isPending || !!duplicateWarning}>
                {createClient.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Create Client
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default GlobalClientSelector;
