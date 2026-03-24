import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import {
  Terminal, Copy, Download, CheckCircle, XCircle, Clock,
  Monitor, Wifi, WifiOff, Shield
} from 'lucide-react';
import { format, differenceInMinutes } from 'date-fns';

interface AgentSetupPanelProps {
  deviceId: string;
  deviceName: string;
  apiKey: string | null;
  ipAddress?: string | null;
  lastMetricAt?: string | null;
  status: string;
  compact?: boolean;
}

const AgentSetupPanel: React.FC<AgentSetupPanelProps> = ({
  deviceId, deviceName, apiKey, ipAddress, lastMetricAt, status, compact = false,
}) => {
  const { toast } = useToast();
  const [osPlatform, setOsPlatform] = useState<'linux' | 'windows'>('linux');

  const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/monitor-ingest`;

  const copyToClipboard = (text: string, label?: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label || 'Value'} copied to clipboard` });
  };

  const isConnected = status === 'online';
  const isStale = lastMetricAt ? differenceInMinutes(new Date(), new Date(lastMetricAt)) > 10 : false;
  const neverConnected = !lastMetricAt;

  const connectionStatus = isConnected && !isStale
    ? { label: 'Connected', icon: <Wifi className="w-4 h-4" />, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' }
    : isStale
    ? { label: 'Stale', icon: <Clock className="w-4 h-4" />, color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800' }
    : { label: 'Not Connected', icon: <WifiOff className="w-4 h-4" />, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' };

  const linuxConfig = `# cybaem-agent.conf
AGENT_API_URL="${apiUrl}"
AGENT_DEVICE_ID="${deviceId}"
AGENT_API_KEY="${apiKey || 'YOUR_API_KEY'}"
AGENT_INTERVAL=60
AGENT_METRICS="cpu,ram,disk,uptime"`;

  const windowsConfig = `# cybaem-agent.ini
[agent]
api_url=${apiUrl}
device_id=${deviceId}
api_key=${apiKey || 'YOUR_API_KEY'}
interval=60
metrics=cpu,ram,disk,uptime`;

  const linuxInstall = `# Step 1: Download the agent
curl -sL https://agent.cybaem.com/install.sh -o cybaem-agent.sh

# Step 2: Make executable
chmod +x cybaem-agent.sh

# Step 3: Install with your config
sudo ./cybaem-agent.sh install \\
  --api-url "${apiUrl}" \\
  --device-id "${deviceId}" \\
  --api-key "${apiKey || 'YOUR_API_KEY'}"

# Step 4: Start the service
sudo systemctl start cybaem-agent
sudo systemctl enable cybaem-agent

# Step 5: Verify connection
sudo systemctl status cybaem-agent`;

  const windowsInstall = `# Step 1: Download the agent (Run PowerShell as Admin)
Invoke-WebRequest -Uri "https://agent.cybaem.com/CybaemAgent.msi" -OutFile "CybaemAgent.msi"

# Step 2: Install with config
msiexec /i CybaemAgent.msi /quiet ^
  API_URL="${apiUrl}" ^
  DEVICE_ID="${deviceId}" ^
  API_KEY="${apiKey || 'YOUR_API_KEY'}"

# Step 3: Start the service
Start-Service CybaemAgent

# Step 4: Verify connection
Get-Service CybaemAgent`;

  const testPayload = `curl -X POST "${apiUrl}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "device_id": "${deviceId}",
    "api_key": "${apiKey || 'YOUR_API_KEY'}",
    "cpu": 45.2,
    "ram": 62.8,
    "disk": 71.0,
    "uptime_hours": 120
  }'`;

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Connection Status */}
      <div className={`flex items-center justify-between rounded-lg border p-3 ${connectionStatus.bg}`}>
        <div className="flex items-center gap-2">
          <span className={connectionStatus.color}>{connectionStatus.icon}</span>
          <div>
            <p className={`text-sm font-semibold ${connectionStatus.color}`}>{connectionStatus.label}</p>
            <p className="text-xs text-muted-foreground">
              {neverConnected ? 'Agent has never sent data' :
               lastMetricAt ? `Last seen: ${format(new Date(lastMetricAt), 'dd MMM yyyy HH:mm')}` : 'Unknown'}
            </p>
          </div>
        </div>
        {isConnected && !isStale && <CheckCircle className="w-5 h-5 text-green-500" />}
      </div>

      {/* Agent Download */}
      <Card>
        <CardHeader className={compact ? 'pb-2 p-3' : 'pb-2'}>
          <CardTitle className="text-sm flex items-center gap-2"><Download className="w-4 h-4" /> Agent Download</CardTitle>
          <CardDescription className="text-xs">Download and install the monitoring agent on your device.</CardDescription>
        </CardHeader>
        <CardContent className={compact ? 'p-3 pt-0' : ''}>
          <div className="flex gap-2">
            <Button
              variant={osPlatform === 'linux' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setOsPlatform('linux')}
              className="flex-1"
            >
              <Terminal className="w-3 h-3 mr-1" /> Linux / macOS
            </Button>
            <Button
              variant={osPlatform === 'windows' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setOsPlatform('windows')}
              className="flex-1"
            >
              <Monitor className="w-3 h-3 mr-1" /> Windows
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Configuration */}
      <Card>
        <CardHeader className={compact ? 'pb-2 p-3' : 'pb-2'}>
          <CardTitle className="text-sm flex items-center gap-2"><Shield className="w-4 h-4" /> Auto Configuration</CardTitle>
          <CardDescription className="text-xs">Unique credentials generated for this device.</CardDescription>
        </CardHeader>
        <CardContent className={`space-y-2 ${compact ? 'p-3 pt-0' : ''}`}>
          {[
            { label: 'API Endpoint', value: apiUrl },
            { label: 'Device ID', value: deviceId },
            { label: 'API Key', value: apiKey || 'Not generated', masked: apiKey ? `${apiKey.slice(0, 8)}${'•'.repeat(16)}` : 'Not generated' },
          ].map(item => (
            <div key={item.label} className="flex items-center justify-between bg-muted/50 rounded p-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium text-muted-foreground">{item.label}</p>
                <code className="text-xs block truncate">{item.masked || item.value}</code>
              </div>
              <Button size="sm" variant="ghost" className="h-7 px-2 shrink-0" onClick={() => copyToClipboard(item.value, item.label)}>
                <Copy className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Installation Guide */}
      <Card>
        <CardHeader className={compact ? 'pb-2 p-3' : 'pb-2'}>
          <CardTitle className="text-sm flex items-center gap-2"><Terminal className="w-4 h-4" /> Installation Guide</CardTitle>
        </CardHeader>
        <CardContent className={compact ? 'p-3 pt-0' : ''}>
          <Tabs defaultValue="install">
            <TabsList className="h-8">
              <TabsTrigger value="install" className="text-xs h-7">Install</TabsTrigger>
              <TabsTrigger value="config" className="text-xs h-7">Config File</TabsTrigger>
              <TabsTrigger value="test" className="text-xs h-7">Test</TabsTrigger>
            </TabsList>
            <TabsContent value="install" className="mt-2">
              <div className="relative">
                <pre className="bg-muted/70 rounded-lg p-3 text-xs overflow-x-auto max-h-52 whitespace-pre-wrap font-mono">
                  {osPlatform === 'linux' ? linuxInstall : windowsInstall}
                </pre>
                <Button
                  size="sm" variant="ghost"
                  className="absolute top-1 right-1 h-7 px-2"
                  onClick={() => copyToClipboard(osPlatform === 'linux' ? linuxInstall : windowsInstall, 'Install script')}
                >
                  <Copy className="w-3 h-3" />
                </Button>
              </div>
            </TabsContent>
            <TabsContent value="config" className="mt-2">
              <div className="relative">
                <pre className="bg-muted/70 rounded-lg p-3 text-xs overflow-x-auto max-h-52 whitespace-pre-wrap font-mono">
                  {osPlatform === 'linux' ? linuxConfig : windowsConfig}
                </pre>
                <Button
                  size="sm" variant="ghost"
                  className="absolute top-1 right-1 h-7 px-2"
                  onClick={() => copyToClipboard(osPlatform === 'linux' ? linuxConfig : windowsConfig, 'Config file')}
                >
                  <Copy className="w-3 h-3" />
                </Button>
              </div>
            </TabsContent>
            <TabsContent value="test" className="mt-2">
              <p className="text-xs text-muted-foreground mb-2">Send a test payload to verify the connection:</p>
              <div className="relative">
                <pre className="bg-muted/70 rounded-lg p-3 text-xs overflow-x-auto max-h-52 whitespace-pre-wrap font-mono">
                  {testPayload}
                </pre>
                <Button
                  size="sm" variant="ghost"
                  className="absolute top-1 right-1 h-7 px-2"
                  onClick={() => copyToClipboard(testPayload, 'Test command')}
                >
                  <Copy className="w-3 h-3" />
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentSetupPanel;
