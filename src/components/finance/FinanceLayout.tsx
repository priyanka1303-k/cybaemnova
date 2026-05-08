import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, FileText, ShoppingCart, Receipt, Wallet, BarChart3, BookOpen, Repeat, RefreshCw, FileCheck, FileMinus, CreditCard, Percent, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import MainLayout from '@/components/layout/MainLayout';

const tabs = [
  { to: '/finance', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/sales/quotation-workflow', label: 'Quotations', icon: FileText },
  { to: '/finance/proforma', label: 'Proforma', icon: FileCheck },
  { to: '/finance/sales-orders', label: 'Sales Orders', icon: ShoppingCart },
  { to: '/finance/invoices', label: 'Invoices', icon: Receipt },
  { to: '/finance/recurring', label: 'Recurring', icon: RefreshCw },
  { to: '/finance/subscriptions', label: 'Subscriptions', icon: Repeat },
  { to: '/finance/payments', label: 'Payments', icon: Wallet },
  { to: '/finance/credit-notes', label: 'Credit Notes', icon: FileMinus },
  { to: '/finance/expenses', label: 'Expenses', icon: CreditCard },
  { to: '/finance/tax', label: 'Tax', icon: Percent },
  { to: '/finance/ledger', label: 'Ledger', icon: BookOpen },
  { to: '/finance/reports', label: 'Reports', icon: BarChart3 },
  { to: '/finance/portal', label: 'Customer Portal', icon: Users },
];

export default function FinanceLayout() {
  return (
    <MainLayout>
      <div className="flex flex-col h-full">
        <header className="border-b bg-background sticky top-0 z-10">
          <div className="px-6 py-4">
            <h1 className="text-2xl font-bold">Finance & Billing</h1>
            <p className="text-sm text-muted-foreground">Quotations · Sales Orders · Invoices · Payments · GST</p>
          </div>
          <nav className="px-6 flex gap-1 border-t overflow-x-auto">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                    isActive
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )
                }
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </NavLink>
            ))}
          </nav>
        </header>
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </MainLayout>
  );
}
