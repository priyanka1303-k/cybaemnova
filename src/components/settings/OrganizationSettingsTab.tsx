import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Save, Upload, X, Image as ImageIcon } from 'lucide-react';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const CURRENCIES = [
  { value: 'INR', label: 'Indian Rupee (₹)' },
  { value: 'USD', label: 'US Dollar ($)' },
  { value: 'EUR', label: 'Euro (€)' },
  { value: 'GBP', label: 'British Pound (£)' },
  { value: 'AED', label: 'UAE Dirham (د.إ)' },
];

const TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'India (IST)' },
  { value: 'America/New_York', label: 'New York (EST)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (PST)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
];

const WEEKDAYS = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' },
];

export const OrganizationSettingsTab: React.FC = () => {
  const { isLoading, companyInfo, regional, workingHours, slaDefaults, updateSetting } = useOrganizationSettings();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Local state for form
  const [companyName, setCompanyName] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [companyGst, setCompanyGst] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [currency, setCurrency] = useState('INR');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [workDays, setWorkDays] = useState<string[]>([]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [defaultSlaHours, setDefaultSlaHours] = useState(48);
  const [warningThreshold, setWarningThreshold] = useState(6);

  // Sync with server data
  useEffect(() => {
    if (companyInfo) {
      setCompanyName(companyInfo.name || '');
      setCompanyEmail(companyInfo.email || '');
      setCompanyPhone(companyInfo.phone || '');
      setCompanyAddress(companyInfo.address || '');
      setCompanyWebsite(companyInfo.website || '');
      setCompanyGst(companyInfo.gst || '');
      setLogoUrl(companyInfo.logo_url || '');
      setLogoPreview(companyInfo.logo_url || null);
    }
    if (regional) {
      setCurrency(regional.base_currency || 'INR');
      setTimezone(regional.timezone || 'Asia/Kolkata');
    }
    if (workingHours) {
      setWorkDays(workingHours.days || []);
      setStartTime(workingHours.start_time || '09:00');
      setEndTime(workingHours.end_time || '18:00');
    }
    if (slaDefaults) {
      setDefaultSlaHours(slaDefaults.default_hours || 48);
      setWarningThreshold(slaDefaults.warning_threshold_hours || 6);
    }
  }, [companyInfo, regional, workingHours, slaDefaults]);

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Invalid file type', description: 'Please upload an image file', variant: 'destructive' });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Maximum file size is 2MB', variant: 'destructive' });
      return;
    }

    setUploading(true);
    try {
      // Create a unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `company-logo-${Date.now()}.${fileExt}`;
      const filePath = `logos/${fileName}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('company-assets')
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        // If bucket doesn't exist, use URL-based approach
        console.log('Storage upload failed, using URL approach:', uploadError);
        // Convert to base64 preview temporarily
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          setLogoPreview(result);
          toast({ title: 'Logo preview updated', description: 'Click Save to store the URL' });
        };
        reader.readAsDataURL(file);
        setUploading(false);
        return;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('company-assets')
        .getPublicUrl(filePath);

      setLogoUrl(urlData.publicUrl);
      setLogoPreview(urlData.publicUrl);
      toast({ title: 'Logo uploaded successfully' });
    } catch (error: any) {
      toast({ title: 'Upload failed', description: error.message, variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveLogo = () => {
    setLogoUrl('');
    setLogoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSaveCompanyInfo = () => {
    updateSetting.mutate({
      key: 'company_info',
      value: {
        name: companyName,
        logo_url: logoUrl || logoPreview || null,
        email: companyEmail || null,
        phone: companyPhone || null,
        address: companyAddress || null,
        website: companyWebsite || null,
        gst: companyGst || null,
      },
    });
  };

  const handleSaveRegional = () => {
    updateSetting.mutate({
      key: 'regional',
      value: { base_currency: currency, timezone },
    });
  };

  const handleSaveWorkingHours = () => {
    updateSetting.mutate({
      key: 'working_hours',
      value: { days: workDays, start_time: startTime, end_time: endTime },
    });
  };

  const handleSaveSlaDefaults = () => {
    updateSetting.mutate({
      key: 'sla_defaults',
      value: { default_hours: defaultSlaHours, warning_threshold_hours: warningThreshold },
    });
  };

  const toggleWorkDay = (day: string) => {
    setWorkDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  if (isLoading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Company Information */}
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>Company Information</CardTitle>
          <CardDescription>Basic company details displayed across the CRM</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="company-name">Company Name</Label>
                <Input
                  id="company-name"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Enter company name"
                />
               </div>
              <div className="space-y-2">
                <Label htmlFor="company-email">Email</Label>
                <Input id="company-email" value={companyEmail} onChange={(e) => setCompanyEmail(e.target.value)} placeholder="info@company.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-phone">Phone</Label>
                <Input id="company-phone" value={companyPhone} onChange={(e) => setCompanyPhone(e.target.value)} placeholder="+91 98765 43210" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-address">Address</Label>
                <Input id="company-address" value={companyAddress} onChange={(e) => setCompanyAddress(e.target.value)} placeholder="123 Business Park, City" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-website">Website</Label>
                <Input id="company-website" value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} placeholder="https://www.company.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-gst">GST / Registration No.</Label>
                <Input id="company-gst" value={companyGst} onChange={(e) => setCompanyGst(e.target.value)} placeholder="GST123456789" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="logo-url">Logo URL (Optional)</Label>
                <Input
                  id="logo-url"
                  value={logoUrl}
                  onChange={(e) => {
                    setLogoUrl(e.target.value);
                    setLogoPreview(e.target.value);
                  }}
                  placeholder="https://..."
                />
                <p className="text-xs text-muted-foreground">
                  Enter a URL or upload a logo below
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <Label>Company Logo</Label>
              <div className="border-2 border-dashed rounded-lg p-6 text-center relative">
                {logoPreview ? (
                  <div className="relative inline-block">
                    <img
                      src={logoPreview}
                      alt="Company Logo"
                      className="max-h-32 max-w-full object-contain mx-auto"
                      onError={() => setLogoPreview(null)}
                    />
                    <Button
                      size="icon"
                      variant="destructive"
                      className="absolute -top-2 -right-2 h-6 w-6"
                      onClick={handleRemoveLogo}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <ImageIcon className="w-12 h-12 mx-auto text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">
                        No logo uploaded
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PNG, JPG up to 2MB
                      </p>
                    </div>
                  </div>
                )}
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
                
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 mr-2" />
                  )}
                  {logoPreview ? 'Replace Logo' : 'Upload Logo'}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Logo appears on quotations, proposals, PDFs, and client portal
              </p>
            </div>
          </div>

          <Button onClick={handleSaveCompanyInfo} disabled={updateSetting.isPending}>
            {updateSetting.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Company Info
          </Button>
        </CardContent>
      </Card>

      {/* Regional Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Regional Settings</CardTitle>
          <CardDescription>Currency and timezone configuration</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Base Currency</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map(c => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Timezone</Label>
            <Select value={timezone} onValueChange={setTimezone}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONES.map(t => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleSaveRegional} disabled={updateSetting.isPending}>
            {updateSetting.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save
          </Button>
        </CardContent>
      </Card>

      {/* Working Hours */}
      <Card>
        <CardHeader>
          <CardTitle>Working Hours</CardTitle>
          <CardDescription>Business days and operating hours</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Working Days</Label>
            <div className="flex flex-wrap gap-3">
              {WEEKDAYS.map(day => (
                <div key={day.value} className="flex items-center space-x-2">
                  <Checkbox
                    id={day.value}
                    checked={workDays.includes(day.value)}
                    onCheckedChange={() => toggleWorkDay(day.value)}
                  />
                  <Label htmlFor={day.value} className="text-sm font-normal cursor-pointer">
                    {day.label.slice(0, 3)}
                  </Label>
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start-time">Start Time</Label>
              <Input
                id="start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-time">End Time</Label>
              <Input
                id="end-time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>
          <Button onClick={handleSaveWorkingHours} disabled={updateSetting.isPending}>
            {updateSetting.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save
          </Button>
        </CardContent>
      </Card>

      {/* SLA Defaults */}
      <Card>
        <CardHeader>
          <CardTitle>SLA Configuration</CardTitle>
          <CardDescription>Default service level agreement timings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="default-sla">Default SLA (Hours)</Label>
            <Input
              id="default-sla"
              type="number"
              min={1}
              value={defaultSlaHours}
              onChange={(e) => setDefaultSlaHours(parseInt(e.target.value) || 48)}
            />
            <p className="text-xs text-muted-foreground">Applied when no service-specific SLA is set</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="warning-threshold">Warning Threshold (Hours)</Label>
            <Input
              id="warning-threshold"
              type="number"
              min={1}
              value={warningThreshold}
              onChange={(e) => setWarningThreshold(parseInt(e.target.value) || 6)}
            />
            <p className="text-xs text-muted-foreground">Alert triggered this many hours before deadline</p>
          </div>
          <Button onClick={handleSaveSlaDefaults} disabled={updateSetting.isPending}>
            {updateSetting.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
