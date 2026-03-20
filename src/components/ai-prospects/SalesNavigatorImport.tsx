import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Linkedin,
  Building2,
  User,
  Briefcase,
  Link2,
  Sparkles,
  CheckCircle2,
  Loader2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface SalesNavigatorImportProps {
  onProspectCreated?: (prospectId: string) => void;
}

const SalesNavigatorImport: React.FC<SalesNavigatorImportProps> = ({ onProspectCreated }) => {
  const { toast } = useToast();
  const [companyUrl, setCompanyUrl] = useState('');
  const [profileUrl, setProfileUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<{
    type: 'company' | 'profile';
    name: string;
    prospectId?: string;
    enriched: boolean;
    intentScore?: number;
    recommendedService?: string;
  } | null>(null);

  const validateLinkedInUrl = (url: string, type: 'company' | 'profile'): boolean => {
    if (!url.trim()) return false;
    
    const cleanUrl = url.toLowerCase();
    if (!cleanUrl.includes('linkedin.com')) return false;
    
    if (type === 'company') {
      return cleanUrl.includes('/company/') || cleanUrl.includes('/sales/company/');
    }
    
    return cleanUrl.includes('/in/') || cleanUrl.includes('/sales/lead/');
  };

  const extractLinkedInSlug = (url: string, type: 'company' | 'profile'): string => {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      
      if (type === 'company') {
        const match = pathname.match(/\/company\/([^\/]+)/);
        return match ? match[1] : '';
      }
      
      const match = pathname.match(/\/in\/([^\/]+)/);
      return match ? match[1] : '';
    } catch {
      return '';
    }
  };

  const handleCompanyImport = async () => {
    if (!validateLinkedInUrl(companyUrl, 'company')) {
      toast({ 
        title: 'Invalid URL', 
        description: 'Please enter a valid LinkedIn company page URL',
        variant: 'destructive' 
      });
      return;
    }

    setIsProcessing(true);
    setImportResult(null);

    try {
      const slug = extractLinkedInSlug(companyUrl, 'company');
      
      // Call LinkedIn enrichment edge function
      const { data: enrichResult, error: enrichError } = await supabase.functions.invoke('linkedin-enrichment', {
        body: { 
          type: 'company',
          url: companyUrl,
          slug,
        },
      });

      if (enrichError) throw enrichError;

      // Get user profile for tenant_id
      const { data: userData } = await supabase.auth.getUser();
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user?.id)
        .single();

      // Create prospect from enriched data
      const companyData = enrichResult?.data || {};
      const { data: prospect, error: prospectError } = await supabase
        .from('ai_prospects')
        .insert([{
          company_name: companyData.name || `Company from ${slug}`,
          website: companyData.website,
          industry: companyData.industry,
          employee_size_label: companyData.employeeCount,
          city: companyData.location,
          data_source: 'manual_import' as const,
          source_details: `LinkedIn Sales Navigator: ${companyUrl}`,
          tenant_id: userProfile?.tenant_id,
          created_by: userData.user?.id,
        }])
        .select()
        .single();

      if (prospectError) throw prospectError;

      // Calculate intent score
      const { data: scoreResult } = await supabase.rpc('calculate_unified_intent_score', {
        p_prospect_id: prospect.id,
      });

      const scoreData = scoreResult as { unified_score?: number } | null;

      setImportResult({
        type: 'company',
        name: prospect.company_name,
        prospectId: prospect.id,
        enriched: true,
        intentScore: scoreData?.unified_score || 0,
        recommendedService: (prospect.ai_recommended_services as Array<{name: string}>)?.[0]?.name,
      });

      toast({ title: 'Company imported successfully' });
      onProspectCreated?.(prospect.id);

    } catch (error) {
      console.error('Import error:', error);
      toast({ 
        title: 'Import failed', 
        description: error instanceof Error ? error.message : 'Failed to import from LinkedIn',
        variant: 'destructive' 
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProfileImport = async () => {
    if (!validateLinkedInUrl(profileUrl, 'profile')) {
      toast({ 
        title: 'Invalid URL', 
        description: 'Please enter a valid LinkedIn profile URL',
        variant: 'destructive' 
      });
      return;
    }

    setIsProcessing(true);
    setImportResult(null);

    try {
      const slug = extractLinkedInSlug(profileUrl, 'profile');
      
      // Call LinkedIn enrichment edge function
      const { data: enrichResult, error: enrichError } = await supabase.functions.invoke('linkedin-enrichment', {
        body: { 
          type: 'profile',
          url: profileUrl,
          slug,
        },
      });

      if (enrichError) throw enrichError;

      const profileData = enrichResult?.data || {};

      // Get user info
      const { data: userData } = await supabase.auth.getUser();
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user?.id)
        .single();

      // Create or find prospect by company
      let prospectId: string | undefined;
      
      if (profileData.company) {
        // Check if prospect exists
        const { data: existingProspect } = await supabase
          .from('ai_prospects')
          .select('id')
          .ilike('company_name', `%${profileData.company}%`)
          .limit(1)
          .single();

        if (existingProspect) {
          prospectId = existingProspect.id;
        } else {
        // Create new prospect
          const { data: newProspect, error } = await supabase
            .from('ai_prospects')
            .insert([{
              company_name: profileData.company,
              primary_contact_name: profileData.name,
              primary_contact_title: profileData.title,
              primary_contact_linkedin: profileUrl,
              data_source: 'manual_import' as const,
              source_details: `LinkedIn Sales Navigator: ${profileUrl}`,
              tenant_id: userProfile?.tenant_id,
              created_by: userData.user?.id,
            }])
            .select()
            .single();

          if (!error && newProspect) {
            prospectId = newProspect.id;
          }
        }

        // Add as decision maker if prospect exists
        if (prospectId) {
          await supabase
            .from('ai_prospect_decision_makers')
            .insert([{
              prospect_id: prospectId,
              full_name: profileData.name || 'Unknown',
              role_title: profileData.title || 'Unknown',
              linkedin_url: profileUrl,
              source: 'sales_navigator',
              is_decision_maker: true,
              tenant_id: userProfile?.tenant_id,
            }]);
        }
      }

      setImportResult({
        type: 'profile',
        name: profileData.name || 'Contact',
        prospectId,
        enriched: true,
      });

      toast({ title: 'Profile imported successfully' });
      if (prospectId) onProspectCreated?.(prospectId);

    } catch (error) {
      console.error('Import error:', error);
      toast({ 
        title: 'Import failed', 
        description: error instanceof Error ? error.message : 'Failed to import from LinkedIn',
        variant: 'destructive' 
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Linkedin className="w-5 h-5 text-[#0A66C2]" />
          Sales Navigator Import
        </CardTitle>
        <CardDescription>
          Paste LinkedIn URLs to enrich prospects and run intent scoring
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs defaultValue="company" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="company" className="text-xs">
              <Building2 className="w-3.5 h-3.5 mr-1.5" />
              Company
            </TabsTrigger>
            <TabsTrigger value="profile" className="text-xs">
              <User className="w-3.5 h-3.5 mr-1.5" />
              Profile
            </TabsTrigger>
          </TabsList>

          <TabsContent value="company" className="mt-3 space-y-3">
            <div className="space-y-2">
              <Label className="text-xs">LinkedIn Company URL</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input 
                    placeholder="https://linkedin.com/company/example"
                    value={companyUrl}
                    onChange={(e) => setCompanyUrl(e.target.value)}
                    className="pl-9"
                    disabled={isProcessing}
                  />
                </div>
                <Button 
                  onClick={handleCompanyImport}
                  disabled={isProcessing || !companyUrl.trim()}
                >
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      Import
                      <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </>
                  )}
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Also supports Sales Navigator company URLs
              </p>
            </div>
          </TabsContent>

          <TabsContent value="profile" className="mt-3 space-y-3">
            <div className="space-y-2">
              <Label className="text-xs">LinkedIn Profile URL</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input 
                    placeholder="https://linkedin.com/in/username"
                    value={profileUrl}
                    onChange={(e) => setProfileUrl(e.target.value)}
                    className="pl-9"
                    disabled={isProcessing}
                  />
                </div>
                <Button 
                  onClick={handleProfileImport}
                  disabled={isProcessing || !profileUrl.trim()}
                >
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      Import
                      <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </>
                  )}
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Also supports Sales Navigator lead URLs
              </p>
            </div>
          </TabsContent>
        </Tabs>

        {/* Import Result */}
        {importResult && (
          <>
            <Separator />
            <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="text-sm font-medium text-green-700 dark:text-green-400">
                  Import Successful
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    {importResult.type === 'company' ? 'Company' : 'Contact'}
                  </span>
                  <span className="font-medium">{importResult.name}</span>
                </div>
                {importResult.intentScore !== undefined && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Intent Score</span>
                    <Badge variant="outline" className={
                      importResult.intentScore >= 80 
                        ? 'bg-red-50 text-red-700 border-red-300' 
                        : importResult.intentScore >= 50
                        ? 'bg-amber-50 text-amber-700 border-amber-300'
                        : 'bg-blue-50 text-blue-700 border-blue-300'
                    }>
                      {importResult.intentScore}
                    </Badge>
                  </div>
                )}
                {importResult.recommendedService && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Recommended</span>
                    <Badge variant="secondary" className="text-[10px]">
                      <Sparkles className="w-2.5 h-2.5 mr-1" />
                      {importResult.recommendedService}
                    </Badge>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Workflow Steps */}
        <div className="p-3 rounded-lg bg-muted/30 border">
          <p className="text-xs font-medium mb-2">What happens when you import:</p>
          <div className="space-y-1.5">
            {[
              'Fetch public company/profile data',
              'Create or enrich prospect record',
              'Run intent scoring analysis',
              'Generate service recommendations',
              'Prepare outreach messages',
            ].map((step, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="w-4 h-4 rounded-full bg-primary/10 text-primary text-[10px] flex items-center justify-center font-medium">
                  {i + 1}
                </span>
                {step}
              </div>
            ))}
          </div>
        </div>

        {/* Chrome Extension Note */}
        <div className="flex items-start gap-2 p-2 rounded bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
          <AlertCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <p className="text-[10px] text-blue-700 dark:text-blue-300">
            <strong>Tip:</strong> Install the Cybaem Nova AI Chrome extension for one-click capture 
            directly from LinkedIn and Sales Navigator pages.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default SalesNavigatorImport;
