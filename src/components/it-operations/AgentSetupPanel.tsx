import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import {
  Terminal, Copy, Download, CheckCircle, XCircle, Clock,
  Monitor, Wifi, WifiOff, Shield, Zap, RefreshCw, Package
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

const AgentSetupPanel = React.forwardRef<HTMLDivElement, AgentSetupPanelProps>(({
  deviceId, deviceName, apiKey, ipAddress, lastMetricAt, status, agentVersion, compact = false,
}, ref) => {
  const { toast } = useToast();
  const [osPlatform, setOsPlatform] = useState<'linux' | 'windows'>('linux');
  const [installMode, setInstallMode] = useState<'interactive' | 'silent'>('interactive');

  const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/monitor-ingest`;
  const registerUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agent-register`;
  const tenantApiKey = import.meta.env.VITE_SUPABASE_PROJECT_ID || '';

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

  // ─── One-Click Install Scripts ───
  const linuxOneClick = `curl -sSL "${registerUrl}" \\
  -X POST -H "Content-Type: application/json" \\
  -d "{\\"hostname\\": \\"$(hostname)\\", \\
       \\"mac_address\\": \\"$(cat /sys/class/net/$(ip route show default | awk '/default/ {print $5}')/address 2>/dev/null || echo 'unknown')\\", \\
       \\"os_name\\": \\"$(uname -s)\\", \\
       \\"os_version\\": \\"$(uname -r)\\", \\
       \\"ip_address\\": \\"$(hostname -I | awk '{print $1}')\\", \\
       \\"device_type\\": \\"server\\", \\
       \\"agent_version\\": \\"1.0.0\\", \\
       \\"tenant_api_key\\": \\"${tenantApiKey}\\"}" | tee /tmp/nova-register.json

# Extract credentials and install
DEVICE_ID=$(cat /tmp/nova-register.json | grep -o '"device_id":"[^"]*"' | cut -d'"' -f4)
API_KEY=$(cat /tmp/nova-register.json | grep -o '"api_key":"[^"]*"' | cut -d'"' -f4)

sudo mkdir -p /etc/nova-agent
cat > /tmp/nova-config.json << EOF
{
  "api_url": "${apiUrl}",
  "device_id": "$DEVICE_ID",
  "api_key": "$API_KEY",
  "interval": 60,
  "metrics": ["cpu", "ram", "disk", "uptime"],
  "auto_update": true,
  "version_check_url": "${registerUrl}?action=version"
}
EOF
sudo mv /tmp/nova-config.json /etc/nova-agent/config.json

echo "✅ Device registered: $DEVICE_ID"
echo "📁 Config saved to /etc/nova-agent/config.json"`;

  const linuxSilent = `#!/bin/bash
# Silent bulk deployment script
# Usage: ./install.sh --silent --tenant-key=${tenantApiKey}

TENANT_KEY="${tenantApiKey}"
API_URL="${apiUrl}"
REGISTER_URL="${registerUrl}"

# Auto-detect system info
HOSTNAME=$(hostname)
MAC=$(cat /sys/class/net/$(ip route show default | awk '/default/ {print $5}')/address 2>/dev/null || echo "unknown")
OS_NAME=$(uname -s)
OS_VER=$(uname -r)
IP=$(hostname -I | awk '{print $1}')

# Register device
RESPONSE=$(curl -sSL "$REGISTER_URL" \\
  -X POST -H "Content-Type: application/json" \\
  -d "{\\"hostname\\": \\"$HOSTNAME\\", \\"mac_address\\": \\"$MAC\\", \\
       \\"os_name\\": \\"$OS_NAME\\", \\"os_version\\": \\"$OS_VER\\", \\
       \\"ip_address\\": \\"$IP\\", \\"device_type\\": \\"server\\", \\
       \\"agent_version\\": \\"1.0.0\\", \\"tenant_api_key\\": \\"$TENANT_KEY\\"}")

DEVICE_ID=$(echo "$RESPONSE" | grep -o '"device_id":"[^"]*"' | cut -d'"' -f4)
API_KEY=$(echo "$RESPONSE" | grep -o '"api_key":"[^"]*"' | cut -d'"' -f4)

if [ -z "$DEVICE_ID" ]; then
  echo "❌ Registration failed"
  exit 1
fi

# Save config
sudo mkdir -p /etc/nova-agent
sudo tee /etc/nova-agent/config.json > /dev/null << EOF
{
  "api_url": "$API_URL",
  "device_id": "$DEVICE_ID",
  "api_key": "$API_KEY",
  "interval": 60,
  "metrics": ["cpu", "ram", "disk", "uptime"],
  "auto_update": true,
  "version_check_url": "${registerUrl}?action=version"
}
EOF

# Create systemd service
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

sudo systemctl daemon-reload
sudo systemctl enable nova-agent
sudo systemctl start nova-agent
echo "✅ Agent installed and started for $HOSTNAME ($DEVICE_ID)"`;

  const windowsOneClick = `# PowerShell - Run as Administrator
$RegisterUrl = "${registerUrl}"
$ApiUrl = "${apiUrl}"
$TenantKey = "${tenantApiKey}"

# Auto-detect system info
$Hostname = $env:COMPUTERNAME
$Mac = (Get-NetAdapter | Where-Object { $_.Status -eq 'Up' } | Select-Object -First 1).MacAddress
$OsName = "Windows"
$OsVer = (Get-CimInstance Win32_OperatingSystem).Version
$Ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback' } | Select-Object -First 1).IPAddress

# Register device
$Body = @{
  hostname = $Hostname; mac_address = $Mac; os_name = $OsName;
  os_version = $OsVer; ip_address = $Ip; device_type = "desktop";
  agent_version = "1.0.0"; tenant_api_key = $TenantKey
} | ConvertTo-Json

$Response = Invoke-RestMethod -Uri $RegisterUrl -Method Post -Body $Body -ContentType "application/json"
$DeviceId = $Response.device_id
$ApiKey = $Response.api_key

# Save config
$ConfigDir = "C:\\ProgramData\\nova-agent"
New-Item -Path $ConfigDir -ItemType Directory -Force | Out-Null

@{
  api_url = $ApiUrl; device_id = $DeviceId; api_key = $ApiKey;
  interval = 60; metrics = @("cpu","ram","disk","uptime");
  auto_update = $true; version_check_url = "${registerUrl}?action=version"
} | ConvertTo-Json | Set-Content "$ConfigDir\\config.json"

Write-Host "Device registered: $DeviceId" -ForegroundColor Green
Write-Host "Config saved to $ConfigDir\\config.json" -ForegroundColor Green`;

  const windowsSilent = `# Silent Install - nova-agent.exe /silent /tenantkey=${tenantApiKey}
# PowerShell bulk deployment script

param(
  [string]$TenantKey = "${tenantApiKey}"
)

$ErrorActionPreference = "Stop"
$RegisterUrl = "${registerUrl}"
$ApiUrl = "${apiUrl}"

$Hostname = $env:COMPUTERNAME
$Mac = (Get-NetAdapter | Where-Object { $_.Status -eq 'Up' } | Select-Object -First 1).MacAddress
$OsVer = (Get-CimInstance Win32_OperatingSystem).Version
$Ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback' } | Select-Object -First 1).IPAddress

$Body = @{
  hostname = $Hostname; mac_address = $Mac; os_name = "Windows";
  os_version = $OsVer; ip_address = $Ip; device_type = "desktop";
  agent_version = "1.0.0"; tenant_api_key = $TenantKey
} | ConvertTo-Json

$Response = Invoke-RestMethod -Uri $RegisterUrl -Method Post -Body $Body -ContentType "application/json"

$ConfigDir = "C:\\ProgramData\\nova-agent"
New-Item -Path $ConfigDir -ItemType Directory -Force | Out-Null

@{
  api_url = $ApiUrl; device_id = $Response.device_id; api_key = $Response.api_key;
  interval = 60; metrics = @("cpu","ram","disk","uptime"); auto_update = $true;
  version_check_url = "${registerUrl}?action=version"
} | ConvertTo-Json | Set-Content "$ConfigDir\\config.json"

# Create Windows Service
sc.exe create "NovaAgent" binPath= "C:\\Program Files\\NovaAgent\\nova-agent.exe --config $ConfigDir\\config.json" start= auto
sc.exe start "NovaAgent"

Write-Host "Agent installed silently on $Hostname" -ForegroundColor Green`;

  const manualConfig = osPlatform === 'linux'
    ? `# /etc/nova-agent/config.json
{
  "api_url": "${apiUrl}",
  "device_id": "${deviceId}",
  "api_key": "${apiKey || 'YOUR_API_KEY'}",
  "interval": 60,
  "metrics": ["cpu", "ram", "disk", "uptime"],
  "auto_update": true,
  "version_check_url": "${registerUrl}?action=version"
}`
    : `# C:\\ProgramData\\nova-agent\\config.json
{
  "api_url": "${apiUrl}",
  "device_id": "${deviceId}",
  "api_key": "${apiKey || 'YOUR_API_KEY'}",
  "interval": 60,
  "metrics": ["cpu", "ram", "disk", "uptime"],
  "auto_update": true,
  "version_check_url": "${registerUrl}?action=version"
}`;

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

  const currentScript = () => {
    if (installMode === 'silent') return osPlatform === 'linux' ? linuxSilent : windowsSilent;
    return osPlatform === 'linux' ? linuxOneClick : windowsOneClick;
  };

  return (
    <div ref={ref} className={compact ? 'space-y-3' : 'space-y-4'}>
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
        <div className="flex items-center gap-2">
          {agentVersion && (
            <Badge variant="outline" className="text-[10px]">
              <Package className="w-3 h-3 mr-1" /> v{agentVersion}
            </Badge>
          )}
          {isConnected && !isStale && <CheckCircle className="w-5 h-5 text-green-500" />}
        </div>
      </div>

      {/* Platform & Mode Selection */}
      <Card>
        <CardHeader className={compact ? 'pb-2 p-3' : 'pb-2'}>
          <CardTitle className="text-sm flex items-center gap-2"><Download className="w-4 h-4" /> Agent Setup</CardTitle>
          <CardDescription className="text-xs">One-click install with auto device registration and silent deployment support.</CardDescription>
        </CardHeader>
        <CardContent className={compact ? 'p-3 pt-0 space-y-3' : 'space-y-3'}>
          <div className="flex gap-2">
            <Button variant={osPlatform === 'linux' ? 'default' : 'outline'} size="sm" onClick={() => setOsPlatform('linux')} className="flex-1">
              <Terminal className="w-3 h-3 mr-1" /> Linux / macOS
            </Button>
            <Button variant={osPlatform === 'windows' ? 'default' : 'outline'} size="sm" onClick={() => setOsPlatform('windows')} className="flex-1">
              <Monitor className="w-3 h-3 mr-1" /> Windows
            </Button>
          </div>

          {/* Download Buttons */}
          <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Download Agent Installer
            </p>
            {osPlatform === 'linux' ? (
              <div className="flex gap-2">
                <Button size="sm" className="flex-1" onClick={() => {
                  const blob = new Blob([linuxSilent], { type: 'text/x-shellscript' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a'); a.href = url; a.download = 'nova-agent-install.sh'; a.click();
                  URL.revokeObjectURL(url);
                  toast({ title: 'Downloaded nova-agent-install.sh', description: 'Run with: sudo bash nova-agent-install.sh' });
                }}>
                  <Download className="w-3 h-3 mr-1" /> Download .sh Installer
                </Button>
                <Button size="sm" variant="outline" className="flex-1" onClick={() => {
                  const blob = new Blob([linuxOneClick], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a'); a.href = url; a.download = 'nova-agent-quick-install.sh'; a.click();
                  URL.revokeObjectURL(url);
                  toast({ title: 'Downloaded quick install script' });
                }}>
                  <Zap className="w-3 h-3 mr-1" /> Quick Install Script
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Button size="sm" className="flex-1" onClick={() => {
                  const blob = new Blob([windowsSilent], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a'); a.href = url; a.download = 'nova-agent-install.ps1'; a.click();
                  URL.revokeObjectURL(url);
                  toast({ title: 'Downloaded nova-agent-install.ps1', description: 'Run as Administrator in PowerShell' });
                }}>
                  <Download className="w-3 h-3 mr-1" /> Download .ps1 Installer
                </Button>
                <Button size="sm" variant="outline" className="flex-1" onClick={() => {
                  // Generate a .bat wrapper for easier Windows execution
                  const batContent = `@echo off\necho Installing Nova Agent...\npowershell -ExecutionPolicy Bypass -File "%~dp0nova-agent-install.ps1"\npause`;
                  const blob = new Blob([batContent], { type: 'application/bat' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a'); a.href = url; a.download = 'nova-agent-install.bat'; a.click();
                  URL.revokeObjectURL(url);
                  toast({ title: 'Downloaded nova-agent-install.bat', description: 'Double-click to run (requires .ps1 in same folder)' });
                }}>
                  <Zap className="w-3 h-3 mr-1" /> Download .bat Wrapper
                </Button>
              </div>
            )}
            <p className="text-[10px] text-muted-foreground">
              {osPlatform === 'linux'
                ? 'Run: sudo bash nova-agent-install.sh — auto-registers device, saves config, creates systemd service.'
                : 'Run .ps1 as Administrator in PowerShell, or use .bat wrapper for one-click execution.'}
            </p>
          </div>

          <div className="flex gap-2">
            <Button variant={installMode === 'interactive' ? 'secondary' : 'ghost'} size="sm" onClick={() => setInstallMode('interactive')} className="flex-1 text-xs">
              <Zap className="w-3 h-3 mr-1" /> One-Click Install
            </Button>
            <Button variant={installMode === 'silent' ? 'secondary' : 'ghost'} size="sm" onClick={() => setInstallMode('silent')} className="flex-1 text-xs">
              <Shield className="w-3 h-3 mr-1" /> Silent / Bulk Deploy
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Auto Configuration */}
      <Card>
        <CardHeader className={compact ? 'pb-2 p-3' : 'pb-2'}>
          <CardTitle className="text-sm flex items-center gap-2"><Shield className="w-4 h-4" /> Auto Configuration</CardTitle>
          <CardDescription className="text-xs">Unique credentials generated for this device. Auto-registration creates these automatically.</CardDescription>
        </CardHeader>
        <CardContent className={`space-y-2 ${compact ? 'p-3 pt-0' : ''}`}>
          {[
            { label: 'API Endpoint', value: apiUrl },
            { label: 'Register Endpoint', value: registerUrl },
            { label: 'Device ID', value: deviceId },
            { label: 'API Key', value: apiKey || 'Auto-generated on registration', masked: apiKey ? `${apiKey.slice(0, 8)}${'•'.repeat(16)}` : 'Auto-generated on registration' },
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

      {/* Installation Scripts */}
      <Card>
        <CardHeader className={compact ? 'pb-2 p-3' : 'pb-2'}>
          <CardTitle className="text-sm flex items-center gap-2"><Terminal className="w-4 h-4" /> {installMode === 'silent' ? 'Silent Deployment Script' : 'One-Click Installation'}</CardTitle>
          <CardDescription className="text-xs">
            {installMode === 'silent'
              ? 'Deploy across multiple machines without user interaction. Save as script and execute.'
              : 'Run this command to auto-register the device and install the agent.'}
          </CardDescription>
        </CardHeader>
        <CardContent className={compact ? 'p-3 pt-0' : ''}>
          <Tabs defaultValue="install">
            <TabsList className="h-8">
              <TabsTrigger value="install" className="text-xs h-7">
                {installMode === 'silent' ? 'Deploy Script' : 'Install'}
              </TabsTrigger>
              <TabsTrigger value="config" className="text-xs h-7">Config File</TabsTrigger>
              <TabsTrigger value="test" className="text-xs h-7">Test</TabsTrigger>
              <TabsTrigger value="update" className="text-xs h-7">Auto Update</TabsTrigger>
            </TabsList>
            <TabsContent value="install" className="mt-2">
              {installMode === 'silent' && (
                <div className="bg-muted/50 border border-dashed rounded-lg p-3 mb-2">
                  <p className="text-xs font-medium text-muted-foreground mb-1">💡 Bulk Deployment Instructions:</p>
                  <ol className="text-xs text-muted-foreground space-y-0.5 list-decimal list-inside">
                    <li>Copy the script below and save as <code className="bg-muted px-1 rounded">{osPlatform === 'linux' ? 'install.sh' : 'install.ps1'}</code></li>
                    <li>Deploy to target machines via SSH, GPO, or MDM</li>
                    <li>Execute {osPlatform === 'linux' ? 'with `sudo bash install.sh`' : 'with `powershell -ExecutionPolicy Bypass -File install.ps1`'}</li>
                    <li>Devices will auto-register and appear in your dashboard</li>
                  </ol>
                </div>
              )}
              <div className="relative">
                <pre className="bg-muted/70 rounded-lg p-3 text-xs overflow-x-auto max-h-64 whitespace-pre-wrap font-mono">
                  {currentScript()}
                </pre>
                <Button size="sm" variant="ghost" className="absolute top-1 right-1 h-7 px-2"
                  onClick={() => copyToClipboard(currentScript(), 'Install script')}>
                  <Copy className="w-3 h-3" />
                </Button>
              </div>
            </TabsContent>
            <TabsContent value="config" className="mt-2">
              <div className="relative">
                <pre className="bg-muted/70 rounded-lg p-3 text-xs overflow-x-auto max-h-52 whitespace-pre-wrap font-mono">
                  {manualConfig}
                </pre>
                <Button size="sm" variant="ghost" className="absolute top-1 right-1 h-7 px-2"
                  onClick={() => copyToClipboard(manualConfig, 'Config file')}>
                  <Copy className="w-3 h-3" />
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground mt-2">
                Save to: {osPlatform === 'linux' ? '/etc/nova-agent/config.json' : 'C:\\ProgramData\\nova-agent\\config.json'}
              </p>
            </TabsContent>
            <TabsContent value="test" className="mt-2">
              <p className="text-xs text-muted-foreground mb-2">Send a test payload to verify the connection:</p>
              <div className="relative">
                <pre className="bg-muted/70 rounded-lg p-3 text-xs overflow-x-auto max-h-52 whitespace-pre-wrap font-mono">
                  {testPayload}
                </pre>
                <Button size="sm" variant="ghost" className="absolute top-1 right-1 h-7 px-2"
                  onClick={() => copyToClipboard(testPayload, 'Test command')}>
                  <Copy className="w-3 h-3" />
                </Button>
              </div>
            </TabsContent>
            <TabsContent value="update" className="mt-2">
              <div className="space-y-3">
                <div className="bg-muted/50 border border-dashed rounded-lg p-3">
                  <p className="text-xs font-medium flex items-center gap-1.5 mb-2">
                    <RefreshCw className="w-3.5 h-3.5" /> Auto-Update System
                  </p>
                  <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                    <li>Agent checks for updates every 6 hours</li>
                    <li>Downloads and replaces binary automatically</li>
                    <li>Restarts service after update</li>
                    <li>Rollback on failed update</li>
                  </ul>
                </div>
                <div className="relative">
                  <pre className="bg-muted/70 rounded-lg p-3 text-xs overflow-x-auto max-h-40 whitespace-pre-wrap font-mono">
{`# Check for updates manually
curl -sSL "${registerUrl}?action=version"

# Agent heartbeat with version check
curl -sSL "${registerUrl}?device_id=${deviceId}&api_key=${apiKey || 'YOUR_KEY'}&agent_version=1.0.0"

# Response includes:
# { "update_available": true, "latest_version": "1.1.0", 
#   "download_url_linux": "...", "download_url_windows": "..." }`}
                  </pre>
                  <Button size="sm" variant="ghost" className="absolute top-1 right-1 h-7 px-2"
                    onClick={() => copyToClipboard(`curl -sSL "${registerUrl}?action=version"`, 'Version check')}>
                    <Copy className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Service Management Quick Reference */}
      <Card>
        <CardHeader className={compact ? 'pb-2 p-3' : 'pb-2'}>
          <CardTitle className="text-sm flex items-center gap-2"><Terminal className="w-4 h-4" /> Service Management</CardTitle>
        </CardHeader>
        <CardContent className={compact ? 'p-3 pt-0' : ''}>
          <div className="relative">
            <pre className="bg-muted/70 rounded-lg p-3 text-xs overflow-x-auto max-h-40 whitespace-pre-wrap font-mono">
{osPlatform === 'linux'
? `# Start / Stop / Restart
sudo systemctl start nova-agent
sudo systemctl stop nova-agent
sudo systemctl restart nova-agent

# Check status
sudo systemctl status nova-agent

# View logs
sudo journalctl -u nova-agent -f

# Uninstall
sudo systemctl stop nova-agent
sudo systemctl disable nova-agent
sudo rm /etc/systemd/system/nova-agent.service
sudo rm -rf /etc/nova-agent
sudo systemctl daemon-reload`
: `# Start / Stop / Restart (PowerShell as Admin)
Start-Service NovaAgent
Stop-Service NovaAgent
Restart-Service NovaAgent

# Check status
Get-Service NovaAgent

# View logs
Get-EventLog -LogName Application -Source NovaAgent -Newest 50

# Uninstall
Stop-Service NovaAgent
sc.exe delete NovaAgent
Remove-Item -Path "C:\\ProgramData\\nova-agent" -Recurse -Force`}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
});

AgentSetupPanel.displayName = 'AgentSetupPanel';

export default AgentSetupPanel;
