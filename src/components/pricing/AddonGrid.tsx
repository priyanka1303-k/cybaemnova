import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, Sparkles } from 'lucide-react';
import { AddonDefinition } from '@/lib/addonDefinitions';

interface AddonGridProps {
  addons: AddonDefinition[];
  selectedAddons: string[];
  formatPrice: (amount: number) => string;
  getAddonPrice: (key: string) => number;
  onToggle: (key: string) => void;
}

const categoryLabels: Record<string, string> = {
  department: '🏢 Department Modules',
  intelligence: '🧠 Intelligence & AI',
  integration: '🔗 Integrations',
  security: '🔒 Security & Enterprise',
};

const AddonGrid: React.FC<AddonGridProps> = ({
  addons,
  selectedAddons,
  formatPrice,
  getAddonPrice,
  onToggle,
}) => {
  const categories = [...new Set(addons.map(a => a.category))];

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold flex items-center justify-center gap-2">
          <Sparkles className="h-6 w-6 text-primary" />
          Power Up with Add-ons
        </h2>
        <p className="text-muted-foreground mt-1">
          Extend your CRM with specialized modules. Mix and match to fit your workflow.
        </p>
      </div>

      {categories.map(cat => (
        <div key={cat} className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            {categoryLabels[cat] || cat}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {addons
              .filter(a => a.category === cat)
              .map(addon => {
                const price = getAddonPrice(addon.key);
                const isSelected = selectedAddons.includes(addon.key);

                return (
                  <Card
                    key={addon.key}
                    className={`cursor-pointer transition-all duration-200 ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/20 bg-primary/5'
                        : 'hover:border-primary/40 hover:shadow-sm'
                    }`}
                    onClick={() => onToggle(addon.key)}
                  >
                    <CardContent className="pt-4 pb-3">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-sm truncate">{addon.name}</h4>
                            {addon.trialIncluded && (
                              <Badge variant="secondary" className="text-[10px] shrink-0">
                                Free Trial
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                            {addon.description}
                          </p>
                        </div>
                        <div className="text-right ml-3 shrink-0">
                          <div className="font-bold text-sm">{formatPrice(price)}</div>
                          <div className="text-[10px] text-muted-foreground">/user/mo</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1 mt-3">
                        {addon.features.slice(0, 3).map(f => (
                          <Badge
                            key={f.label}
                            variant="outline"
                            className="text-[10px] font-normal"
                          >
                            <Check className="h-2.5 w-2.5 mr-0.5" />
                            {f.label}
                          </Badge>
                        ))}
                        {addon.features.length > 3 && (
                          <Badge variant="outline" className="text-[10px] font-normal">
                            +{addon.features.length - 3} more
                          </Badge>
                        )}
                      </div>

                      {isSelected && (
                        <Badge className="mt-3 bg-primary text-primary-foreground text-xs w-full justify-center">
                          ✓ Added to plan
                        </Badge>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
          </div>
        </div>
      ))}
    </div>
  );
};

export default AddonGrid;
