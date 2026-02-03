import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Save, Hash, Building2, FileText, LayoutTemplate } from 'lucide-react';
import { useQuotationNumberConfig, useDiscountMatrix, DiscountRule } from '@/hooks/useQuotationGovernance';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, Plus, Edit2 } from 'lucide-react';
import QuotationSlaSettings from '@/components/quotations/QuotationSlaSettings';
import PricingGuardrailsConfig from '@/components/quotations/PricingGuardrailsConfig';
import RevenueLeakagePanel from '@/components/quotations/RevenueLeakagePanel';
import TCTemplatesConfig from '@/components/quotations/TCTemplatesConfig';
import ServiceTemplatesConfig from '@/components/quotations/ServiceTemplatesConfig';
import QuotationApprovalQueue from '@/components/quotations/QuotationApprovalQueue';

const ROLE_OPTIONS = [
  { value: 'sales_executive', label: 'Sales Executive' },
  { value: 'branch_manager', label: 'Branch Manager' },
  { value: 'admin', label: 'Admin' },
];

const QuotationSettingsTab: React.FC = () => {
  const { config, isLoading: configLoading, updateConfig } = useQuotationNumberConfig();
  const { rules, isLoading: rulesLoading, createRule, updateRule, deleteRule } = useDiscountMatrix();
  const { companyInfo } = useOrganizationSettings();

  // Quotation number format state
  const [prefix, setPrefix] = useState('QT');
  const [companyCode, setCompanyCode] = useState('CYB');
  const [includeYear, setIncludeYear] = useState(true);
  const [yearFormat, setYearFormat] = useState('YYYY');
  const [separator, setSeparator] = useState('-');
  const [minDigits, setMinDigits] = useState(4);

  // Discount rule form state
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleMinPercent, setRuleMinPercent] = useState('0');
  const [ruleMaxPercent, setRuleMaxPercent] = useState('5');
  const [ruleApproverRole, setRuleApproverRole] = useState('sales_executive');
  const [ruleAutoApprove, setRuleAutoApprove] = useState(true);
  const [ruleRequiresJustification, setRuleRequiresJustification] = useState(false);

  // Sync with server data
  useEffect(() => {
    if (config) {
      setPrefix(config.prefix || 'QT');
      setCompanyCode(config.company_code || 'CYB');
      setIncludeYear(config.include_year ?? true);
      setYearFormat(config.year_format || 'YYYY');
      setSeparator(config.separator || '-');
      setMinDigits(config.min_digits || 4);
    }
  }, [config]);

  const handleSaveNumberFormat = () => {
    updateConfig.mutate({
      prefix,
      company_code: companyCode,
      include_year: includeYear,
      year_format: yearFormat,
      separator,
      min_digits: minDigits,
    });
  };

  const previewNumber = () => {
    let formatted = prefix + separator + companyCode;
    if (includeYear) {
      const year = yearFormat === 'YYYY' ? '2026' : '26';
      formatted += separator + year;
    }
    formatted += separator + '0001'.padStart(minDigits, '0');
    return formatted;
  };

  const handleSaveRule = () => {
    const ruleData = {
      min_discount_percent: parseFloat(ruleMinPercent),
      max_discount_percent: parseFloat(ruleMaxPercent),
      approver_role: ruleApproverRole,
      auto_approve: ruleAutoApprove,
      requires_justification: ruleRequiresJustification,
    };

    if (editingRuleId) {
      updateRule.mutate({ id: editingRuleId, ...ruleData });
    } else {
      createRule.mutate(ruleData);
    }

    resetRuleForm();
  };

  const startEditRule = (rule: DiscountRule) => {
    setEditingRuleId(rule.id);
    setRuleMinPercent(rule.min_discount_percent.toString());
    setRuleMaxPercent(rule.max_discount_percent.toString());
    setRuleApproverRole(rule.approver_role);
    setRuleAutoApprove(rule.auto_approve);
    setRuleRequiresJustification(rule.requires_justification);
    setShowRuleForm(true);
  };

  const resetRuleForm = () => {
    setShowRuleForm(false);
    setEditingRuleId(null);
    setRuleMinPercent('0');
    setRuleMaxPercent('5');
    setRuleApproverRole('sales_executive');
    setRuleAutoApprove(true);
    setRuleRequiresJustification(false);
  };

  if (configLoading || rulesLoading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Pending Approvals Card at top */}
      <QuotationApprovalQueue />

      <Tabs defaultValue="numbering" className="space-y-6">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="numbering">Numbering</TabsTrigger>
          <TabsTrigger value="discounts">Discounts</TabsTrigger>
          <TabsTrigger value="sla">SLA</TabsTrigger>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
          <TabsTrigger value="terms">T&C</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="leakage">Revenue</TabsTrigger>
        </TabsList>

        {/* Service Templates Tab */}
        <TabsContent value="templates">
          <ServiceTemplatesConfig />
        </TabsContent>

        {/* T&C Templates Tab */}
        <TabsContent value="terms">
          <TCTemplatesConfig />
        </TabsContent>

      {/* Numbering Tab */}
      <TabsContent value="numbering" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Hash className="w-5 h-5" />
              Quotation Numbering Format
            </CardTitle>
            <CardDescription>
              Configure how quotation numbers are automatically generated
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Prefix</Label>
                <Input
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                  placeholder="QT"
                  maxLength={5}
                />
              </div>
              <div className="space-y-2">
                <Label>Company Code</Label>
                <Input
                  value={companyCode}
                  onChange={(e) => setCompanyCode(e.target.value.toUpperCase())}
                  placeholder="CYB"
                  maxLength={5}
                />
              </div>
              <div className="space-y-2">
                <Label>Separator</Label>
                <Select value={separator} onValueChange={setSeparator}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="-">Dash (-)</SelectItem>
                    <SelectItem value="/">Slash (/)</SelectItem>
                    <SelectItem value="_">Underscore (_)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="flex items-center space-x-3">
                <Switch checked={includeYear} onCheckedChange={setIncludeYear} />
                <Label>Include Year</Label>
              </div>
              {includeYear && (
                <div className="space-y-2">
                  <Label>Year Format</Label>
                  <Select value={yearFormat} onValueChange={setYearFormat}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="YYYY">Full (2026)</SelectItem>
                      <SelectItem value="YY">Short (26)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-2">
                <Label>Minimum Digits</Label>
                <Select value={minDigits.toString()} onValueChange={(v) => setMinDigits(parseInt(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3">3 digits (001)</SelectItem>
                    <SelectItem value="4">4 digits (0001)</SelectItem>
                    <SelectItem value="5">5 digits (00001)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="bg-muted p-4 rounded-lg">
              <Label className="text-sm text-muted-foreground">Preview</Label>
              <p className="text-2xl font-mono font-bold mt-1">{previewNumber()}</p>
            </div>

            <Button onClick={handleSaveNumberFormat} disabled={updateConfig.isPending}>
              {updateConfig.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Save Numbering Format
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Company Branding on Quotations
            </CardTitle>
            <CardDescription>
              These details from Organization Settings will appear on quotations and proformas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-muted/50 p-4 rounded-lg border">
              <div className="flex items-center gap-4">
                {companyInfo?.logo_url && (
                  <img 
                    src={companyInfo.logo_url} 
                    alt="Company Logo" 
                    className="w-16 h-16 object-contain rounded"
                  />
                )}
                <div>
                  <p className="font-semibold text-lg">{companyInfo?.name || 'Company Name Not Set'}</p>
                  <p className="text-sm text-muted-foreground">
                    Configure company details in Settings → Organization
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      {/* Discounts Tab */}
      <TabsContent value="discounts">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Discount Approval Matrix
              </CardTitle>
              <CardDescription>
                Define which discounts require approval and by whom
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setShowRuleForm(true)}>
              <Plus className="w-4 h-4 mr-1" />
              Add Rule
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {showRuleForm && (
              <div className="bg-muted p-4 rounded-lg space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label>Min Discount %</Label>
                    <Input
                      type="number"
                      value={ruleMinPercent}
                      onChange={(e) => setRuleMinPercent(e.target.value)}
                      min="0"
                      max="100"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Max Discount %</Label>
                    <Input
                      type="number"
                      value={ruleMaxPercent}
                      onChange={(e) => setRuleMaxPercent(e.target.value)}
                      min="0"
                      max="100"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Approver Role</Label>
                    <Select value={ruleApproverRole} onValueChange={setRuleApproverRole}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLE_OPTIONS.map(role => (
                          <SelectItem key={role.value} value={role.value}>
                            {role.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Switch checked={ruleAutoApprove} onCheckedChange={setRuleAutoApprove} />
                      <Label className="text-sm">Auto-approve</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch checked={ruleRequiresJustification} onCheckedChange={setRuleRequiresJustification} />
                      <Label className="text-sm">Require justification</Label>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleSaveRule}>
                    {editingRuleId ? 'Update Rule' : 'Add Rule'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={resetRuleForm}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Discount Range</TableHead>
                  <TableHead>Approver</TableHead>
                  <TableHead>Auto-Approve</TableHead>
                  <TableHead>Justification</TableHead>
                  <TableHead className="w-20">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rules.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      No discount rules configured
                    </TableCell>
                  </TableRow>
                ) : (
                  rules.map((rule) => (
                    <TableRow key={rule.id}>
                      <TableCell>
                        <Badge variant="outline">
                          {rule.min_discount_percent}% - {rule.max_discount_percent}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {ROLE_OPTIONS.find(r => r.value === rule.approver_role)?.label || rule.approver_role}
                      </TableCell>
                      <TableCell>
                        <Badge variant={rule.auto_approve ? 'default' : 'secondary'}>
                          {rule.auto_approve ? 'Yes' : 'No'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={rule.requires_justification ? 'default' : 'outline'}>
                          {rule.requires_justification ? 'Required' : 'Optional'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => startEditRule(rule)}>
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteRule.mutate(rule.id)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>

      {/* SLA Tab */}
      <TabsContent value="sla">
        <QuotationSlaSettings />
      </TabsContent>

      {/* Pricing Tab */}
      <TabsContent value="pricing">
        <PricingGuardrailsConfig />
      </TabsContent>

      {/* Revenue Alerts Tab */}
      <TabsContent value="leakage">
        <RevenueLeakagePanel />
      </TabsContent>
      </Tabs>
    </div>
  );
};

export default QuotationSettingsTab;
