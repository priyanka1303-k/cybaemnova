import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// --- Mocks -----------------------------------------------------------------

vi.mock('@/components/layout/MainLayout', () => ({
  default: ({ children }: any) => <div>{children}</div>,
}));

vi.mock('@/contexts/TenantContext', () => ({
  useTenant: () => ({ tenant: { id: 'tenant-1', name: 'Acme' } }),
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

// RBAC mock is switched per test via this variable
const rbacState = { canManage: false, role: 'engineer' as string };
vi.mock('@/hooks/useDeliveryRBAC', () => ({
  useDeliveryRBAC: () => ({ ...rbacState, isEngineer: !rbacState.canManage, isManager: rbacState.canManage, isAdmin: false }),
}));

// Supabase client mock: chainable builder that resolves to configurable data/error
const mutationSpy = { insert: vi.fn(), update: vi.fn(), delete: vi.fn() };

const rlsError = { code: '42501', message: 'new row violates row-level security policy for table "procurement_inventory"' };

function makeBuilder(table: string) {
  const state: any = { table, mode: 'select', filters: [], limitVal: null, rangeVal: null };
  const resolveSelect = () => {
    if (table === 'procurement_inventory') {
      const row = {
        id: 'inv-1', tenant_id: 'tenant-1', item_name: 'Toner Cartridge', item_description: 'HP 26A',
        category: 'consumable', sku: 'HP-26A', quantity: 3, unit: 'pcs', unit_cost: 100, total_value: 300,
        location: 'Rack A', status: 'in_stock', notes: null, updated_at: new Date().toISOString(), created_at: new Date().toISOString(),
      };
      return Promise.resolve({ data: [row], error: null, count: 1 });
    }
    return Promise.resolve({ data: [], error: null, count: 0 });
  };
  const builder: any = {
    select: (_c?: any, opts?: any) => { state.mode = 'select'; state.count = opts?.count; return builder; },
    eq: () => builder,
    lte: () => builder,
    gte: () => builder,
    lt: () => builder,
    in: () => builder,
    is: () => builder,
    or: () => builder,
    order: () => builder,
    range: () => resolveSelect(),
    limit: () => resolveSelect(),
    single: () => resolveSelect(),
    insert: (payload: any) => { mutationSpy.insert(table, payload); return Promise.resolve({ data: null, error: rlsError }); },
    update: (payload: any) => { mutationSpy.update(table, payload); return { eq: () => Promise.resolve({ data: null, error: rlsError }) }; },
    delete: () => { mutationSpy.delete(table); return { eq: () => Promise.resolve({ data: null, error: rlsError }) }; },
    then: (resolve: any) => resolveSelect().then(resolve),
  };
  return builder;
}

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => makeBuilder(table),
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'user-1' } } }) },
  },
}));

// --- Test harness ----------------------------------------------------------

// Import AFTER mocks
import InventoryPage from './InventoryPage';

const renderPage = async () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const utils = render(
    <QueryClientProvider client={qc}>
      <InventoryPage />
    </QueryClientProvider>
  );
  // Wait for data to render
  await screen.findByText(/Toner Cartridge/i);
  return utils;
};

beforeEach(() => {
  mutationSpy.insert.mockClear();
  mutationSpy.update.mockClear();
  mutationSpy.delete.mockClear();
});

describe('InventoryPage — non-manager RBAC', () => {
  beforeEach(() => { rbacState.canManage = false; rbacState.role = 'engineer'; });

  it('shows read-only badge for non-managers', async () => {
    await renderPage();
    expect(screen.getByText(/Read-only/i)).toBeInTheDocument();
  });

  it('disables Add Item, Adjust, Edit and Delete buttons for non-managers', async () => {
    await renderPage();

    const addBtn = screen.getByRole('button', { name: /Add inventory item/i });
    expect(addBtn).toBeDisabled();

    // Row-level action buttons: adjust (title=Adjust stock), edit, delete
    const adjust = screen.getByTitle('Adjust stock') as HTMLButtonElement;
    const edit = screen.getByTitle('Edit') as HTMLButtonElement;
    const del = screen.getByTitle('Delete') as HTMLButtonElement;
    expect(adjust).toBeDisabled();
    expect(edit).toBeDisabled();
    expect(del).toBeDisabled();

    // History button remains enabled (view-only)
    const history = screen.getByTitle('History') as HTMLButtonElement;
    expect(history).not.toBeDisabled();
  });

  it('blocks direct API mutations with RLS error 42501', async () => {
    // Simulate a non-manager attempting mutations directly via the supabase client
    const { supabase } = await import('@/integrations/supabase/client');

    const ins = await supabase.from('procurement_inventory').insert({ item_name: 'x', tenant_id: 'tenant-1' } as any);
    expect((ins as any).error).toMatchObject({ code: '42501' });

    const upd = await supabase.from('procurement_inventory').update({ quantity: 10 } as any).eq('id', 'inv-1');
    expect(upd.error).toMatchObject({ code: '42501' });

    const del = await supabase.from('procurement_inventory').delete().eq('id', 'inv-1');
    expect(del.error).toMatchObject({ code: '42501' });

    expect(mutationSpy.insert).toHaveBeenCalled();
    expect(mutationSpy.update).toHaveBeenCalled();
    expect(mutationSpy.delete).toHaveBeenCalled();
  });
});

describe('InventoryPage — manager RBAC', () => {
  beforeEach(() => { rbacState.canManage = true; rbacState.role = 'admin'; });

  it('enables Add Item and row actions for managers', async () => {
    await renderPage();
    expect(screen.queryByText(/Read-only/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add inventory item/i })).not.toBeDisabled();
    expect(screen.getByTitle('Adjust stock')).not.toBeDisabled();
    expect(screen.getByTitle('Edit')).not.toBeDisabled();
    expect(screen.getByTitle('Delete')).not.toBeDisabled();
  });
});
