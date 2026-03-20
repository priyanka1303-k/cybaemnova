import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Shield,
  FileText,
  Download,
  CheckCircle2,
  AlertTriangle,
  Info,
  Lock,
  Eye,
  UserCheck,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const LinkedInComplianceNote: React.FC = () => {
  const { toast } = useToast();

  const handleExportCompliance = async () => {
    // Generate compliance PDF content
    const complianceContent = `
CYBAEM AI - LINKEDIN DATA COMPLIANCE STATEMENT
Generated: ${new Date().toLocaleString()}

═══════════════════════════════════════════════════════════════

DATA COLLECTION PRACTICES
═══════════════════════════════════════════════════════════════

Cybaem Nova AI uses only publicly available LinkedIn data that can be accessed 
without authentication. We do NOT:

✗ Store LinkedIn login credentials
✗ Perform automated scraping or data extraction
✗ Access private LinkedIn messages or connections
✗ Use bots or automated browsing tools
✗ Violate LinkedIn's Terms of Service

═══════════════════════════════════════════════════════════════

DATA SOURCES
═══════════════════════════════════════════════════════════════

All LinkedIn data in Cybaem Nova AI is obtained through:

1. PUBLIC PROFILES
   - Company pages visible to non-authenticated users
   - Professional profiles with public visibility settings
   - Job postings publicly listed on LinkedIn

2. USER-AUTHORIZED ACCESS
   - Data manually entered by authorized users
   - Information copied from LinkedIn by authenticated users
   - Chrome extension captures with explicit user confirmation

3. MANUAL INPUT
   - Users paste LinkedIn URLs for enrichment
   - Data is fetched from public APIs only
   - No automated background data collection

═══════════════════════════════════════════════════════════════

USER CONSENT & CONTROL
═══════════════════════════════════════════════════════════════

• Users must manually initiate all LinkedIn data captures
• Chrome extension requires explicit "Capture" button click
• All outreach messages are SUGGESTIONS only (manual sending required)
• Users can delete any LinkedIn-sourced data at any time
• Audit logs track all LinkedIn data access

═══════════════════════════════════════════════════════════════

ENTERPRISE COMPLIANCE
═══════════════════════════════════════════════════════════════

Cybaem Nova AI is designed for enterprise compliance:

✓ GDPR-ready data handling practices
✓ Transparent data sourcing
✓ User-controlled data collection
✓ Audit trail for all LinkedIn data access
✓ No automated LinkedIn actions

═══════════════════════════════════════════════════════════════

For questions about this compliance statement, contact your 
Cybaem Nova AI administrator or legal@cybaem.com

© ${new Date().getFullYear()} Cybaem Nova. All rights reserved.
    `;

    // Create and download as text file (can be converted to PDF)
    const blob = new Blob([complianceContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cybaem-linkedin-compliance-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({ title: 'Compliance statement exported' });
  };

  const compliancePoints = [
    {
      icon: Lock,
      title: 'No Credential Storage',
      description: 'LinkedIn login credentials are never stored or requested',
      status: 'compliant',
    },
    {
      icon: Eye,
      title: 'Public Data Only',
      description: 'Only publicly visible LinkedIn data is accessed',
      status: 'compliant',
    },
    {
      icon: UserCheck,
      title: 'User-Initiated Actions',
      description: 'All data captures require explicit user confirmation',
      status: 'compliant',
    },
    {
      icon: AlertTriangle,
      title: 'No Automated Sending',
      description: 'Outreach messages are suggestions only - manual sending required',
      status: 'compliant',
    },
  ];

  return (
    <Card className="border-2 border-primary/20">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              LinkedIn Compliance & Trust
            </CardTitle>
            <CardDescription className="mt-1">
              Enterprise-safe data practices for legal review
            </CardDescription>
          </div>
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Compliant
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Main Compliance Statement */}
        <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">
                Official Compliance Statement
              </p>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Cybaem Nova AI uses only publicly available LinkedIn data, user-authorized access, 
                and manual actions. No private data scraping, credential storage, or automated 
                LinkedIn actions are performed. All outreach messages are suggestions only 
                and require manual user action to send.
              </p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Compliance Checklist */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase">Compliance Checklist</p>
          <div className="grid gap-2">
            {compliancePoints.map((point, i) => (
              <div 
                key={i} 
                className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/30 border"
              >
                <div className="p-1.5 rounded-md bg-green-100 dark:bg-green-900/30">
                  <point.icon className="w-4 h-4 text-green-600 dark:text-green-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{point.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{point.description}</p>
                </div>
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
              </div>
            ))}
          </div>
        </div>

        <Separator />

        {/* Export Button */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Export for Legal Review</p>
            <p className="text-xs text-muted-foreground">Download compliance documentation</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleExportCompliance}>
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export PDF
          </Button>
        </div>

        {/* Usage Notice */}
        <div className="text-[10px] text-muted-foreground text-center p-2 bg-muted/30 rounded">
          This compliance statement is provided for enterprise buyers and legal review.
          For questions, contact your administrator.
        </div>
      </CardContent>
    </Card>
  );
};

export default LinkedInComplianceNote;
