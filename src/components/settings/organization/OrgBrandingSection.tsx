import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, Palette, Lock } from 'lucide-react';
import { OrgProfile } from '@/hooks/useOrganizationProfile';

interface Props {
  profile: Partial<OrgProfile>;
  onChange: (data: Partial<OrgProfile>) => void;
  onSave: () => void;
  isSaving: boolean;
  isAdmin: boolean;
  plan: string;
}

export const OrgBrandingSection: React.FC<Props> = ({
  profile, onChange, onSave, isSaving, isAdmin, plan,
}) => {
  const isEnterprise = plan === 'enterprise';
  const isGrowthPlus = ['growth', 'enterprise'].includes(plan);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            Brand Colors
            {!isGrowthPlus && (
              <Badge variant="outline" className="ml-auto text-orange-600 border-orange-300">
                Growth+ Required
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            Primary and secondary colors applied to documents, proposals, and client portal
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {!isGrowthPlus ? (
            <div className="rounded-lg border border-dashed p-8 text-center space-y-2">
              <Lock className="h-8 w-8 mx-auto text-muted-foreground" />
              <p className="font-medium">Custom Branding is a Growth+ Feature</p>
              <p className="text-sm text-muted-foreground">Upgrade your plan to unlock custom brand colors</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Label>Primary Brand Color</Label>
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg border shadow-inner cursor-pointer"
                    style={{ backgroundColor: profile.brand_color_primary || '#3B82F6' }}
                  />
                  <Input
                    type="color"
                    value={profile.brand_color_primary || '#3B82F6'}
                    disabled={!isAdmin}
                    onChange={e => onChange({ brand_color_primary: e.target.value })}
                    className="w-20 h-10 p-1 cursor-pointer"
                  />
                  <Input
                    value={profile.brand_color_primary || '#3B82F6'}
                    disabled={!isAdmin}
                    onChange={e => onChange({ brand_color_primary: e.target.value })}
                    placeholder="#3B82F6"
                    className="flex-1 font-mono"
                  />
                </div>
                <p className="text-xs text-muted-foreground">Used for buttons, headings, highlights</p>
              </div>

              <div className="space-y-3">
                <Label>Secondary Brand Color</Label>
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg border shadow-inner cursor-pointer"
                    style={{ backgroundColor: profile.brand_color_secondary || '#8B5CF6' }}
                  />
                  <Input
                    type="color"
                    value={profile.brand_color_secondary || '#8B5CF6'}
                    disabled={!isAdmin}
                    onChange={e => onChange({ brand_color_secondary: e.target.value })}
                    className="w-20 h-10 p-1 cursor-pointer"
                  />
                  <Input
                    value={profile.brand_color_secondary || '#8B5CF6'}
                    disabled={!isAdmin}
                    onChange={e => onChange({ brand_color_secondary: e.target.value })}
                    placeholder="#8B5CF6"
                    className="flex-1 font-mono"
                  />
                </div>
                <p className="text-xs text-muted-foreground">Used for accents, secondary elements</p>
              </div>

              {/* Preview */}
              <div className="md:col-span-2 rounded-xl border p-5 space-y-3">
                <p className="text-sm font-medium text-muted-foreground">Preview</p>
                <div className="flex gap-3 flex-wrap">
                  <button
                    className="px-4 py-2 rounded-lg text-white text-sm font-medium shadow"
                    style={{ backgroundColor: profile.brand_color_primary || '#3B82F6' }}
                  >
                    Primary Button
                  </button>
                  <button
                    className="px-4 py-2 rounded-lg text-white text-sm font-medium shadow"
                    style={{ backgroundColor: profile.brand_color_secondary || '#8B5CF6' }}
                  >
                    Secondary Button
                  </button>
                  <div
                    className="px-4 py-2 rounded-lg text-sm font-medium border"
                    style={{ color: profile.brand_color_primary || '#3B82F6', borderColor: profile.brand_color_primary || '#3B82F6' }}
                  >
                    Outline Variant
                  </div>
                </div>
              </div>
            </div>
          )}

          {isEnterprise && (
            <div className="rounded-lg bg-muted/50 border p-4 space-y-2">
              <p className="text-sm font-medium flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-green-500" />
                Enterprise: White-Label Mode Available
              </p>
              <p className="text-xs text-muted-foreground">
                Custom domain, full white-label branding, and client portal theming are enabled for your plan.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {isAdmin && isGrowthPlus && (
        <div className="flex justify-end">
          <Button onClick={onSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Branding
          </Button>
        </div>
      )}
    </div>
  );
};
