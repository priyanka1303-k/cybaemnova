import { useState, useCallback, useMemo } from 'react';
import { CountryPricing } from './useCountryPricing';
import { DynamicAddon } from './useDynamicAddons';

export interface CartItem {
  key: string;
  name: string;
  pricePerUser: number;
  type: 'core' | 'addon';
}

export const useCart = (pricing: CountryPricing, addons: DynamicAddon[] = []) => {
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [userCount, setUserCount] = useState(5);
  const [planType, setPlanType] = useState<'monthly' | 'yearly'>('monthly');

  const toggleAddon = useCallback((key: string) => {
    setSelectedAddons(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  }, []);

  const cartItems = useMemo((): CartItem[] => {
    const items: CartItem[] = [
      {
        key: 'core',
        name: 'Core CRM',
        pricePerUser: pricing.base_price_per_user,
        type: 'core',
      },
    ];

    selectedAddons.forEach(key => {
      const addon = addons.find(a => a.addon_key === key);
      if (addon) {
        items.push({
          key,
          name: addon.addon_name,
          pricePerUser: pricing.addon_prices[key] ?? addon.price_per_user,
          type: 'addon',
        });
      }
    });

    return items;
  }, [selectedAddons, pricing, addons]);

  const totals = useMemo(() => {
    const monthlyPerUser = cartItems.reduce((sum, item) => sum + item.pricePerUser, 0);
    const monthlyTotal = monthlyPerUser * userCount;
    const yearlyTotal = Math.round(monthlyTotal * 12 * (1 - pricing.yearly_discount_percent / 100));
    const effectiveTotal = planType === 'yearly' ? yearlyTotal : monthlyTotal;

    return {
      monthlyPerUser,
      monthlyTotal,
      yearlyTotal,
      yearlyMonthly: Math.round(yearlyTotal / 12),
      effectiveTotal,
      savings: planType === 'yearly' ? monthlyTotal * 12 - yearlyTotal : 0,
    };
  }, [cartItems, userCount, planType, pricing]);

  const clearCart = useCallback(() => {
    setSelectedAddons([]);
    setUserCount(5);
    setPlanType('monthly');
  }, []);

  /** Apply a bundle preset by selecting its add-ons */
  const applyBundle = useCallback((addonKeys: string[]) => {
    setSelectedAddons(addonKeys);
  }, []);

  return {
    selectedAddons,
    toggleAddon,
    setSelectedAddons,
    userCount,
    setUserCount,
    planType,
    setPlanType,
    cartItems,
    totals,
    clearCart,
    applyBundle,
  };
};
