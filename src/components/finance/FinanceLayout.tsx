import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, FileText, ShoppingCart, Receipt, Wallet, BarChart3,
  BookOpen, Repeat, RefreshCw, FileCheck, FileMinus, CreditCard, Percent, Users,
  Sparkles, Calendar, Search, Palette, LayoutTemplate,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import MainLayout from '@/components/layout/MainLayout';
import AIInsightDrawer from './ui/AIInsightDrawer';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';

interface Tab {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  group: 'overview' | 'sales' | 'recurring' | 'money' | 'insights' | 'portal' | 'documents';
}

const tabs: Tab[] = [
  { to: '/finance', label: 'Dashboard', icon: LayoutDashboard, end: true, group: 'overview' },
  { to: '/finance/quotations', label: 'Quotations', icon: FileText, group: 'sales' },
  { to: '/finance/proforma', label: 'Proforma', icon: FileCheck, group: 'sales' },
  { to: '/finance/sales-orders', label: 'Sales Orders', icon: ShoppingCart, group: 'sales' },
  { to: '/finance/invoices', label: 'Invoices', icon: Receipt, group: 'sales' },
  { to: '/finance/recurring', label: 'Recurring', icon: RefreshCw, group: 'recurring' },
  { to: '/finance/subscriptions', label: 'Subscriptions', icon: Repeat, group: 'recurring' },
  { to: '/finance/credit-notes', label: 'Credit Notes', icon: FileMinus, group: 'recurring' },
  { to: '/finance/payments', label: 'Payments', icon: Wallet, group: 'money' },
  { to: '/finance/expenses', label: 'Expenses', icon: CreditCard, group: 'money' },
  { to: '/finance/ledger', label: 'Ledger', icon: BookOpen, group: 'money' },
  { to: '/finance/reports', label: 'Reports', icon: BarChart3, group: 'insights' },
  { to: '/finance/tax', label: 'Tax Center', icon: Percent, group: 'insights' },
  { to: '/finance/templates', label: 'Templates', icon: LayoutTemplate, group: 'documents' },
  { to: '/finance/brands', label: 'Brands', icon: Palette, group: 'documents' },
  { to: '/finance/portal', label: 'Customer Portal', icon: Users, group: 'portal' },
];

const groupLabels: Record<Tab['group'], string> = {
  overview: 'Overview',
  sales: 'Sales',
  recurring: 'Recurring',
  money: 'Money',
  insights: 'Insights',
  documents: 'Documents',
  portal: 'Portal',
};

const orderedGroups: Tab['group'][] = ['overview', 'sales', 'recurring', 'money', 'insights', 'documents', 'portal'];

export default function FinanceLayout() {
  const { pathname } = useLocation();
  const activeTab = tabs.find(t => (t.end ? pathname === t.to : pathname.startsWith(t.to)));
  const breadcrumb = activeTab?.label ?? 'Finance';

  return (
    <MainLayout>
      <div className="flex flex-col min-h-[calc(100vh-3.5rem)]">
        {/* Glass Top Bar */}
        <header className="sticky top-0 z-20 border-b border-[hsl(var(--finance-glass-border))] bg-[hsl(var(--finance-glass))] backdrop-blur-xl">
          <div className="px-4 md:px-6 py-3 md:py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
                <Sparkles className="h-3 w-3 text-[hsl(var(--finance-ai))]" />
                <span className="font-medium">Finance & Billing</span>
                <span>/</span>
                <span className="font-semibold text-foreground">{breadcrumb}</span>
              </div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight mt-0.5 md:mt-1 truncate">{breadcrumb}</h1>
            </div>
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              <button className="h-9 inline-flex items-center gap-2 px-3 rounded-lg border bg-background/60 text-sm text-muted-foreground hover:text-foreground hover:bg-background transition-colors">
                <Search className="h-3.5 w-3.5" />
                <span>Search invoices, quotes…</span>
                <kbd className="ml-2 text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded">⌘K</kbd>
              </button>
              <Badge variant="outline" className="h-9 gap-1.5 px-3 font-medium">
                <Calendar className="h-3.5 w-3.5" /> This month
              </Badge>
              <Badge variant="outline" className="h-9 gap-1 px-3 font-mono text-xs">
                INR ₹
              </Badge>
            </div>
          </div>

          {/* Mobile horizontal nav (under header) */}
          <nav className="md:hidden flex gap-1 border-t border-border/60 px-3 py-2 overflow-x-auto scrollbar-none">
            {tabs.map(t => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors shrink-0',
                    isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
                  )
                }
              >
                <t.icon className="h-3.5 w-3.5" />
                {t.label}
              </NavLink>
            ))}
          </nav>
        </header>

        {/* Body: icon rail + content */}
        <div className="flex flex-1 min-h-0">
          <TooltipProvider delayDuration={150}>
            <aside className="hidden md:flex flex-col w-14 hover:w-56 transition-all duration-300 group/rail border-r bg-[hsl(var(--finance-rail-bg))] py-3 shrink-0 overflow-hidden">
              {orderedGroups.map((group) => {
                const groupTabs = tabs.filter(t => t.group === group);
                if (!groupTabs.length) return null;
                return (
                  <div key={group} className="mb-3">
                    <p className="px-4 text-[10px] uppercase tracking-wider font-bold text-muted-foreground/70 mb-1 opacity-0 group-hover/rail:opacity-100 transition-opacity h-3">
                      {groupLabels[group]}
                    </p>
                    {groupTabs.map((t) => (
                      <Tooltip key={t.to}>
                        <TooltipTrigger asChild>
                          <NavLink
                            to={t.to}
                            end={t.end}
                            className={({ isActive }) =>
                              cn(
                                'flex items-center gap-3 mx-2 my-0.5 h-9 px-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap relative',
                                isActive
                                  ? 'bg-primary/10 text-primary shadow-sm before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-0.5 before:bg-primary before:rounded-r'
                                  : 'text-muted-foreground hover:bg-background hover:text-foreground'
                              )
                            }
                          >
                            <t.icon className="h-4 w-4 shrink-0" />
                            <span className="opacity-0 group-hover/rail:opacity-100 transition-opacity">
                              {t.label}
                            </span>
                          </NavLink>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="group-hover/rail:hidden">
                          {t.label}
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </div>
                );
              })}
            </aside>
          </TooltipProvider>

          <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>

        <AIInsightDrawer />
      </div>
    </MainLayout>
  );
}
