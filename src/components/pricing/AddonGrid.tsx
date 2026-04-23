import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, Sparkles, Plus, Minus } from 'lucide-react';
import type { DynamicAddon } from '@/hooks/useDynamicAddons';

interface AddonGridProps {
  addons: DynamicAddon[];
  selectedAddons: string[];
  formatPrice: (amount: number) => string;
  getAddonPrice: (key: string) => number;
  onToggle: (key: string) => void;
}

const categoryMeta: Record<string, { label: string; emoji: string }> = {
  sales: { label: 'Sales & CRM Advanced', emoji: '🔷' },
  intelligence: { label: 'AI & Automation', emoji: '🤖' },
  automation: { label: 'AI & Automation', emoji: '🤖' },
  marketing: { label: 'Marketing', emoji: '📢' },
  communication: { label: 'Communication', emoji: '💬' },
  finance: { label: 'Finance & Billing', emoji: '💰' },
  procurement: { label: 'Procurement', emoji: '🛒' },
  service: { label: 'AMC & Service', emoji: '🧾' },
  hr: { label: 'HR & Recruitment', emoji: '👨‍💼' },
  projects: { label: 'Projects & Productivity', emoji: '📁' },
  it_ops: { label: 'IT Operations', emoji: '🧑‍💻' },
  productivity: { label: 'Documentation', emoji: '📂' },
  analytics: { label: 'Reports & Analytics', emoji: '📊' },
  integration: { label: 'Integrations', emoji: '🔗' },
  security: { label: 'Security & Compliance', emoji: '🔐' },
  admin: { label: 'Admin & SaaS Controls', emoji: '⚙️' },
  support: { label: 'Support', emoji: '🎧' },
  mobility: { label: 'Mobility', emoji: '📱' },
};

const CATEGORY_ORDER = [
  'sales', 'intelligence', 'automation', 'marketing', 'communication',
  'finance', 'procurement', 'service', 'hr', 'projects', 'it_ops',
  'productivity', 'analytics', 'integration', 'security', 'admin',
  'support', 'mobility',
];

const AddonGrid: React.FC<AddonGridProps> = ({
  addons,
  selectedAddons,
  formatPrice,
  getAddonPrice,
  onToggle,
}) => {
  // Group + dedupe categories preserving order
  const grouped: Record<string, DynamicAddon[]> = {};
  addons.forEach(a => {
    const key = a.category || 'other';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(a);
  });
  const orderedCats = [
    ...CATEGORY_ORDER.filter(c => grouped[c]),
    ...Object.keys(grouped).filter(c => !CATEGORY_ORDER.includes(c)),
  ];

  return (
    <div className="space-y-10">
      <div className="text-center">
        <h2 className="text-2xl md:text-3xl font-bold flex items-center justify-center gap-2">
          <Sparkles className="h-6 w-6 text-primary" />
          Build Your Plan with Add-ons
        </h2>
        <p className="text-muted-foreground mt-2 text-sm md:text-base">
          Start with Core CRM and add only what you need. Mix and match modules per user.
        </p>
      </div>

      {orderedCats.map(cat => {
        const meta = categoryMeta[cat] || { label: cat, emoji: '✨' };
        return (
          <div key={cat} className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xl">{meta.emoji}</span>
              <h3 className="text-base font-bold tracking-tight">{meta.label}</h3>
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground">
                {grouped[cat].length} module{grouped[cat].length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {grouped[cat].map(addon => {
                const price = getAddonPrice(addon.addon_key);
                const isSelected = selectedAddons.includes(addon.addon_key);
                return (
                  <Card
                    key={addon.addon_key}
                    className={`group cursor-pointer transition-all duration-200 border ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/20 bg-primary/5 shadow-sm'
                        : 'hover:border-primary/40 hover:shadow-md'
                    }`}
                    onClick={() => onToggle(addon.addon_key)}
                  >
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-semibold text-sm">{addon.addon_name}</h4>
                            {addon.trial_included && (
                              <Badge variant="secondary" className="text-[10px] shrink-0">
                                Free Trial
                              </Badge>
                            )}
                          </div>
                          {addon.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {addon.description}
                            </p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold text-base text-primary">
                            {formatPrice(price)}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            /user/mo
                          </div>
                        </div>
                      </div>

                      {/* Module keys preview */}
                      <div className="flex flex-wrap gap-1 mt-2">
                        {addon.module_keys.slice(0, 3).map(m => (
                          <Badge
                            key={m}
                            variant="outline"
                            className="text-[10px] font-normal capitalize"
                          >
                            <Check className="h-2.5 w-2.5 mr-0.5" />
                            {m.replace(/_/g, ' ')}
                          </Badge>
                        ))}
                        {addon.module_keys.length > 3 && (
                          <Badge variant="outline" className="text-[10px] font-normal">
                            +{addon.module_keys.length - 3}
                          </Badge>
                        )}
                      </div>

                      <div className={`mt-3 flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary'
                      }`}>
                        {isSelected ? (
                          <><Minus className="h-3 w-3" /> Remove from plan</>
                        ) : (
                          <><Plus className="h-3 w-3" /> Add to plan</>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default AddonGrid;
