import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PurchaseRequestsTab from '@/components/purchase/PurchaseRequestsTab';
import PurchaseOrdersTab from '@/components/purchase/PurchaseOrdersTab';
import VendorsTab from '@/components/purchase/VendorsTab';
import PurchaseDashboard from '@/components/purchase/PurchaseDashboard';
import PurchaseTasksTab from '@/components/purchase/PurchaseTasksTab';
import PurchaseTimeTrackingSummary from '@/components/purchase/PurchaseTimeTrackingSummary';
import GoodsReceivedTab from '@/components/purchase/GoodsReceivedTab';
import PaymentsTab from '@/components/purchase/PaymentsTab';
import BudgetControlTab from '@/components/purchase/BudgetControlTab';
import InventoryTab from '@/components/purchase/InventoryTab';
import { usePurchaseActivities, useTeamMembers } from '@/hooks/usePurchaseActivities';

const routeToTab: Record<string, string> = {
  '/purchase': 'dashboard',
  '/purchase/requests': 'requests',
  '/purchase/orders': 'orders',
  '/purchase/vendors': 'vendors',
  '/purchase/grn': 'grn',
  '/purchase/payments': 'payments',
  '/purchase/budget': 'budget',
  '/purchase/inventory': 'inventory',
  '/purchase/tasks': 'tasks',
  '/purchase/time-tracking': 'time-tracking',
};
const tabToRoute: Record<string, string> = Object.fromEntries(Object.entries(routeToTab).map(([k, v]) => [v, k]));

const PurchaseModule: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const initialTab = routeToTab[location.pathname] || 'dashboard';
  const [tab, setTab] = useState(initialTab);
  const { activities } = usePurchaseActivities();
  const { data: members = [] } = useTeamMembers();

  useEffect(() => {
    const t = routeToTab[location.pathname];
    if (t && t !== tab) setTab(t);
  }, [location.pathname]);

  const handleTabChange = (t: string) => {
    setTab(t);
    const route = tabToRoute[t];
    if (route && route !== location.pathname) navigate(route, { replace: true });
  };

  return (
    <MainLayout>
      <div className="space-y-5">
        <div>
          <h1 className="page-header">Purchase & Procurement</h1>
          <p className="text-sm text-muted-foreground">Complete procurement lifecycle — requests, approvals, orders, receiving, inventory, budget control, and payments</p>
        </div>
        <Tabs value={tab} onValueChange={handleTabChange}>
          <div className="overflow-x-auto -mx-1 px-1">
            <TabsList className="inline-flex h-9 w-max gap-0.5 p-1">
              <TabsTrigger value="dashboard" className="text-xs px-3">Dashboard</TabsTrigger>
              <TabsTrigger value="requests" className="text-xs px-3">Requests</TabsTrigger>
              <TabsTrigger value="orders" className="text-xs px-3">Orders</TabsTrigger>
              <TabsTrigger value="vendors" className="text-xs px-3">Vendors</TabsTrigger>
              <TabsTrigger value="grn" className="text-xs px-3">GRN</TabsTrigger>
              <TabsTrigger value="payments" className="text-xs px-3">Payments</TabsTrigger>
              <TabsTrigger value="budget" className="text-xs px-3">Budget</TabsTrigger>
              <TabsTrigger value="inventory" className="text-xs px-3">Inventory</TabsTrigger>
              <TabsTrigger value="tasks" className="text-xs px-3">Tasks</TabsTrigger>
              <TabsTrigger value="time-tracking" className="text-xs px-3">Time</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="dashboard"><PurchaseDashboard /></TabsContent>
          <TabsContent value="requests"><PurchaseRequestsTab /></TabsContent>
          <TabsContent value="orders"><PurchaseOrdersTab /></TabsContent>
          <TabsContent value="vendors"><VendorsTab /></TabsContent>
          <TabsContent value="grn"><GoodsReceivedTab /></TabsContent>
          <TabsContent value="payments"><PaymentsTab /></TabsContent>
          <TabsContent value="budget"><BudgetControlTab /></TabsContent>
          <TabsContent value="inventory"><InventoryTab /></TabsContent>
          <TabsContent value="tasks"><PurchaseTasksTab /></TabsContent>
          <TabsContent value="time-tracking">
            <div className="mt-4">
              <PurchaseTimeTrackingSummary activities={activities} members={members} />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default PurchaseModule;
