# Data Access Layer (DAL) Migration Guide

## Overview

The DAL abstracts all database operations behind a unified interface, enabling:
- **Backend portability** — Swap backends without changing business logic
- **In-memory caching** — Reduce redundant API calls
- **Offline support** — Queue mutations when offline, sync when back online  
- **JSON export/import** — Full data portability

## Architecture

```
src/lib/dal/
├── types.ts           # DAL interfaces & types
├── cache.ts           # In-memory LRU cache with TTL
├── offlineQueue.ts    # Offline mutation queue with retry
├── supabaseAdapter.ts # Supabase implementation of DALAdapter
├── jsonExport.ts      # JSON export/import utilities
└── index.ts           # Main DAL singleton entry point
```

## Usage

### Import
```typescript
import { dal } from '@/lib/dal';
```

### CRUD Operations
```typescript
// Read all with filters
const { data, error } = await dal.get('clients', {
  eq: { status: 'active' },
  orderBy: { column: 'created_at', ascending: false },
  limit: 50,
});

// Read by ID
const { data, error } = await dal.getById('clients', clientId);

// Create
const { data, error } = await dal.create('clients', { 
  business_name: 'Acme Corp',
  mobile: '1234567890',
});

// Update
const { data, error } = await dal.update('clients', clientId, { 
  status: 'inactive' 
});

// Delete
const { data, error } = await dal.remove('clients', clientId);

// RPC
const { data, error } = await dal.rpc('calculate_client_clv', { p_client_id: clientId });
```

### With Caching
```typescript
// Cache for 60 seconds
const { data } = await dal.get('clients', { eq: { status: 'active' } }, { staleTime: 60000 });

// Invalidate cache
dal.invalidateCache('clients');
```

### Auth
```typescript
const user = await dal.auth.getUser();
await dal.auth.signIn(email, password);
await dal.auth.signOut();
```

### Storage
```typescript
const result = await dal.storage.upload('documents', filePath, file);
const url = dal.storage.getPublicUrl('documents', filePath);
```

### Raw Access (Escape Hatch)
For complex queries not supported by DAL:
```typescript
const supabase = dal.raw();
const { data } = await supabase.from('clients').select('*, industries(*)').gte('clv_actual', 1000);
```

## Migration Steps

To migrate a hook from direct Supabase to DAL:

1. Replace `import { supabase }` with `import { dal }`
2. Replace `supabase.from('table').select()` with `dal.get('table')`
3. Replace `.insert()` with `dal.create()`
4. Replace `.update().eq('id', id)` with `dal.update('table', id, data)`
5. Replace `.delete().eq('id', id)` with `dal.remove('table', id)`
6. Replace `supabase.rpc()` with `dal.rpc()`
7. For complex joins, use `dal.raw()` as escape hatch

## JSON Export/Import

Available in Settings → Data Management → JSON Export tab.

```typescript
import { exportAllToJson, downloadExportAsFile, importFromJson } from '@/lib/dal/jsonExport';

// Export
const data = await exportAllToJson();
downloadExportAsFile(data);

// Import
const result = await importFromJson(jsonData, { clearExisting: false });
```

## Offline Support

The `OfflineStatusIndicator` component shows pending operations.
Use `useOfflineSync` hook for programmatic access:

```typescript
import { useOfflineSync } from '@/hooks/useOfflineSync';
const { isOnline, pendingCount, syncNow } = useOfflineSync();
```
