import React from 'react';
import PublicLayout from '@/components/layout/PublicLayout';
import GlobalPricingPage from '@/components/pricing/GlobalPricingPage';

const PricingPage: React.FC = () => {
  return (
    <PublicLayout>
      <section className="py-16 px-4 max-w-7xl mx-auto">
        <GlobalPricingPage />
      </section>
    </PublicLayout>
  );
};

export default PricingPage;
