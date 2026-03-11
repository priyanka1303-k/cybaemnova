import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PurchaseRequestsTab from '@/components/purchase/PurchaseRequestsTab';
import PurchaseOrdersTab from '@/components/purchase/PurchaseOrdersTab';
import VendorsTab from '@/components/purchase/VendorsTab';
import PurchaseDashboard from '@/components/purchase/PurchaseDashboard';

const tabMap: Record<string, string> = {
  '/purchase': 'dashboard',
  '/purchase/requests': 'requests',
  '/purchase/orders': 'orders',
  '/purchase/vendors': 'vendors',
};

const PurchaseModule: React.FC = () => {
  const location = useLocation();
  const defaultTab = tabMap[location.pathname] || 'dashboard';
  const [tab, setTab] = useState(defaultTab);

  return (
    <MainLayout>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Purchase & Procurement</h1>
          <p className="text-sm text-muted-foreground">Manage purchase requests, orders, and vendors</p>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="requests">Purchase Requests</TabsTrigger>
            <TabsTrigger value="orders">Purchase Orders</TabsTrigger>
            <TabsTrigger value="vendors">Vendors</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard"><PurchaseDashboard /></TabsContent>
          <TabsContent value="requests"><PurchaseRequestsTab /></TabsContent>
          <TabsContent value="orders"><PurchaseOrdersTab /></TabsContent>
          <TabsContent value="vendors"><VendorsTab /></TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default PurchaseModule;
