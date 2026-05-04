import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClient } from '@/contexts/ClientContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ArrowLeft, Upload, Loader2, CheckCircle2, Globe } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const TEMPLATES = [
  { id: 'modern', name: 'Modern', description: 'Clean, minimal design with bold typography' },
  { id: 'classic', name: 'Classic', description: 'Traditional layout with professional feel' },
  { id: 'vibrant', name: 'Vibrant', description: 'Colorful and energetic with dynamic elements' },
];

const ClientSubmitDetails = () => {
  const navigate = useNavigate();
  const { clientData, identifier, sessionToken, isLoading: contextLoading, refreshData } = useClient();
  const { toast } = useToast();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState({
    business_description: '',
    services_offered: '',
    contact_address: '',
    facebook: '',
    instagram: '',
    logo_url: '',
    selected_template: 'modern',
  });

  useEffect(() => {
    if (!contextLoading && !clientData) {
      navigate('/client/login');
    }
    
    // Pre-fill existing data
    if (clientData?.client_details) {
      const details = clientData.client_details;
      const socialLinks = details.social_links as Record<string, string> || {};
      setFormData({
        business_description: details.business_description || '',
        services_offered: details.services_offered || '',
        contact_address: details.contact_address || '',
        facebook: socialLinks.facebook || '',
        instagram: socialLinks.instagram || '',
        logo_url: details.logo_url || '',
        selected_template: details.selected_template || 'modern',
      });
    }
  }, [contextLoading, clientData, navigate]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !clientData) return;

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${clientData.id}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('client-logos')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('client-logos')
        .getPublicUrl(fileName);

      setFormData(prev => ({ ...prev, logo_url: publicUrl }));
      toast({ title: 'Logo uploaded successfully' });
    } catch (error: any) {
      toast({ title: 'Upload failed', description: error.message, variant: 'destructive' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientData || !identifier) return;

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('client-portal', {
        body: {
          identifier,
          sessionToken,
          action: 'submit_details',
          data: {
            closure_id: clientData.id,
            business_description: formData.business_description,
            services_offered: formData.services_offered,
            contact_address: formData.contact_address,
            social_links: {
              facebook: formData.facebook,
              instagram: formData.instagram,
            },
            logo_url: formData.logo_url,
            selected_template: formData.selected_template,
          },
        },
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);

      toast({ title: 'Details submitted successfully!' });
      await refreshData();
      navigate('/client/dashboard');
    } catch (error: any) {
      toast({ title: 'Failed to submit', description: error.message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (contextLoading || !clientData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const isAlreadySubmitted = clientData.client_details?.submitted_at != null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/client/dashboard')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="font-semibold text-lg">Submit Business Details</h1>
            <p className="text-xs text-muted-foreground">{clientData.business_name}</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4">
        {isAlreadySubmitted && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <span className="text-green-800">Details already submitted. You can update them below.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Logo Upload */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Business Logo</CardTitle>
              <CardDescription>Upload your business logo (PNG, JPG, max 5MB)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                {formData.logo_url ? (
                  <img 
                    src={formData.logo_url} 
                    alt="Logo preview" 
                    className="h-20 w-20 object-contain rounded-lg bg-slate-100 border"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-lg bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center">
                    <Globe className="h-8 w-8 text-slate-400" />
                  </div>
                )}
                <div>
                  <Label htmlFor="logo" className="cursor-pointer">
                    <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors">
                      {isUploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      <span>{formData.logo_url ? 'Change Logo' : 'Upload Logo'}</span>
                    </div>
                  </Label>
                  <Input
                    id="logo"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoUpload}
                    disabled={isUploading}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Business Info */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Business Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="description">Business Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Tell us about your business..."
                  value={formData.business_description}
                  onChange={(e) => setFormData(prev => ({ ...prev, business_description: e.target.value }))}
                  rows={4}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="services">Services Offered *</Label>
                <Textarea
                  id="services"
                  placeholder="List your main services or products..."
                  value={formData.services_offered}
                  onChange={(e) => setFormData(prev => ({ ...prev, services_offered: e.target.value }))}
                  rows={3}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Contact Address</Label>
                <Textarea
                  id="address"
                  placeholder="Your business address..."
                  value={formData.contact_address}
                  onChange={(e) => setFormData(prev => ({ ...prev, contact_address: e.target.value }))}
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          {/* Social Links */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Social Media (Optional)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="facebook">Facebook Page URL</Label>
                <Input
                  id="facebook"
                  type="url"
                  placeholder="https://facebook.com/yourbusiness"
                  value={formData.facebook}
                  onChange={(e) => setFormData(prev => ({ ...prev, facebook: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="instagram">Instagram Profile URL</Label>
                <Input
                  id="instagram"
                  type="url"
                  placeholder="https://instagram.com/yourbusiness"
                  value={formData.instagram}
                  onChange={(e) => setFormData(prev => ({ ...prev, instagram: e.target.value }))}
                />
              </div>
            </CardContent>
          </Card>

          {/* Template Selection */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Choose Template</CardTitle>
              <CardDescription>Select a design style for your website</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={formData.selected_template}
                onValueChange={(value) => setFormData(prev => ({ ...prev, selected_template: value }))}
                className="space-y-3"
              >
                {TEMPLATES.map((template) => (
                  <div key={template.id} className="flex items-start space-x-3">
                    <RadioGroupItem value={template.id} id={template.id} className="mt-1" />
                    <Label htmlFor={template.id} className="flex-1 cursor-pointer">
                      <span className="font-medium">{template.name}</span>
                      <p className="text-sm text-muted-foreground">{template.description}</p>
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Submit Button */}
          <Button type="submit" className="w-full h-14 text-lg" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="h-5 w-5 mr-2" />
                {isAlreadySubmitted ? 'Update Details' : 'Submit Details'}
              </>
            )}
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            Once submitted, our team will start building your website. The delivery timer begins after submission.
          </p>
        </form>
      </main>
    </div>
  );
};

export default ClientSubmitDetails;
