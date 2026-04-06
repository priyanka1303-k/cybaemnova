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
import { LayoutDashboard, FileText, ShoppingCart, Users, Package, CreditCard, Wallet, Box, ListTodo, Clock } from 'lucide-react';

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

const tabItems = [
  { value: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { value: 'requests', label: 'Requests', icon: FileText },
  { value: 'orders', label: 'Orders', icon: ShoppingCart },
  { value: 'vendors', label: 'Vendors', icon: Users },
  { value: 'grn', label: 'GRN', icon: Package },
  { value: 'payments', label: 'Payments', icon: CreditCard },
  { value: 'budget', label: 'Budget', icon: Wallet },
  { value: 'inventory', label: 'Inventory', icon: Box },
  { value: 'tasks', label: 'Tasks', icon: ListTodo },
  { value: 'time-tracking', label: 'Time', icon: Clock },
];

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
      <div className="space-y-6">
        {/* Page Header */}
        <div className="relative">
          <div className="absolute inset-0 -mx-4 -mt-4 h-32 bg-gradient-to-br from-primary/8 via-primary/4 to-transparent rounded-b-3xl pointer-events-none" />
          <div className="relative pt-2">
            <div className="flex items-center gap-3 mb-1">
              <div className="p-2.5 rounded-xl bg-primary/10 shadow-sm">
                <ShoppingCart className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground">Purchase & Procurement</h1>
                <p className="text-sm text-muted-foreground">End-to-end procurement lifecycle — requests, approvals, orders, receiving, inventory & payments</p>
              </div>
            </div>
          </div>
        </div>

        <Tabs value={tab} onValueChange={handleTabChange}>
          <div className="overflow-x-auto -mx-1 px-1 pb-1">
            <TabsList className="inline-flex h-10 w-max gap-0.5 p-1 bg-muted/50 backdrop-blur-sm rounded-xl shadow-sm">
              {tabItems.map(item => (
                <TabsTrigger
                  key={item.value}
                  value={item.value}
                  className="text-xs px-3 py-2 gap-1.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all duration-200"
                >
                  <item.icon className="w-3.5 h-3.5" />
                  {item.label}
                </TabsTrigger>
              ))}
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
