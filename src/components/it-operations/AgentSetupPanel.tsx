import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  Terminal, Copy, Download, CheckCircle, XCircle, Clock,
  Monitor, Wifi, WifiOff, Shield, Zap, RefreshCw, Package,
  ChevronRight, Loader2, Server, Cloud, Laptop, ArrowRight,
  Check, Circle, ExternalLink
} from 'lucide-react';
import { format, differenceInMinutes } from 'date-fns';

interface AgentSetupPanelProps {
  deviceId: string;
  deviceName: string;
  apiKey: string | null;
  ipAddress?: string | null;
  lastMetricAt?: string | null;
  status: string;
  agentVersion?: string | null;
  compact?: boolean;
}

type Environment = 'windows' | 'linux' | 'cloud';
type Step = 1 | 2 | 3;

const AgentSetupPanel = React.forwardRef<HTMLDivElement, AgentSetupPanelProps>(({
  deviceId, deviceName, apiKey, ipAddress, lastMetricAt, status, agentVersion, compact = false,
}, ref) => {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [selectedEnv, setSelectedEnv] = useState<Environment | null>(null);
  const [verifying, setVerifying] = useState(false);

  const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/monitor-ingest`;
  const registerUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agent-register`;
  const tenantApiKey = import.meta.env.VITE_SUPABASE_PROJECT_ID || '';

  const isConnected = status === 'online';
  const isStale = lastMetricAt ? differenceInMinutes(new Date(), new Date(lastMetricAt)) > 10 : false;
  const neverConnected = !lastMetricAt;
  const isOnline = isConnected && !isStale;

  const copyToClipboard = (text: string, label?: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label || 'Value'} copied` });
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ─── Scripts ───
  const linuxInstallCmd = `curl -sSL "${registerUrl}" \\
  -X POST -H "Content-Type: application/json" \\
  -d '{"hostname":"'$(hostname)'","mac_address":"'$(cat /sys/class/net/$(ip route show default | awk '/default/ {print $5}')/address 2>/dev/null || echo unknown)'","os_name":"'$(uname -s)'","os_version":"'$(uname -r)'","ip_address":"'$(hostname -I | awk '{print $1}')'","device_type":"server","agent_version":"1.0.0","tenant_api_key":"${tenantApiKey}"}' \\
  && echo "\\n✅ Device registered. Agent will start sending metrics."`;

  const linuxFullScript = `#!/bin/bash
set -e
echo "🚀 Installing Cybaem Nova Agent..."

REGISTER_URL="${registerUrl}"
API_URL="${apiUrl}"
TENANT_KEY="${tenantApiKey}"

HOSTNAME_VAL=$(hostname)
MAC=$(cat /sys/class/net/$(ip route show default | awk '/default/ {print $5}')/address 2>/dev/null || echo "unknown")
OS_NAME=$(uname -s)
OS_VER=$(uname -r)
IP=$(hostname -I | awk '{print $1}')

echo "📡 Registering device..."
RESPONSE=$(curl -sSL "$REGISTER_URL" -X POST -H "Content-Type: application/json" \\
  -d "{\\"hostname\\": \\"$HOSTNAME_VAL\\", \\"mac_address\\": \\"$MAC\\", \\"os_name\\": \\"$OS_NAME\\", \\"os_version\\": \\"$OS_VER\\", \\"ip_address\\": \\"$IP\\", \\"device_type\\": \\"server\\", \\"agent_version\\": \\"1.0.0\\", \\"tenant_api_key\\": \\"$TENANT_KEY\\"}")

DEVICE_ID=$(echo "$RESPONSE" | grep -o '"device_id":"[^"]*"' | cut -d'"' -f4)
API_KEY=$(echo "$RESPONSE" | grep -o '"api_key":"[^"]*"' | cut -d'"' -f4)

if [ -z "$DEVICE_ID" ]; then echo "❌ Registration failed"; exit 1; fi

sudo mkdir -p /etc/nova-agent
sudo tee /etc/nova-agent/config.json > /dev/null << EOF
{"api_url":"$API_URL","device_id":"$DEVICE_ID","api_key":"$API_KEY","interval":60,"metrics":["cpu","ram","disk","uptime"],"auto_update":true,"version_check_url":"${registerUrl}?action=version"}
EOF

sudo tee /etc/systemd/system/nova-agent.service > /dev/null << EOF
[Unit]
Description=Cybaem Nova Monitoring Agent
After=network.target
[Service]
Type=simple
ExecStart=/usr/local/bin/nova-agent --config /etc/nova-agent/config.json
Restart=always
RestartSec=10
[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload && sudo systemctl enable nova-agent && sudo systemctl start nova-agent
echo "✅ Agent installed and running for $HOSTNAME_VAL ($DEVICE_ID)"`;

  const windowsInstallCmd = `# Run in PowerShell as Administrator
$r = Invoke-RestMethod -Uri "${registerUrl}" -Method Post -ContentType "application/json" -Body (@{hostname=$env:COMPUTERNAME;mac_address=(Get-NetAdapter|Where-Object Status -eq Up|Select -First 1).MacAddress;os_name="Windows";os_version=(Get-CimInstance Win32_OperatingSystem).Version;ip_address=(Get-NetIPAddress -AddressFamily IPv4|Where-Object InterfaceAlias -notmatch Loopback|Select -First 1).IPAddress;device_type="desktop";agent_version="1.0.0";tenant_api_key="${tenantApiKey}"}|ConvertTo-Json)
Write-Host "✅ Registered: $($r.device_id)" -ForegroundColor Green`;

  const windowsFullScript = `# Cybaem Nova Agent - Windows Installer
# Run as Administrator
$ErrorActionPreference = "Stop"
Write-Host "🚀 Installing Cybaem Nova Agent..." -ForegroundColor Cyan

$RegisterUrl = "${registerUrl}"
$ApiUrl = "${apiUrl}"
$TenantKey = "${tenantApiKey}"

$Body = @{
  hostname = $env:COMPUTERNAME
  mac_address = (Get-NetAdapter | Where-Object Status -eq 'Up' | Select-Object -First 1).MacAddress
  os_name = "Windows"
  os_version = (Get-CimInstance Win32_OperatingSystem).Version
  ip_address = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object InterfaceAlias -notmatch 'Loopback' | Select-Object -First 1).IPAddress
  device_type = "desktop"
  agent_version = "1.0.0"
  tenant_api_key = $TenantKey
} | ConvertTo-Json

Write-Host "📡 Registering device..." -ForegroundColor Yellow
$Response = Invoke-RestMethod -Uri $RegisterUrl -Method Post -Body $Body -ContentType "application/json"

$ConfigDir = "C:\\ProgramData\\nova-agent"
New-Item -Path $ConfigDir -ItemType Directory -Force | Out-Null

@{
  api_url = $ApiUrl; device_id = $Response.device_id; api_key = $Response.api_key
  interval = 60; metrics = @("cpu","ram","disk","uptime"); auto_update = $true
  version_check_url = "${registerUrl}?action=version"
} | ConvertTo-Json | Set-Content "$ConfigDir\\config.json"

sc.exe create "NovaAgent" binPath= "C:\\Program Files\\NovaAgent\\nova-agent.exe --config $ConfigDir\\config.json" start= auto
sc.exe start "NovaAgent"
Write-Host "✅ Agent installed on $env:COMPUTERNAME ($($Response.device_id))" -ForegroundColor Green`;

  const handleVerify = () => {
    setVerifying(true);
    setTimeout(() => setVerifying(false), 3000);
  };

  useEffect(() => {
    if (isOnline && currentStep === 3) {
      setVerifying(false);
    }
  }, [isOnline, currentStep]);

  const environments: { id: Environment; label: string; desc: string; icon: React.ReactNode }[] = [
    { id: 'windows', label: 'Windows', desc: 'Windows 10/11, Server 2016+', icon: <Monitor className="w-6 h-6" /> },
    { id: 'linux', label: 'Linux', desc: 'Ubuntu, Debian, RHEL, CentOS', icon: <Terminal className="w-6 h-6" /> },
    { id: 'cloud', label: 'Cloud / Docker', desc: 'AWS, Azure, GCP, Containers', icon: <Cloud className="w-6 h-6" /> },
  ];

  const steps = [
    { num: 1, label: 'Environment' },
    { num: 2, label: 'Install Agent' },
    { num: 3, label: 'Verify' },
  ];

  const configItems = [
    { label: 'API URL', value: apiUrl },
    { label: 'API Key', value: apiKey || 'Auto-generated on install', display: apiKey ? `${apiKey.slice(0, 8)}••••••••` : 'Auto-generated on install' },
    { label: 'Tenant Key', value: tenantApiKey, display: `${tenantApiKey.slice(0, 8)}••••••••` },
    { label: 'Auto-Registration', value: 'Enabled', display: 'Enabled', static: true },
  ];

  return (
    <div ref={ref} className="max-w-3xl mx-auto space-y-6">
      {/* ─── Header ─── */}
      <div className="text-center space-y-1">
        <h2 className="text-xl font-bold tracking-tight">Agent Setup</h2>
        <p className="text-sm text-muted-foreground">Install the monitoring agent to start collecting metrics in minutes.</p>
      </div>

      {/* ─── Stepper ─── */}
      <div className="flex items-center justify-center gap-0">
        {steps.map((s, i) => {
          const done = currentStep > s.num;
          const active = currentStep === s.num;
          return (
            <React.Fragment key={s.num}>
              <button
                onClick={() => {
                  if (s.num === 1) setCurrentStep(1);
                  else if (s.num === 2 && selectedEnv) setCurrentStep(2);
                  else if (s.num === 3 && selectedEnv) setCurrentStep(3);
                }}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all',
                  active && 'bg-primary text-primary-foreground shadow-md',
                  done && 'bg-primary/10 text-primary',
                  !active && !done && 'text-muted-foreground'
                )}
              >
                <span className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all',
                  active && 'border-primary-foreground bg-primary-foreground/20 text-primary-foreground',
                  done && 'border-primary bg-primary text-primary-foreground',
                  !active && !done && 'border-muted-foreground/30'
                )}>
                  {done ? <Check className="w-3.5 h-3.5" /> : s.num}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </button>
              {i < steps.length - 1 && (
                <div className={cn('w-12 h-0.5 rounded-full mx-1', done ? 'bg-primary' : 'bg-border')} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* ─── Step 1: Select Environment ─── */}
      {currentStep === 1 && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <Card className="border-dashed">
            <CardContent className="pt-6">
              <p className="text-sm font-medium mb-4">Select your environment</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {environments.map(env => (
                  <button
                    key={env.id}
                    onClick={() => setSelectedEnv(env.id)}
                    className={cn(
                      'group flex flex-col items-center gap-3 p-5 rounded-xl border-2 transition-all text-center hover:shadow-md',
                      selectedEnv === env.id
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-border hover:border-primary/40'
                    )}
                  >
                    <div className={cn(
                      'p-3 rounded-xl transition-colors',
                      selectedEnv === env.id ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground group-hover:text-foreground'
                    )}>
                      {env.icon}
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{env.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{env.desc}</p>
                    </div>
                    {selectedEnv === env.id && (
                      <CheckCircle className="w-4 h-4 text-primary" />
                    )}
                  </button>
                ))}
              </div>
              <div className="flex justify-end mt-6">
                <Button
                  disabled={!selectedEnv}
                  onClick={() => setCurrentStep(2)}
                  className="gap-2"
                >
                  Continue <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ─── Step 2: Install ─── */}
      {currentStep === 2 && selectedEnv && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {/* Config at a glance */}
          <Card>
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-primary" />
                <p className="text-sm font-semibold">Configuration</p>
                <Badge variant="secondary" className="text-[10px] ml-auto">Auto-configured</Badge>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {configItems.map(item => (
                  <div key={item.label} className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{item.label}</p>
                      <code className="text-xs truncate block">{item.display || item.value}</code>
                    </div>
                    {!item.static && (
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 shrink-0" onClick={() => copyToClipboard(item.value, item.label)}>
                        <Copy className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Downloads */}
          <Card>
            <CardContent className="pt-5 pb-4">
              <div className="flex items-center gap-2 mb-4">
                <Download className="w-4 h-4 text-primary" />
                <p className="text-sm font-semibold">Download & Install</p>
              </div>

              {(selectedEnv === 'linux' || selectedEnv === 'cloud') && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => { downloadFile(linuxFullScript, 'nova-agent-install.sh', 'text/x-shellscript'); toast({ title: 'Downloaded nova-agent-install.sh' }); }}>
                      <Download className="w-3.5 h-3.5 mr-1.5" /> Download .sh Installer
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => copyToClipboard(linuxInstallCmd, 'Quick install command')}>
                      <Copy className="w-3.5 h-3.5 mr-1.5" /> Copy Quick Install
                    </Button>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-2 text-muted-foreground">Or run this command:</p>
                    <div className="relative group">
                      <pre className="bg-[hsl(var(--muted))] text-foreground rounded-xl p-4 text-xs font-mono overflow-x-auto leading-relaxed border">
                        <span className="text-muted-foreground select-none">$ </span>
                        {`sudo bash nova-agent-install.sh`}
                      </pre>
                      <Button size="sm" variant="secondary" className="absolute top-2 right-2 h-7 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => copyToClipboard('sudo bash nova-agent-install.sh', 'Command')}>
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-2 text-muted-foreground">One-line auto-register & install:</p>
                    <div className="relative group">
                      <pre className="bg-[hsl(var(--muted))] text-foreground rounded-xl p-4 text-[11px] font-mono overflow-x-auto leading-relaxed border max-h-40">
                        {linuxInstallCmd}
                      </pre>
                      <Button size="sm" variant="secondary" className="absolute top-2 right-2 h-7 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => copyToClipboard(linuxInstallCmd, 'Install command')}>
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {selectedEnv === 'windows' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => { window.open('/downloads/nova-agent-installer.exe', '_blank'); toast({ title: 'EXE download started' }); }}>
                      <Download className="w-3.5 h-3.5 mr-1.5" /> Download .exe Installer
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { downloadFile(windowsFullScript, 'nova-agent-install.ps1', 'text/plain'); toast({ title: 'Downloaded .ps1 script' }); }}>
                      <Download className="w-3.5 h-3.5 mr-1.5" /> Download .ps1 Script
                    </Button>
                  </div>
                  <div>
                    <p className="text-xs font-medium mb-2 text-muted-foreground">Or run in PowerShell (Admin):</p>
                    <div className="relative group">
                      <pre className="bg-[hsl(var(--muted))] text-foreground rounded-xl p-4 text-[11px] font-mono overflow-x-auto leading-relaxed border max-h-48">
                        {windowsInstallCmd}
                      </pre>
                      <Button size="sm" variant="secondary" className="absolute top-2 right-2 h-7 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => copyToClipboard(windowsInstallCmd, 'PowerShell command')}>
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Service management */}
          <Card>
            <CardContent className="pt-5 pb-4">
              <details className="group">
                <summary className="flex items-center gap-2 cursor-pointer text-sm font-semibold list-none">
                  <Terminal className="w-4 h-4 text-primary" />
                  Service Management
                  <ChevronRight className="w-4 h-4 ml-auto transition-transform group-open:rotate-90 text-muted-foreground" />
                </summary>
                <div className="mt-3">
                  <pre className="bg-[hsl(var(--muted))] text-foreground rounded-xl p-4 text-xs font-mono overflow-x-auto border leading-relaxed">
{selectedEnv === 'windows' ? `# PowerShell (Admin)
Start-Service NovaAgent
Stop-Service NovaAgent
Restart-Service NovaAgent
Get-Service NovaAgent` : `# systemctl commands
sudo systemctl start nova-agent
sudo systemctl stop nova-agent
sudo systemctl restart nova-agent
sudo systemctl status nova-agent
sudo journalctl -u nova-agent -f`}
                  </pre>
                </div>
              </details>
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setCurrentStep(1)}>← Back</Button>
            <Button onClick={() => setCurrentStep(3)} className="gap-2">
              Verify Connection <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ─── Step 3: Verify ─── */}
      {currentStep === 3 && (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <Card className={cn(
            'border-2 transition-colors',
            isOnline ? 'border-green-500/50 bg-green-50/30 dark:bg-green-950/10' : 'border-border'
          )}>
            <CardContent className="pt-6 pb-6">
              <div className="text-center space-y-4">
                {/* Status indicator */}
                <div className="flex justify-center">
                  {isOnline ? (
                    <div className="relative">
                      <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
                      </div>
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full animate-ping" />
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full" />
                    </div>
                  ) : verifying ? (
                    <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                      <Loader2 className="w-10 h-10 text-primary animate-spin" />
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
                      <Wifi className="w-10 h-10 text-muted-foreground" />
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-bold">
                    {isOnline ? 'Agent Connected!' : verifying ? 'Waiting for agent...' : 'Waiting for connection'}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {isOnline
                      ? `${deviceName} is reporting metrics successfully.`
                      : verifying
                        ? 'Looking for the agent to send its first heartbeat...'
                        : 'Install the agent and it will appear here automatically.'}
                  </p>
                </div>

                {/* Device info when connected */}
                {isOnline && (
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <Badge variant="outline" className="gap-1.5 py-1">
                      <Server className="w-3 h-3" /> {deviceName}
                    </Badge>
                    {agentVersion && (
                      <Badge variant="outline" className="gap-1.5 py-1">
                        <Package className="w-3 h-3" /> v{agentVersion}
                      </Badge>
                    )}
                    {lastMetricAt && (
                      <Badge variant="outline" className="gap-1.5 py-1">
                        <Clock className="w-3 h-3" /> {format(new Date(lastMetricAt), 'HH:mm:ss')}
                      </Badge>
                    )}
                    {ipAddress && (
                      <Badge variant="outline" className="gap-1.5 py-1">
                        <Wifi className="w-3 h-3" /> {ipAddress}
                      </Badge>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="flex justify-center gap-3 pt-2">
                  {!isOnline && (
                    <Button onClick={handleVerify} disabled={verifying} className="gap-2">
                      {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                      {verifying ? 'Checking...' : 'Check Connection'}
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Test command */}
          {!isOnline && (
            <Card>
              <CardContent className="pt-5 pb-4">
                <p className="text-xs font-medium text-muted-foreground mb-2">Send a test payload manually:</p>
                <div className="relative group">
                  <pre className="bg-[hsl(var(--muted))] text-foreground rounded-xl p-4 text-[11px] font-mono overflow-x-auto border leading-relaxed">
{`curl -X POST "${apiUrl}" \\
  -H "Content-Type: application/json" \\
  -d '{"device_id":"${deviceId}","api_key":"${apiKey || 'YOUR_KEY'}","cpu":45.2,"ram":62.8,"disk":71.0,"uptime_hours":120}'`}
                  </pre>
                  <Button size="sm" variant="secondary" className="absolute top-2 right-2 h-7 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => copyToClipboard(`curl -X POST "${apiUrl}" -H "Content-Type: application/json" -d '{"device_id":"${deviceId}","api_key":"${apiKey || 'YOUR_KEY'}","cpu":45.2,"ram":62.8,"disk":71.0,"uptime_hours":120}'`, 'Test command')}>
                    <Copy className="w-3 h-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setCurrentStep(2)}>← Back to Install</Button>
          </div>
        </div>
      )}
    </div>
  );
});

AgentSetupPanel.displayName = 'AgentSetupPanel';

export default AgentSetupPanel;
