import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClient } from '@/contexts/ClientContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Globe, 
  Clock, 
  CheckCircle2, 
  ExternalLink, 
  FileText, 
  LogOut,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { formatDistanceToNow, differenceInSeconds, differenceInHours, differenceInMinutes } from 'date-fns';

const ClientDashboard = () => {
  const navigate = useNavigate();
  const { clientData, isLoading, logout, refreshData } = useClient();

  useEffect(() => {
    if (!isLoading && !clientData) {
      navigate('/client/login');
    }
  }, [isLoading, clientData, navigate]);

  useEffect(() => {
    // Refresh data every 30 seconds for live updates
    const interval = setInterval(() => {
      refreshData();
    }, 30000);
    return () => clearInterval(interval);
  }, [refreshData]);

  if (isLoading || !clientData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const sla = clientData.delivery_sla;
  const details = clientData.client_details;
  const isDetailsSubmitted = details?.submitted_at != null;
  const isWebsiteLive = sla?.website_live_time != null;
  const hasStarted = sla?.start_time != null;

  const getStatus = () => {
    if (isWebsiteLive) return { label: 'Website Live', variant: 'default' as const, color: 'bg-green-500' };
    if (hasStarted) return { label: 'In Progress', variant: 'secondary' as const, color: 'bg-blue-500' };
    if (isDetailsSubmitted) return { label: 'Awaiting Start', variant: 'secondary' as const, color: 'bg-yellow-500' };
    return { label: 'Details Required', variant: 'destructive' as const, color: 'bg-red-500' };
  };

  const status = getStatus();

  const getTimeRemaining = () => {
    if (!sla?.deadline || isWebsiteLive) return null;
    
    const deadline = new Date(sla.deadline);
    const now = new Date();
    const totalSeconds = differenceInSeconds(deadline, now);
    
    if (totalSeconds <= 0) return { text: 'Deadline passed', isUrgent: true };
    
    const hours = differenceInHours(deadline, now);
    const minutes = differenceInMinutes(deadline, now) % 60;
    const seconds = totalSeconds % 60;
    
    return {
      text: `${hours}h ${minutes}m ${seconds}s`,
      hours,
      isUrgent: hours < 1
    };
  };

  const timeRemaining = getTimeRemaining();

  const handleLogout = () => {
    logout();
    navigate('/client/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Globe className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-semibold text-lg leading-tight">{clientData.business_name}</h1>
              <p className="text-xs text-muted-foreground">Client Portal</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout}>
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 space-y-4">
        {/* Status Card */}
        <Card className="overflow-hidden">
          <div className={`h-2 ${status.color}`} />
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Website Status</CardTitle>
              <Badge variant={status.variant}>{status.label}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {isWebsiteLive && clientData.website_url ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="font-medium">Your website is live!</span>
                </div>
                <a
                  href={clientData.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 p-3 bg-primary/5 rounded-lg hover:bg-primary/10 transition-colors"
                >
                  <ExternalLink className="h-5 w-5 text-primary" />
                  <span className="text-primary font-medium truncate">{clientData.website_url}</span>
                </a>
              </div>
            ) : timeRemaining ? (
              <div className="text-center py-4">
                <p className="text-sm text-muted-foreground mb-2">Time Remaining</p>
                <div className={`text-4xl font-mono font-bold ${timeRemaining.isUrgent ? 'text-destructive' : 'text-foreground'}`}>
                  {timeRemaining.text}
                </div>
                {timeRemaining.isUrgent && (
                  <div className="flex items-center justify-center gap-1 mt-2 text-destructive">
                    <AlertCircle className="h-4 w-4" />
                    <span className="text-sm">Urgent: Less than 1 hour remaining</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-5 w-5" />
                <span>Timer starts after details are submitted</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Timeline */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Delivery Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <TimelineItem
                completed={true}
                label="Deal Confirmed"
                sublabel="Payment received"
              />
              <TimelineItem
                completed={isDetailsSubmitted}
                label="Business Details"
                sublabel={isDetailsSubmitted ? 'Submitted' : 'Pending submission'}
                action={!isDetailsSubmitted && (
                  <Button size="sm" onClick={() => navigate('/client/submit-details')}>
                    Submit Now
                  </Button>
                )}
              />
              <TimelineItem
                completed={hasStarted}
                label="Development Started"
                sublabel={hasStarted && sla?.start_time 
                  ? `Started ${formatDistanceToNow(new Date(sla.start_time), { addSuffix: true })}`
                  : 'Waiting for details'
                }
              />
              <TimelineItem
                completed={isWebsiteLive}
                label="Website Live"
                sublabel={isWebsiteLive && sla?.website_live_time
                  ? `Completed ${formatDistanceToNow(new Date(sla.website_live_time), { addSuffix: true })}`
                  : 'In progress'
                }
                isLast
              />
            </div>
          </CardContent>
        </Card>

        {/* Details Status */}
        {isDetailsSubmitted && details && (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Submitted Details</CardTitle>
                <Badge variant="outline">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Submitted
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {details.logo_url && (
                <div className="flex items-center gap-3">
                  <img src={details.logo_url} alt="Logo" className="h-12 w-12 object-contain rounded-lg bg-slate-100" />
                  <span className="text-sm text-muted-foreground">Logo uploaded</span>
                </div>
              )}
              {details.selected_template && (
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Template: {details.selected_template}</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Submit Details CTA */}
        {!isDetailsSubmitted && (
          <Button 
            className="w-full h-14 text-lg" 
            onClick={() => navigate('/client/submit-details')}
          >
            <FileText className="h-5 w-5 mr-2" />
            Submit Business Details
          </Button>
        )}
      </main>
    </div>
  );
};

const TimelineItem = ({ 
  completed, 
  label, 
  sublabel, 
  action, 
  isLast = false 
}: { 
  completed: boolean; 
  label: string; 
  sublabel: string; 
  action?: React.ReactNode;
  isLast?: boolean;
}) => (
  <div className="flex gap-3">
    <div className="flex flex-col items-center">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
        completed ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-400'
      }`}>
        {completed ? <CheckCircle2 className="h-5 w-5" /> : <div className="w-3 h-3 rounded-full bg-current" />}
      </div>
      {!isLast && <div className={`w-0.5 h-8 ${completed ? 'bg-green-500' : 'bg-slate-200'}`} />}
    </div>
    <div className="flex-1 pb-4">
      <p className={`font-medium ${completed ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</p>
      <p className="text-sm text-muted-foreground">{sublabel}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  </div>
);

export default ClientDashboard;
