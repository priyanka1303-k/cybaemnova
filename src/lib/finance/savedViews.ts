// Persist saved filter views per finance route key in localStorage
export interface SavedView {
  id: string;
  name: string;
  filters: Record<string, unknown>;
  createdAt: number;
}

const KEY = (routeKey: string) => `finance:saved-views:${routeKey}`;

export function loadViews(routeKey: string): SavedView[] {
  try {
    const raw = localStorage.getItem(KEY(routeKey));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveView(routeKey: string, view: Omit<SavedView, 'id' | 'createdAt'>) {
  const views = loadViews(routeKey);
  const next: SavedView = { ...view, id: crypto.randomUUID(), createdAt: Date.now() };
  views.push(next);
  localStorage.setItem(KEY(routeKey), JSON.stringify(views));
  return next;
}

export function deleteView(routeKey: string, id: string) {
  const views = loadViews(routeKey).filter(v => v.id !== id);
  localStorage.setItem(KEY(routeKey), JSON.stringify(views));
}
