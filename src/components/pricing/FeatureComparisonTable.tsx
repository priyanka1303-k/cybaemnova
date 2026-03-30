import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Check, X, Minus } from 'lucide-react';
import { PlanWithFeatures, DynamicPlanFeature } from '@/hooks/useDynamicPlans';

interface FeatureComparisonTableProps {
  plans: PlanWithFeatures[];
  features: DynamicPlanFeature[];
}

const FeatureComparisonTable: React.FC<FeatureComparisonTableProps> = ({ plans, features }) => {
  const categories = [...new Set(features.map(f => f.category))];

  if (plans.length === 0 || features.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Feature Comparison</CardTitle>
        <CardDescription>See exactly what's included in each plan</CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 font-semibold w-1/3">Feature</th>
              {plans.map(plan => (
                <th key={plan.id} className="text-center py-3 px-4 font-semibold">
                  {plan.plan_name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories.map(category => (
              <React.Fragment key={category}>
                <tr>
                  <td
                    colSpan={plans.length + 1}
                    className="py-3 px-4 bg-muted/50"
                  >
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {category}
                    </span>
                  </td>
                </tr>
                {features
                  .filter(f => f.category === category)
                  .map(feature => (
                    <tr key={feature.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="py-2.5 px-4">{feature.feature_name}</td>
                      {plans.map(plan => {
                        const pf = plan.features.find(f => f.id === feature.id);
                        const enabled = pf?.is_enabled || feature.is_core_feature;
                        return (
                          <td key={plan.id} className="py-2.5 px-4 text-center">
                            {enabled ? (
                              <Check className="h-4 w-4 text-primary mx-auto" />
                            ) : (
                              <X className="h-4 w-4 text-muted-foreground/30 mx-auto" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
};

export default FeatureComparisonTable;
