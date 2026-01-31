import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  User, 
  UserPlus, 
  Mail, 
  Phone, 
  Linkedin,
  Building2,
  Crown,
  Code,
  Server,
  Settings,
  Trash2,
  Edit2,
  Check,
  AlertCircle,
} from 'lucide-react';
import { useAIProspectDetails, DecisionMaker } from '@/hooks/useAIProspectDetails';
import { useState } from 'react';

interface DecisionMakersCardProps {
  prospectId: string;
}

const getRoleIcon = (category: string) => {
  switch (category) {
    case 'founder': return <Crown className="w-4 h-4 text-amber-500" />;
    case 'cto': return <Code className="w-4 h-4 text-blue-500" />;
    case 'it_head': return <Server className="w-4 h-4 text-green-500" />;
    case 'devops': return <Settings className="w-4 h-4 text-purple-500" />;
    case 'operations': return <Building2 className="w-4 h-4 text-slate-500" />;
    default: return <User className="w-4 h-4 text-muted-foreground" />;
  }
};

const getConfidenceBadge = (confidence: string | null) => {
  const styles: Record<string, string> = {
    high: 'bg-green-100 text-green-700 border-green-200',
    medium: 'bg-amber-100 text-amber-700 border-amber-200',
    low: 'bg-red-100 text-red-700 border-red-200',
    unverified: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return styles[confidence || 'unverified'] || styles.unverified;
};

const DecisionMakersCard: React.FC<DecisionMakersCardProps> = ({ prospectId }) => {
  const { 
    decisionMakers, 
    isLoading,
    addDecisionMaker,
    updateDecisionMaker,
    deleteDecisionMaker,
  } = useAIProspectDetails(prospectId);

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newDM, setNewDM] = useState({
    full_name: '',
    role_title: '',
    role_category: 'other' as DecisionMaker['role_category'],
    email: '',
    phone: '',
    linkedin_url: '',
    email_confidence: 'unverified' as DecisionMaker['email_confidence'],
  });

  const handleAdd = () => {
    addDecisionMaker({
      prospect_id: prospectId,
      ...newDM,
      is_decision_maker: true,
      source: 'manual',
    });
    setShowAddDialog(false);
    setNewDM({
      full_name: '',
      role_title: '',
      role_category: 'other',
      email: '',
      phone: '',
      linkedin_url: '',
      email_confidence: 'unverified',
    });
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <User className="w-4 h-4" />
            Decision Makers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <User className="w-4 h-4" />
            Decision Makers
            {decisionMakers && decisionMakers.length > 0 && (
              <Badge variant="secondary" className="text-xs">{decisionMakers.length}</Badge>
            )}
          </CardTitle>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm">
                <UserPlus className="w-4 h-4" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Decision Maker</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Full Name *</Label>
                    <Input 
                      value={newDM.full_name} 
                      onChange={(e) => setNewDM({ ...newDM, full_name: e.target.value })}
                      placeholder="John Smith"
                    />
                  </div>
                  <div>
                    <Label>Role Title *</Label>
                    <Input 
                      value={newDM.role_title} 
                      onChange={(e) => setNewDM({ ...newDM, role_title: e.target.value })}
                      placeholder="CTO"
                    />
                  </div>
                </div>
                <div>
                  <Label>Role Category</Label>
                  <Select
                    value={newDM.role_category}
                    onValueChange={(v) => setNewDM({ ...newDM, role_category: v as DecisionMaker['role_category'] })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="founder">Founder/CEO</SelectItem>
                      <SelectItem value="cto">CTO/Tech Lead</SelectItem>
                      <SelectItem value="it_head">IT Head/Manager</SelectItem>
                      <SelectItem value="devops">DevOps/Infra</SelectItem>
                      <SelectItem value="operations">Operations</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Email</Label>
                    <Input 
                      type="email"
                      value={newDM.email} 
                      onChange={(e) => setNewDM({ ...newDM, email: e.target.value })}
                      placeholder="john@company.com"
                    />
                  </div>
                  <div>
                    <Label>Email Confidence</Label>
                    <Select
                      value={newDM.email_confidence || 'unverified'}
                      onValueChange={(v) => setNewDM({ ...newDM, email_confidence: v as DecisionMaker['email_confidence'] })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">High (Verified)</SelectItem>
                        <SelectItem value="medium">Medium (Likely)</SelectItem>
                        <SelectItem value="low">Low (Guessed)</SelectItem>
                        <SelectItem value="unverified">Unverified</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input 
                    value={newDM.phone} 
                    onChange={(e) => setNewDM({ ...newDM, phone: e.target.value })}
                    placeholder="+91 9876543210"
                  />
                </div>
                <div>
                  <Label>LinkedIn URL</Label>
                  <Input 
                    value={newDM.linkedin_url} 
                    onChange={(e) => setNewDM({ ...newDM, linkedin_url: e.target.value })}
                    placeholder="https://linkedin.com/in/..."
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
                <Button onClick={handleAdd} disabled={!newDM.full_name || !newDM.role_title}>
                  Add Contact
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {!decisionMakers || decisionMakers.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">
            <User className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No decision makers identified</p>
            <p className="text-xs">Run AI analysis or add manually</p>
          </div>
        ) : (
          <ScrollArea className="max-h-[200px]">
            <div className="space-y-3">
              {decisionMakers.map((dm) => (
                <div key={dm.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 group">
                  <div className="shrink-0 mt-0.5">
                    {getRoleIcon(dm.role_category)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{dm.full_name}</span>
                      {dm.is_decision_maker && (
                        <Badge variant="outline" className="text-[10px] px-1 py-0">
                          <Check className="w-2 h-2 mr-0.5" />
                          DM
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{dm.role_title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {dm.email && (
                        <div className="flex items-center gap-1">
                          <a 
                            href={`mailto:${dm.email}`} 
                            className="text-xs text-primary hover:underline flex items-center gap-0.5"
                          >
                            <Mail className="w-3 h-3" />
                            Email
                          </a>
                          <Badge variant="outline" className={`text-[9px] px-1 py-0 ${getConfidenceBadge(dm.email_confidence)}`}>
                            {dm.email_confidence || 'unverified'}
                          </Badge>
                        </div>
                      )}
                      {dm.phone && (
                        <a 
                          href={`tel:${dm.phone}`} 
                          className="text-xs text-primary hover:underline flex items-center gap-0.5"
                        >
                          <Phone className="w-3 h-3" />
                          Call
                        </a>
                      )}
                      {dm.linkedin_url && (
                        <a 
                          href={dm.linkedin_url}
                          target="_blank"
                          rel="noopener noreferrer" 
                          className="text-xs text-primary hover:underline flex items-center gap-0.5"
                        >
                          <Linkedin className="w-3 h-3" />
                          LinkedIn
                        </a>
                      )}
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    onClick={() => deleteDecisionMaker(dm.id)}
                  >
                    <Trash2 className="w-3 h-3 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};

export default DecisionMakersCard;
