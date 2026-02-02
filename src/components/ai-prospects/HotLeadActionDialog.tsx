import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Phone,
  Mail,
  MessageSquare,
  Building2,
  User,
  Target,
  Zap,
  CalendarDays,
  Copy,
  Check,
  ArrowUpRight,
  XCircle,
  CheckCircle,
  Clock,
  SkipForward,
  Lightbulb,
} from 'lucide-react';
import { format } from 'date-fns';
import { HotLeadWithRecommendations } from '@/hooks/useDailyHotLeads';
import { useDailyHotLeads } from '@/hooks/useDailyHotLeads';
import { useAIProspects } from '@/hooks/useAIProspects';
import { HOT_LEAD_OUTCOMES } from '@/lib/serviceIntelligence';
import { cn } from '@/lib/utils';

interface HotLeadActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead: HotLeadWithRecommendations;
}

const HotLeadActionDialog: React.FC<HotLeadActionDialogProps> = ({
  open,
  onOpenChange,
  lead,
}) => {
  const { recordOutcome, isRecording, skipLead, isSkipping } = useDailyHotLeads();
  const { convertToLeadAsync, isConverting } = useAIProspects();
  const [selectedOutcome, setSelectedOutcome] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [callbackDate, setCallbackDate] = useState<Date | undefined>();
  const [skipReason, setSkipReason] = useState('');
  const [showSkipForm, setShowSkipForm] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [channel, setChannel] = useState<'call' | 'email' | 'whatsapp'>('call');

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleRecordOutcome = async () => {
    if (!selectedOutcome) return;

    if (selectedOutcome === 'converted') {
      // Convert to lead using the new RPC format
      await convertToLeadAsync({ prospectId: lead.id });
      onOpenChange(false);
      return;
    }

    recordOutcome({
      prospectId: lead.id,
      outcome: selectedOutcome,
      notes,
      channel,
      callbackDate,
    });
    onOpenChange(false);
  };

  const handleSkip = () => {
    if (!skipReason.trim()) return;
    skipLead({ prospectId: lead.id, reason: skipReason });
    onOpenChange(false);
  };

  const topService = lead.serviceRecommendations?.[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            {lead.company_name}
            <Badge className="bg-gradient-to-r from-orange-500 to-red-500 text-white">
              Score: {lead.lead_score}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Company Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              {lead.primary_contact_name && (
                <div className="flex items-center gap-2 text-sm">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="font-medium">{lead.primary_contact_name}</span>
                  {lead.primary_contact_title && (
                    <span className="text-muted-foreground">({lead.primary_contact_title})</span>
                  )}
                </div>
              )}
              {lead.industry && (
                <p className="text-xs text-muted-foreground">Industry: {lead.industry}</p>
              )}
              {lead.employee_size_label && (
                <p className="text-xs text-muted-foreground">Size: {lead.employee_size_label}</p>
              )}
            </div>
            <div className="space-y-1">
              {lead.city && (
                <p className="text-xs text-muted-foreground">📍 {lead.city}{lead.country ? `, ${lead.country}` : ''}</p>
              )}
              {lead.website && (
                <a 
                  href={lead.website} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline"
                >
                  🔗 {lead.website}
                </a>
              )}
            </div>
          </div>

          <Separator />

          {/* AI Recommendation Card */}
          {topService && (
            <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex items-start gap-2">
                <Target className="w-4 h-4 text-primary mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Recommended: {topService.service}</p>
                  <p className="text-xs text-muted-foreground mt-1">{topService.pitch}</p>
                  <Badge 
                    variant="secondary" 
                    className="mt-2 text-xs bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                  >
                    {topService.matchScore}% match • {topService.category} service
                  </Badge>
                </div>
              </div>
            </div>
          )}

          {/* AI Pitch */}
          {lead.aiPitch && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-amber-700 dark:text-amber-300">AI Opening Hook</p>
                    <p className="text-sm mt-1">{lead.aiPitch}</p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => handleCopy(lead.aiPitch, 'pitch')}
                >
                  {copiedField === 'pitch' ? (
                    <Check className="w-3 h-3 text-green-500" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Intent Signals */}
          {lead.primarySignals?.length > 0 && (
            <div>
              <p className="text-xs font-medium mb-2">Detected Signals</p>
              <div className="flex flex-wrap gap-1">
                {lead.primarySignals.map((signal, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    <Zap className="w-3 h-3 mr-1 text-amber-500" />
                    {signal.title || signal.type}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Action Channels */}
          <Tabs value={channel} onValueChange={(v) => setChannel(v as typeof channel)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="call" className="text-xs">
                <Phone className="w-3 h-3 mr-1" />
                Call
              </TabsTrigger>
              <TabsTrigger value="email" className="text-xs">
                <Mail className="w-3 h-3 mr-1" />
                Email
              </TabsTrigger>
              <TabsTrigger value="whatsapp" className="text-xs">
                <MessageSquare className="w-3 h-3 mr-1" />
                WhatsApp
              </TabsTrigger>
            </TabsList>

            <TabsContent value="call" className="mt-3 space-y-2">
              {lead.primary_contact_phone ? (
                <div className="flex items-center gap-2">
                  <Input 
                    value={lead.primary_contact_phone} 
                    readOnly 
                    className="flex-1"
                  />
                  <Button 
                    variant="outline"
                    onClick={() => handleCopy(lead.primary_contact_phone!, 'phone')}
                  >
                    {copiedField === 'phone' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                  <Button asChild>
                    <a href={`tel:${lead.primary_contact_phone}`}>
                      <Phone className="w-4 h-4 mr-2" />
                      Call Now
                    </a>
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No phone number available</p>
              )}
            </TabsContent>

            <TabsContent value="email" className="mt-3 space-y-2">
              {lead.primary_contact_email ? (
                <div className="flex items-center gap-2">
                  <Input 
                    value={lead.primary_contact_email} 
                    readOnly 
                    className="flex-1"
                  />
                  <Button 
                    variant="outline"
                    onClick={() => handleCopy(lead.primary_contact_email!, 'email')}
                  >
                    {copiedField === 'email' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                  <Button asChild>
                    <a href={`mailto:${lead.primary_contact_email}`}>
                      <Mail className="w-4 h-4 mr-2" />
                      Send Email
                    </a>
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No email available</p>
              )}
            </TabsContent>

            <TabsContent value="whatsapp" className="mt-3 space-y-2">
              {lead.primary_contact_phone ? (
                <Button className="w-full" asChild>
                  <a 
                    href={`https://wa.me/${lead.primary_contact_phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Open WhatsApp
                  </a>
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">No phone number available</p>
              )}
            </TabsContent>
          </Tabs>

          <Separator />

          {/* Outcome Selection */}
          {!showSkipForm ? (
            <div className="space-y-3">
              <Label>Record Outcome</Label>
              <div className="grid grid-cols-2 gap-2">
                {HOT_LEAD_OUTCOMES.filter(o => o.value !== 'skipped').map((outcome) => (
                  <Button
                    key={outcome.value}
                    variant={selectedOutcome === outcome.value ? 'default' : 'outline'}
                    className={cn(
                      "justify-start text-xs",
                      selectedOutcome === outcome.value && "ring-2 ring-primary"
                    )}
                    onClick={() => setSelectedOutcome(outcome.value)}
                  >
                    {outcome.value === 'connected_interested' && <CheckCircle className="w-3 h-3 mr-1 text-green-500" />}
                    {outcome.value === 'connected_not_interested' && <XCircle className="w-3 h-3 mr-1 text-slate-400" />}
                    {outcome.value === 'not_reachable' && <Phone className="w-3 h-3 mr-1 text-amber-500" />}
                    {outcome.value === 'callback_scheduled' && <CalendarDays className="w-3 h-3 mr-1 text-blue-500" />}
                    {outcome.value === 'converted' && <ArrowUpRight className="w-3 h-3 mr-1 text-emerald-500" />}
                    {outcome.label}
                  </Button>
                ))}
              </div>

              {selectedOutcome === 'callback_scheduled' && (
                <div className="space-y-2">
                  <Label>Callback Date & Time</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start">
                        <CalendarDays className="w-4 h-4 mr-2" />
                        {callbackDate ? format(callbackDate, 'PPP') : 'Select date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={callbackDate}
                        onSelect={setCallbackDate}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              )}

              <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Textarea
                  placeholder="Add any notes about the interaction..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="flex gap-2">
                <Button 
                  className="flex-1"
                  onClick={handleRecordOutcome}
                  disabled={!selectedOutcome || isRecording || isConverting}
                >
                  {isRecording || isConverting ? 'Saving...' : 'Save Outcome'}
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setShowSkipForm(true)}
                >
                  <SkipForward className="w-4 h-4 mr-1" />
                  Skip
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <Label>Skip Reason (Required)</Label>
              <Textarea
                placeholder="Why are you skipping this lead?"
                value={skipReason}
                onChange={(e) => setSkipReason(e.target.value)}
                rows={2}
              />
              <div className="flex gap-2">
                <Button 
                  variant="outline"
                  onClick={() => setShowSkipForm(false)}
                >
                  Back
                </Button>
                <Button 
                  variant="destructive"
                  className="flex-1"
                  onClick={handleSkip}
                  disabled={!skipReason.trim() || isSkipping}
                >
                  {isSkipping ? 'Skipping...' : 'Confirm Skip'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default HotLeadActionDialog;
